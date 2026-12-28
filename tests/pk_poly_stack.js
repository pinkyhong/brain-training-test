// 三角拼图 / 叠叠消 的对战 PK 与离线分享复现专项测试
// 覆盖：练习结算分享码与 ?c= 深链复现、粘贴挑战码加入（统一码 + N1 码）、
//       发起挑战 pkhost、pkguest 胜负平判定、在线实时 PK（gpk）、失败在 PK 中的处理
// 用法：node tests/pk_poly_stack.js
const puppeteer = require('puppeteer-core');
const { CHROME, BASE } = require('./env');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function closeP(p) { try { await p.browserContext().close(); } catch (e) { try { await p.close(); } catch (e2) {} } }

let pass = 0, fail = 0;
const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name + (extra !== undefined ? ' — ' + extra : '')); }
  else { fail++; fails.push(name + (extra !== undefined ? ' — ' + extra : '')); console.log('  ✗ ' + name + (extra !== undefined ? ' — ' + extra : '')); }
}

async function newPage(browser, opts = {}) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  if (opts.nick) {
    await p.evaluateOnNewDocument(n => {
      try { localStorage.setItem('bt_nick', n); localStorage.setItem('bt_accept', '1'); } catch (e) {}
    }, opts.nick);
  }
  p.__errs = [];
  p.on('pageerror', e => p.__errs.push('PAGEERROR ' + e.message.slice(0, 160)));
  p.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/version\.json|CORS|ERR_FAILED|Failed to load resource|giteeusercontent|jsdelivr|supabase/i.test(t)) return;
    p.__errs.push('CONSOLE ' + t.slice(0, 160));
  });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await p.goto(opts.url || BASE, { waitUntil: 'networkidle2', timeout: 40000 });
  await sleep(opts.wait || 600);
  return p;
}

const sigFn = g => {
  if (g === 'poly') {
    const m = NG.poly;
    return JSON.stringify({ t: m.target, p: m.pieces.map(p => ({ s: p.size, b: p.base })) });
  }
  const m = NG.stack;
  return JSON.stringify({ t: m.tiles.map(t => [t.x, t.y, t.z, t.type]), W: m.W, H: m.H });
};

async function winInfo(p) {
  return p.evaluate(() => {
    const c = document.getElementById('winCard');
    return {
      on: document.getElementById('winOverlay').classList.contains('on'),
      title: (c.querySelector('h2, .win-title, .wt') || {}).textContent || c.innerText.split('\n')[0] || '',
      text: c.innerText.replace(/\n{2,}/g, '\n'),
      btns: [...c.querySelectorAll('.win-btns button')].map(b => b.textContent),
      code: (document.getElementById('codeBox') || {}).textContent || '',
    };
  });
}

async function finish(p, g, t) {
  // 计时器每 250ms 用 startAt 重算 elapsed，必须回拨 startAt 才能模拟真实用时
  await p.evaluate((g, t) => {
    NG.startAt = Date.now() - t * 1000;
    NG.elapsed = t;
    if (g === 'poly') __BT.polySolve(); else __BT.stackSolve();
  }, g, t);
  await sleep(750);
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
  const GAMES = [
    { g: 'poly', label: '三角拼图', prefix: 'POLY', seed: 20261228, seed2: 20261229 },
    { g: 'stack', label: '叠叠消', prefix: 'STAK', seed: 20261228, seed2: 20261229 },
  ];

  let earlyErrs = [];
  for (const G of GAMES) {
    const { g, prefix, seed, seed2 } = G;
    console.log('\n========== ' + G.label + ' (' + g + ') ==========');

    // ---------- 1. 练习结算 → 分享码 → ?c= 深链复现 ----------
    console.log('\n[1] 练习结算分享码 + ?c= 深链复现');
    const A = await newPage(browser);
    await A.evaluate((g, seed) => { hideWin(); __BT.ngStart(g, 'easy', seed, 'practice'); }, g, seed);
    await sleep(350);
    const sigA = await A.evaluate(sigFn, g);
    await finish(A, g, 42);
    const wA = await winInfo(A);
    const codeA = await A.evaluate(() => (BT_CODE.get() || {}).code || '');
    ok('练习通关弹结算', wA.on, wA.title);
    ok('分享码格式 #' + prefix + '-E-*-42', new RegExp('^#' + prefix + '-E-[0-9A-Z]+-42$').test(codeA), codeA);
    ok('结算含分享给好友 / 复制战绩按钮', wA.btns.some(t => /分享/.test(t)) && wA.btns.some(t => /复制/.test(t)), wA.btns.join(' | '));
    const shareTxt = await A.evaluate(() => { const c = BT_CODE.get(); return { text: BT_SHARE.text(c), link: BT_SHARE.link(c) }; });
    ok('分享文案含挑战码与 ?c= 深链', shareTxt.text.includes(codeA) && shareTxt.link.includes('?c=' + encodeURIComponent(codeA)), shareTxt.link);
    const parsedA = await A.evaluate(c => BT_CODE.parse(c), codeA);
    ok('分享码可解析且种子/时间一致', !!parsedA && parsedA.g === g && parsedA.seed === seed && parsedA.time === 42, JSON.stringify(parsedA));

    // 新页面打开 ?c= 深链
    const B = await newPage(browser, { url: BASE + '?c=' + encodeURIComponent(codeA), wait: 1100 });
    const ch = await B.evaluate(() => {
      const ov = document.getElementById('chOv'), card = document.getElementById('chCard');
      return {
        on: ov.classList.contains('on'),
        title: (card.querySelector('h2') || {}).textContent || '',
        text: card.innerText.replace(/\n{2,}/g, '\n'),
        btns: [...card.querySelectorAll('.win-btns button')].map(b => b.textContent),
      };
    });
    ok('?c= 深链自动弹出挑战窗（游戏名 + 用时 00:42）', ch.on && ch.text.includes(G.label) && /00:42/.test(ch.text), ch.text.replace(/\n/g, ' / '));
    const startBtn = ch.btns.find(t => /开始挑战/.test(t));
    ok('挑战窗有「开始挑战」按钮', !!startBtn, ch.btns.join(' | '));
    await B.evaluate(() => { const b = [...document.querySelectorAll('#chCard .win-btns button')].find(x => /开始挑战/.test(x.textContent)); if (b) b.click(); });
    await sleep(3600);
    const stB = await B.evaluate((g, seed) => {
      const m = NG[g] || {};
      return {
        screen: (document.querySelector('.screen.active') || {}).id || '',
        key: NG.key, diff: NG.diff, seed: NG.seed, mode: NG.mode,
        pk: NG.pk ? { time: NG.pk.time, name: NG.pk.name } : null,
        label: document.getElementById('ngLabel').textContent,
      };
    }, g, seed);
    const sigB = await B.evaluate(sigFn, g);
    ok('深链进入对局：游戏/难度/种子一致', stB.screen === 'ngplay' && stB.key === g && stB.diff === 'easy' && stB.seed === seed, JSON.stringify(stB));
    ok('深链为 pkguest 且带上对手成绩 42s', stB.mode === 'pkguest' && stB.pk && stB.pk.time === 42, JSON.stringify(stB.pk));
    ok('对局标签显示 PK 挑战', /PK/.test(stB.label), stB.label);
    ok('同种子盘面完全一致', sigA === sigB, sigA.length + ' vs ' + sigB.length);

    // 比对手快 → 你赢了
    await finish(B, g, 30);
    let w = await winInfo(B);
    ok('比对手快 30s < 42s → 你赢了', w.on && /你赢了/.test(w.text), w.text.split('\n').slice(0, 2).join(' / '));
    ok('结算显示双方用时', /00:30/.test(w.text) && /00:42/.test(w.text), w.text.split('\n').slice(0, 3).join(' / '));

    // 再挑战一次：同种子重开
    await B.evaluate(() => { const b = [...document.querySelectorAll('#winBtns button')].find(x => /再挑战一次/.test(x.textContent)); if (b) b.click(); });
    await sleep(450);
    const retry = await B.evaluate(() => ({ mode: NG.mode, seed: NG.seed, diff: NG.diff, pk: NG.pk && NG.pk.time }));
    ok('再挑战一次：同种子 / pkguest / 对手成绩保留', retry.mode === 'pkguest' && retry.seed === seed && retry.pk === 42, JSON.stringify(retry));

    // 比对手慢 → 再接再厉
    await finish(B, g, 55);
    w = await winInfo(B);
    ok('比对手慢 55s > 42s → 再接再厉', w.on && /再接再厉/.test(w.text), w.text.split('\n').slice(0, 2).join(' / '));

    // 打平
    await B.evaluate(() => { const b = [...document.querySelectorAll('#winBtns button')].find(x => /再挑战一次/.test(x.textContent)); if (b) b.click(); });
    await sleep(450);
    await finish(B, g, 42);
    w = await winInfo(B);
    ok('与对手同为 42s → 打平', w.on && /打平/.test(w.text), w.text.split('\n').slice(0, 2).join(' / '));

    // 不带用时的分享码（#POLY-E-SEED）→ 只报完成，不编造对手 00:00
    const noTime = await A.evaluate(() => BT_CODE.make(NG.key, BT_CODE.shortDiff('easy'), NG.seed, 0));
    const NT = await newPage(browser, { url: BASE + '?c=' + encodeURIComponent(noTime), wait: 1100 });
    await NT.evaluate(() => { const b = [...document.querySelectorAll('#chCard .win-btns button')].find(x => /开始挑战/.test(x.textContent)); if (b) b.click(); });
    await sleep(3600);
    const stNT = await NT.evaluate(() => ({ mode: NG.mode, seed: NG.seed, pk: NG.pk }));
    ok('无用时码 → pkguest 且 pk 为空', stNT.mode === 'pkguest' && stNT.seed === seed && stNT.pk === null, JSON.stringify(stNT));
    await finish(NT, g, 25);
    w = await winInfo(NT);
    ok('无用时码完成 → 只报完成不比对', w.on && /完成/.test(w.text) && !/你赢了|打平|再接再厉/.test(w.text), w.text.split('\n').slice(0, 2).join(' / '));
    await NT.close();

    // ---------- 2. 粘贴挑战码加入（PK 屏输入框） ----------
    console.log('\n[2] 粘贴挑战码加入（统一码 + 旧 N1 码 + 错游戏码）');
    const C = await newPage(browser);
    await C.evaluate((g) => { hideWin(); ngDetail(g); }, g);
    await sleep(150);
    await C.click('#ngPkBtn');
    await sleep(250);
    const pkUi = await C.evaluate(() => ({
      desc: document.getElementById('ngpkDesc').textContent,
      tiny: (document.querySelector('#ngpk .tiny') || {}).textContent || '',
      title: document.getElementById('ngpkTitle').textContent,
      diffs: [...document.querySelectorAll('#ngpkDiff button')].map(b => b.textContent.trim()),
    }));
    ok('PK 屏标题正确', pkUi.title.includes(G.label), pkUi.title);
    ok('PK 屏三档难度可选', pkUi.diffs.length === 3, pkUi.diffs.join(' | '));
    ok('PK 屏描述与实际规则一致（只比用时，不提正确率）', !/正确率/.test(pkUi.desc) && !/题数/.test(pkUi.tiny), pkUi.desc + ' || ' + pkUi.tiny);

    // 统一码粘贴
    await C.evaluate((c) => { document.getElementById('ngCodeInput').value = c; document.getElementById('ngJoin').click(); }, codeA);
    await sleep(3600);
    const stC = await C.evaluate(() => ({ screen: (document.querySelector('.screen.active') || {}).id, key: NG.key, diff: NG.diff, seed: NG.seed, mode: NG.mode, pk: NG.pk && NG.pk.time }));
    const sigC = await C.evaluate(sigFn, g);
    ok('粘贴统一码 → 同种子 pkguest 开局', stC.screen === 'ngplay' && stC.key === g && stC.diff === 'easy' && stC.seed === seed && stC.mode === 'pkguest' && stC.pk === 42, JSON.stringify(stC));
    ok('粘贴统一码盘面一致', sigC === sigA);

    // 旧 N1 码（ngEncode 生成）
    const n1 = await C.evaluate((g, seed) => __BT.ngEncode({ key: g, diff: 'medium', seed, correct: 0, wrong: 0, time: 37, steps: 0 }), g, seed2);
    await C.evaluate(() => { hideWin(); ngDetail(NG.key); });
    await sleep(150);
    await C.evaluate(() => { document.getElementById('ngPkBtn').click(); });
    await sleep(200);
    await C.evaluate((n1) => { document.getElementById('ngCodeInput').value = n1; document.getElementById('ngJoin').click(); }, n1);
    await sleep(500);
    const stN1 = await C.evaluate(() => ({ screen: (document.querySelector('.screen.active') || {}).id, key: NG.key, diff: NG.diff, seed: NG.seed, mode: NG.mode, pk: NG.pk ? { time: NG.pk.time, name: NG.pk.name, correct: NG.pk.correct } : null }));
    ok('粘贴 N1 旧码 → 中等档同种子 pkguest', stN1.screen === 'ngplay' && stN1.key === g && stN1.diff === 'medium' && stN1.seed === seed2 && stN1.mode === 'pkguest' && stN1.pk && stN1.pk.time === 37, JSON.stringify(stN1));
    await finish(C, g, 20);
    w = await winInfo(C);
    ok('N1 码对局 20s < 37s → 你赢了', w.on && /你赢了/.test(w.text), w.text.split('\n').slice(0, 2).join(' / '));

    // 错游戏码：在 poly PK 页粘贴 stack 码应被拒
    const other = g === 'poly' ? 'stack' : 'poly';
    const otherCode = await C.evaluate((other) => BT_CODE.make(other, 'E', 1234, 10), other);
    await C.evaluate(() => { hideWin(); ngDetail(NG.key); });
    await sleep(150);
    await C.evaluate(() => { document.getElementById('ngPkBtn').click(); });
    await sleep(200);
    const beforeScreen = await C.evaluate(() => (document.querySelector('.screen.active') || {}).id);
    await C.evaluate((c) => { document.getElementById('ngCodeInput').value = c; document.getElementById('ngJoin').click(); }, otherCode);
    await sleep(400);
    const after = await C.evaluate(() => ({ screen: (document.querySelector('.screen.active') || {}).id, toast: (document.querySelector('.toast.on, .toast') || {}).textContent || '' }));
    ok('粘贴其它游戏挑战码被拒绝且不跳转', after.screen === beforeScreen && after.screen === 'ngpk', after.screen + ' / ' + after.toast);

    // ---------- 3. 发起挑战 pkhost ----------
    console.log('\n[3] 发起挑战 pkhost');
    const D = await newPage(browser);
    await D.evaluate((g) => { hideWin(); ngDetail(g); }, g);
    await sleep(150);
    await D.click('#ngPkBtn');
    await sleep(250);
    await D.evaluate(() => { const b = [...document.querySelectorAll('#ngpkDiff button')].find(x => /中等/.test(x.textContent)); if (b) b.click(); });
    await sleep(100);
    await D.click('#ngCreate');
    await sleep(400);
    const stD = await D.evaluate(() => ({ screen: (document.querySelector('.screen.active') || {}).id, mode: NG.mode, diff: NG.diff, seed: NG.seed, label: document.getElementById('ngLabel').textContent }));
    ok('发起挑战 → pkhost 中等档开局', stD.screen === 'ngplay' && stD.mode === 'pkhost' && stD.diff === 'medium', JSON.stringify(stD));
    await finish(D, g, 33);
    w = await winInfo(D);
    const codeD = await D.evaluate(() => (BT_CODE.get() || {}).code || '');
    ok('pkhost 完成弹「本局完成」+ 统一分享码 33s', w.on && /本局完成/.test(w.text) && new RegExp('^#' + prefix + '-M-[0-9A-Z]+-33$').test(codeD), w.title + ' / ' + codeD);
    const n1D = await D.evaluate(c => __BT.ngDecode(c), w.code);
    ok('pkhost 结算展示的 N1 挑战码可解析（33s）', /^N1-/.test(w.code) && !!n1D && n1D.key === g && n1D.diff === 'medium' && n1D.time === 33, w.code);
    ok('pkhost 结算有复制挑战码按钮', w.btns.some(t => /复制挑战码/.test(t)), w.btns.join(' | '));
    const parsedD = await D.evaluate(c => BT_CODE.parse(c), codeD);
    ok('pkhost 挑战码可解析（中等档 / 33s）', !!parsedD && parsedD.g === g && parsedD.d === 'M' && parsedD.time === 33, JSON.stringify(parsedD));
    // 再来一局
    await D.evaluate(() => { const b = [...document.querySelectorAll('#winBtns button')].find(x => /再来一局/.test(x.textContent)); if (b) b.click(); });
    await sleep(450);
    const again = await D.evaluate(() => ({ mode: NG.mode, diff: NG.diff, seed: NG.seed }));
    ok('pkhost 再来一局：换种子、保持 pkhost/中等档', again.mode === 'pkhost' && again.diff === 'medium' && again.seed !== seed, JSON.stringify(again));

    // pkhost 中等码用另一页复现
    const E = await newPage(browser, { url: BASE + '?c=' + encodeURIComponent(codeD), wait: 1100 });
    await E.evaluate(() => { const b = [...document.querySelectorAll('#chCard .win-btns button')].find(x => /开始挑战/.test(x.textContent)); if (b) b.click(); });
    await sleep(3600);
    const stE = await E.evaluate(() => ({ key: NG.key, diff: NG.diff, seed: NG.seed, mode: NG.mode, pk: NG.pk && NG.pk.time }));
    ok('pkhost 中等码复现：中等档 / pkguest / 对手 33s', stE.key === g && stE.diff === 'medium' && stE.seed === parsedD.seed && stE.mode === 'pkguest' && stE.pk === 33, JSON.stringify(stE));

    // ---------- 4. 失败（卡槽满）在 PK 里的处理 ----------
    if (g === 'stack') {
      console.log('\n[4] 卡槽满了（失败）在离线 PK 中的判定');
      const F = await newPage(browser);
      // pkguest：对手 10s，自己 5s 失败 → 不应判成赢
      await F.evaluate(() => { hideWin(); __BT.ngStart('stack', 'easy', 777, 'pkguest', { time: 10, name: '好友' }); });
      await sleep(350);
      await F.evaluate(() => { NG.startAt = Date.now() - 5000; NG.elapsed = 5; __BT.stackLose(); });
      await sleep(600);
      w = await winInfo(F);
      ok('pkguest 失败不应判「你赢了」', w.on && !/你赢了/.test(w.text) && /卡槽|失败|没消/.test(w.text), w.text.split('\n').slice(0, 2).join(' / '));
      ok('pkguest 失败不应给挑战码/分享', !(await F.evaluate(() => !!document.getElementById('codeBox'))), '');

      // pkhost：失败 → 不应产出可挑战的成绩码
      const G2 = await newPage(browser);
      await G2.evaluate(() => { hideWin(); __BT.ngStart('stack', 'medium', 888, 'pkhost'); });
      await sleep(350);
      await G2.evaluate(() => { NG.startAt = Date.now() - 6000; NG.elapsed = 6; __BT.stackLose(); });
      await sleep(600);
      w = await winInfo(G2);
      const codeF = await G2.evaluate(() => (BT_CODE.get() || {}).code || '');
      ok('pkhost 失败弹失败卡而非「本局完成」', w.on && /卡槽|失败|没消/.test(w.text) && !/本局完成/.test(w.text), w.text.split('\n').slice(0, 2).join(' / '));
      ok('pkhost 失败不出挑战码', !/^#STAK-M-/.test(codeF) || !codeF, codeF);

      // 铁人赛：卡槽满按实际用时计入本项（不罚时），但标记「未通关」，不算通关
      const H = await newPage(browser);
      await H.evaluate(() => {
        hideWin();
        IRON.active = true; IRON.online = false; IRON.times = []; IRON.fails = []; IRON.total = 0; IRON.idx = 0;
        IRON.events = [{ key: 'stack', name: '叠叠消' }, { key: 'stack', name: '叠叠消' }];
        IRON.seeds = [1, 2];
        __BT.ngStart('stack', 'easy', 321, 'practice');
      });
      await sleep(350);
      await H.evaluate(() => { NG.startAt = Date.now() - 6000; NG.elapsed = 6; __BT.stackLose(); });
      await sleep(450);
      const ir = await H.evaluate(() => ({ times: IRON.times.slice(), fails: (IRON.fails || []).slice(), total: IRON.total, idx: IRON.idx, txt: document.getElementById('winCard').innerText.replace(/\n{2,}/g, '\n') }));
      ok('铁人赛卡槽满按实际用时 6s 计入本项（不罚时）', ir.times[0] === 6 && ir.total === 6, JSON.stringify(ir.times));
      ok('铁人赛卡槽满标记未通关', ir.fails[0] === true, JSON.stringify(ir.fails));
      ok('铁人赛失败弹窗写「未通关」而不是「项完成」', /未通关/.test(ir.txt) && /00:06/.test(ir.txt) && !/项完成/.test(ir.txt), ir.txt.split('\n').slice(0, 2).join(' / '));
      // 等自动进入第 2 项（含 2.8s 准备层）并通关，最终结算列表应给第 1 项标「未通关」
      await sleep(1300 + 3200);
      const irMid = await H.evaluate(() => ({ idx: IRON.idx, key: NG.key, screen: (document.querySelector('.screen.active') || {}).id || '' }));
      ok('铁人赛失败后自动进入第 2 项', irMid.idx === 1 && irMid.key === 'stack' && irMid.screen === 'ngplay', JSON.stringify(irMid));
      await H.evaluate(() => { NG.startAt = Date.now() - 4000; NG.elapsed = 4; __BT.stackSolve(); });
      await sleep(1700);
      const ir2 = await H.evaluate(() => ({ total: IRON.total, times: IRON.times.slice(), fails: (IRON.fails || []).slice(), txt: document.getElementById('winCard').innerText.replace(/\n{2,}/g, '\n') }));
      ok('铁人赛两项累计 = 6 + 4 = 10s', ir2.total === 10 && ir2.times.length === 2 && ir2.fails[0] === true && !ir2.fails[1], JSON.stringify(ir2));
      ok('铁人赛结算列表第 1 项标「未通关」、第 2 项正常', /（未通关）/.test(ir2.txt) && /00:10/.test(ir2.txt), ir2.txt.split('\n').slice(0, 4).join(' / '));
      await H.evaluate(() => { IRON.active = false; hideWin(); });
      earlyErrs.push(...F.__errs, ...G2.__errs, ...H.__errs);
      await Promise.all([F, G2, H].map(closeP));
    }

    // 关掉前面章节的页面，避免它们以默认昵称出现在在线列表里被误选
    earlyErrs.push(...A.__errs, ...B.__errs, ...C.__errs, ...D.__errs, ...E.__errs);
    await Promise.all([A, B, C, D, E].map(closeP));

    // ---------- 5. 在线实时 PK（gpk） ----------
    console.log('\n[5] 在线实时 PK（双人 gpk）');
    const PA = await newPage(browser, { nick: 'AAA', wait: 900 });
    const PB = await newPage(browser, { nick: 'BBB', wait: 900 });
    await PA.waitForFunction('window.BT_RT && BT_RT.ready === true', { timeout: 25000 });
    await PB.waitForFunction('window.BT_RT && BT_RT.ready === true', { timeout: 25000 });
    await PA.evaluate((g) => { hideWin(); ngDetail(g); }, g);
    await sleep(150);
    await PA.click('#ngOnlineBtn');
    await PA.waitForFunction('window.BT_RT && BT_RT.users && BT_RT.users.length>0', { timeout: 25000 });
    await sleep(300);
    await PA.click('#onlineStart');
    await PA.waitForFunction('document.querySelectorAll("#olPickList input").length>0', { timeout: 20000 });
    const picked = await PA.evaluate(() => {
      const row = [...document.querySelectorAll('#olPickList label')].find(l => /BBB/.test(l.textContent));
      if (!row) return false;
      row.querySelector('input').click();
      return true;
    });
    ok('在线 PK 对手列表出现 BBB', picked, '');
    await sleep(200);
    await PA.evaluate(() => { const b = document.querySelector('#olPickCard button.primary'); if (b) b.click(); });
    await PB.waitForFunction('document.querySelector("#olInviteOverlay").classList.contains("on")', { timeout: 20000 });
    const invText = await PB.evaluate(() => document.getElementById('olInviteCard').innerText.replace(/\n{2,}/g, '\n'));
    ok('对方收到邀请卡且显示游戏名', invText.includes(G.label), invText.split('\n').slice(0, 2).join(' / '));
    await PB.click('#gpkAccBtn');
    await PA.waitForFunction(() => { const b = document.querySelector('#gpkStartBtn'); return b && !b.disabled; }, { timeout: 20000 });
    await PA.click('#gpkStartBtn');
    await PA.waitForFunction('NG.mode === "pkguest" && NG.key === "' + g + '"', { timeout: 15000 });
    await PB.waitForFunction('NG.mode === "pkguest" && NG.key === "' + g + '"', { timeout: 15000 });
    await sleep(300);
    const gpkInfo = await PA.evaluate(() => ({ key: NG.key, diff: NG.diff, seed: NG.seed, active: BT_RT.gpkActive(), label: document.getElementById('ngLabel').textContent }));
    const sigPA = await PA.evaluate(sigFn, g);
    const sigPB = await PB.evaluate(sigFn, g);
    ok('双方进入同一局（同种子 / 同盘面）', gpkInfo.key === g && gpkInfo.active && sigPA === sigPB, JSON.stringify({ diff: gpkInfo.diff, seed: gpkInfo.seed, active: gpkInfo.active }));
    ok('在线 PK 对局标签显示 PK', /PK/.test(gpkInfo.label), gpkInfo.label);

    // A 先完成 20s
    await finish(PA, g, 20);
    await sleep(700);
    const aBoard1 = await PA.evaluate(() => document.getElementById('olPickCard').innerText.replace(/\n{2,}/g, '\n'));
    const bPill = await PB.evaluate(() => { const l = document.getElementById('olLive'); return { on: l.classList.contains('on'), txt: l.textContent }; });
    ok('A 完成后弹出成绩板', aBoard1.includes('在线PK') || aBoard1.includes('成绩'), aBoard1.split('\n').slice(0, 4).join(' / '));
    ok('B 收到静默完赛提示', bPill.on && /AAA/.test(bPill.txt), JSON.stringify(bPill));
    ok('成绩板只报用时（不出现「对 0 / 错 0」）', !/对 0\s*\/\s*错 0/.test(aBoard1), aBoard1.split('\n').slice(0, 6).join(' / '));

    // B 后完成 35s
    await finish(PB, g, 35);
    await sleep(900);
    const aFinal = await PA.evaluate(() => document.getElementById('olPickCard').innerText.replace(/\n{2,}/g, '\n'));
    const bFinal = await PB.evaluate(() => document.getElementById('olPickCard').innerText.replace(/\n{2,}/g, '\n'));
    ok('A 最终第 1 名', /1\.\s*AAA/.test(aFinal) && /2\.\s*BBB/.test(aFinal), aFinal.split('\n').slice(0, 5).join(' / '));
    ok('B 最终第 2 名', /1\.\s*AAA/.test(bFinal) && /2\.\s*BBB/.test(bFinal), bFinal.split('\n').slice(0, 5).join(' / '));
    ok('最终名次板同样只报用时', !/对 0\s*\/\s*错 0/.test(aFinal) && !/对 0\s*\/\s*错 0/.test(bFinal), '');

    if (g === 'stack') {
      // 第二轮：A 卡槽满失败（5s），B 正常通关（35s）→ A 必须排第 2 且显示「未通关」
      await PA.evaluate(() => { const b = document.getElementById('gpkBoardClose'); if (b) b.click(); });
      await PB.evaluate(() => { const b = document.getElementById('gpkBoardClose'); if (b) b.click(); });
      // 等双方 presence 的 busy 标记同步完成（关闭成绩板后 track 广播有延迟）
      await PA.waitForFunction('BT_RT.users && BT_RT.users.some(u => /BBB/.test(u.name) && u.accept && !u.busy)', { timeout: 25000 });
      await PA.evaluate((g) => { hideWin(); ngDetail(g); }, g);
      await sleep(150);
      await PA.click('#ngOnlineBtn');
      await PA.waitForFunction('BT_RT.users && BT_RT.users.length>0', { timeout: 25000 });
      await sleep(250);
      await PA.click('#onlineStart');
      await PA.waitForFunction('document.querySelectorAll("#olPickList input").length>0', { timeout: 20000 });
      await PA.evaluate(() => {
        const row = [...document.querySelectorAll('#olPickList label')].find(l => /BBB/.test(l.textContent));
        if (row) row.querySelector('input').click();
      });
      await sleep(150);
      await PA.evaluate(() => { const b = document.querySelector('#olPickCard button.primary'); if (b) b.click(); });
      await PB.waitForFunction('document.querySelector("#olInviteOverlay").classList.contains("on")', { timeout: 20000 });
      await PB.click('#gpkAccBtn');
      await PA.waitForFunction(() => { const b = document.querySelector('#gpkStartBtn'); return b && !b.disabled; }, { timeout: 20000 });
      await PA.click('#gpkStartBtn');
      await PA.waitForFunction('NG.mode === "pkguest" && NG.key === "stack"', { timeout: 15000 });
      await PB.waitForFunction('NG.mode === "pkguest" && NG.key === "stack"', { timeout: 15000 });
      await sleep(300);
      await PA.evaluate(() => { NG.startAt = Date.now() - 5000; NG.elapsed = 5; __BT.stackLose(); });
      await sleep(800);
      const aFailBoard = await PA.evaluate(() => document.getElementById('olPickCard').innerText.replace(/\n{2,}/g, '\n'));
      const bFailPill = await PB.evaluate(() => { const l = document.getElementById('olLive'); return { on: l.classList.contains('on'), txt: l.textContent }; });
      ok('在线 PK 叠叠消失败：成绩板显示「未通关」且只报用时', /未通关/.test(aFailBoard) && /00:05/.test(aFailBoard) && !/对 0\s*\/\s*错 0/.test(aFailBoard), aFailBoard.split('\n').slice(0, 5).join(' / '));
      ok('对手收到静默提示「未通关」', bFailPill.on && /AAA/.test(bFailPill.txt) && /未通关/.test(bFailPill.txt), JSON.stringify(bFailPill));
      await finish(PB, g, 35);
      await sleep(900);
      const aFailFinal = await PA.evaluate(() => document.getElementById('olPickCard').innerText.replace(/\n{2,}/g, '\n'));
      const bFailFinal = await PB.evaluate(() => document.getElementById('olPickCard').innerText.replace(/\n{2,}/g, '\n'));
      ok('失败者排第 2（不拿失败用时抢名次）', /1\.\s*BBB/.test(aFailFinal) && /2\.\s*AAA/.test(aFailFinal), aFailFinal.split('\n').slice(0, 5).join(' / '));
      ok('通关者视角同样 BBB 第 1 / AAA 第 2', /1\.\s*BBB/.test(bFailFinal) && /2\.\s*AAA/.test(bFailFinal), bFailFinal.split('\n').slice(0, 5).join(' / '));
    }

    const errs = [...earlyErrs, ...PA.__errs, ...PB.__errs];
    ok('全流程无页面报错', errs.length === 0, errs.join(' || '));

    await Promise.all([PA, PB].map(closeP));
    await sleep(600);
    if (g === 'stack') {
      // F/G2 在 if 块内定义，这里单独关
    }
  }

  console.log('\n========================================');
  console.log('通过 ' + pass + ' / ' + (pass + fail) + (fail ? '，失败 ' + fail : ''));
  if (fail) { console.log('失败项：'); fails.forEach(f => console.log('  - ' + f)); }
  await browser.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FAILED:', e); process.exit(1); });
