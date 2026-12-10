// 结算页新功能检查：题号胶囊 / 分享给好友 / emoji 庆祝动画 / 挑战弹窗
// 用法：BASE_URL=http://127.0.0.1:8099/index.html node tests/win_share.js
const puppeteer = require('puppeteer-core');
const { CHROME, BASE } = require('./env');
const URL = process.env.BASE_URL || BASE;

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    // 本地起服务时版本清单走远端镜像，CORS/404 是环境噪音，不是功能问题
    if (/version\.json|CORS|ERR_FAILED|Failed to load resource|giteeusercontent|jsdelivr|supabase/i.test(t)) return;
    errs.push('CONSOLE: ' + t.slice(0, 200));
  });

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(URL, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));

  // 直接调 showWin 模拟一局结束（避开真玩完整局）
  const r = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    // 1) 造一局 slide 的「刚打完」状态
    __BT.startPlay ? null : null;
    // 用内部 API 开局再手动结算太慢，这里直接写 BT_CODE 记录 + 调 showWin
    BT_CODE.set('cube', 'hard', 123456, 42);
    const cur = BT_CODE.get();
    out.code = cur.code;
    out.seed36 = BT_CODE.seed36(cur.seed);
    out.parsed = BT_CODE.parse('我在多巴胺玩了「数立方体」题号 ' + cur.code + '，来挑战我！');

    showWin('🎉', '完成！', '用时 00:42 · 12 步', [{ t: '再来一局', p: true, fn: function () {} }], {});
    await wait(260);
    const card = document.getElementById('winCard');
    out.hasWe = !!card.querySelector('.we');
    out.weText = (card.querySelector('.we') || {}).textContent || '';
    out.weAnim = card.querySelector('.we') ? getComputedStyle(card.querySelector('.we')).animationName : '';
    out.qnoText = (card.querySelector('.qno') || {}).textContent || '';
    out.burstCount = card.querySelectorAll('.win-burst').length;
    const btns = [...card.querySelectorAll('.win-btns button')].map(b => b.textContent);
    out.btns = btns;
    out.hasShare = btns.some(t => /分享/.test(t));

    // 2) 点分享（无 navigator.share 时应复制 + toast）
    const shareBtn = [...card.querySelectorAll('.win-btns button')].find(b => /分享/.test(b.textContent));
    out.shareText = shareBtn ? BT_SHARE.text(cur) : '';
    return out;
  });

  // 3) 挑战弹窗
  const ch = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    BT_CHALLENGE.hide();
    BT_CHALLENGE.ask({ g: 'cube', d: 'H', seed: 123456, time: 42, code: '#CUBE-H-2N9C-42' });
    await wait(200);
    const ov = document.getElementById('chOv');
    const card = document.getElementById('chCard');
    return {
      on: ov.classList.contains('on'),
      title: (card.querySelector('h2') || {}).textContent || '',
      qno: (card.querySelector('.qno') || {}).textContent || '',
      sub: (card.querySelector('.ws') || {}).textContent || '',
      btns: [...card.querySelectorAll('.win-btns button')].map(b => b.textContent),
    };
  });

  // 4) 点「开始挑战」应进入 cube 对局
  const launched = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const btn = [...document.querySelectorAll('#chCard .win-btns button')].find(b => /开始挑战/.test(b.textContent));
    if (!btn) return { ok: false, why: '没有开始挑战按钮' };
    btn.click();
    /* P1-3：挑战码入口现在先走 3-2-1 准备层（约 3.04s） */
    await wait(3400);
    const act = document.querySelector('.screen.active');
    return {
      ok: !!act && act.id === 'ngplay',
      screen: act ? act.id : '',
      label: (document.getElementById('ngLabel') || {}).textContent || '',
      room: (document.getElementById('ngRoom') || {}).textContent || '',
      ovClosed: !document.getElementById('chOv').classList.contains('on'),
    };
  });

  // 5) 剪贴板解析各种格式
  const parse = await page.evaluate(() => {
    const cases = [
      '#CUBE-H-2N9C-42',
      '我玩了 #SLID-3-1Z-15 快来',
      '#LINK-6X4-ABC',
      '乱七八糟没有码',
      '#NOTGAME-1-1',
      '#SLID-E-ABC',
    ];
    return cases.map(t => {
      const c = BT_CODE.parse(t);
      return { t, ok: !!c, g: c ? c.g : null, d: c ? c.d : null, seed: c ? c.seed : null, time: c ? c.time : null };
    });
  });

  // 6) 真实玩完一局（速算冲刺），确认 finish → showWin 这条链路自动带出题号
  const real = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('winOverlay').classList.remove('on');
    __BT.ngStart('math', 'easy', 987654, 'practice');
    await wait(400);
    for (let i = 0; i < 40; i++) {
      const ng = window.__BT.NG;
      if (ng.solved) break;
      const cur = ng.math && ng.math.current;
      if (!cur) break;
      __BT.ngAnswerOpt(cur.correct);
      await wait(300);
    }
    await wait(500);
    const card = document.getElementById('winCard');
    const ov = document.getElementById('winOverlay');
    return {
      solved: window.__BT.NG.solved,
      overlayOn: ov.classList.contains('on'),
      we: (card.querySelector('.we') || {}).textContent || '',
      qno: (card.querySelector('.qno') || {}).textContent || '',
      btns: [...card.querySelectorAll('.win-btns button')].map(b => b.textContent),
      expectSeed: (987654 >>> 0).toString(36).toUpperCase(),
    };
  });

  // 7) 首页「接受好友挑战」入口 + 手动粘贴兜底
  const manual = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('winOverlay').classList.remove('on');
    const entry = document.getElementById('chEntry');
    if (!entry) return { ok: false, why: '首页没有接受挑战入口' };
    entry.click();
    await wait(400);
    const ov = document.getElementById('chOv');
    const ta = document.getElementById('chTa');
    const out = { opened: ov.classList.contains('on'), hasTa: !!ta, mode: ta ? 'manual' : 'auto' };
    if (ta) {
      ta.value = '我在多巴胺玩了 #CUBE-M-2N9C-30 来挑战';
      const btn = [...document.querySelectorAll('#chCard .win-btns button')].find(b => /开始挑战/.test(b.textContent));
      if (btn) btn.click();
      /* P1-3：挑战码入口现在先走 3-2-1 准备层（约 3.04s） */
      await wait(3400);
      const act = document.querySelector('.screen.active');
      out.launched = !!act && act.id === 'ngplay';
      out.screen = act ? act.id : '';
    }
    return out;
  });

  await browser.close();

  const fail = [];
  if (!/^#CUBE-H-/.test(r.code)) fail.push('题号格式不对：' + r.code);
  if (r.parsed === null) fail.push('自己生成的码解析不回来');
  if (!r.hasWe) fail.push('结算页没有 .we 大图标');
  if (r.weText !== '🎉') fail.push('结算页大图标不是 emoji：' + r.weText);
  if (r.weAnim !== 'wePop') fail.push('emoji 没有庆祝动画，animationName=' + r.weAnim);
  if (!/题号/.test(r.qnoText)) fail.push('结算页没有题号胶囊：' + r.qnoText);
  if (r.burstCount < 10) fail.push('撒花粒子只有 ' + r.burstCount + ' 个');
  if (!r.hasShare) fail.push('结算页没有「分享给好友」按钮，现有：' + r.btns.join('/'));
  if (!/题号/.test(r.shareText) || !/CUBE/.test(r.shareText)) fail.push('分享文案里没有题号：' + r.shareText);
  if (!ch.on) fail.push('挑战弹窗没弹出来');
  if (/undefined/.test(ch.sub || '')) fail.push('挑战弹窗游戏名是 undefined：' + ch.sub);
  if (!ch.btns.some(t => /开始挑战/.test(t))) fail.push('挑战弹窗没有开始按钮');
  if (!launched.ok) fail.push('点开始挑战没进对局：' + JSON.stringify(launched));
  if (!launched.ovClosed) fail.push('开局后挑战弹窗没关');
  if (!/题号/.test(launched.room)) fail.push('对局页顶栏题号丢了：' + launched.room);
  if (!parse[0].ok || parse[0].g !== 'cube' || parse[0].time !== 42) fail.push('完整码解析错：' + JSON.stringify(parse[0]));
  if (!parse[1].ok || parse[1].g !== 'slide') fail.push('自然语言里的码解析错：' + JSON.stringify(parse[1]));
  if (!parse[2].ok || parse[2].d !== '6X4' || parse[2].time !== 0) fail.push('无成绩码解析错：' + JSON.stringify(parse[2]));
  if (parse[3].ok) fail.push('无关文本被误判成挑战码');
  if (parse[4].ok) fail.push('未知游戏被误判成挑战码');
  if (parse[5].ok) fail.push('非法难度被误判成挑战码');
  if (!real.overlayOn) fail.push('真实玩完一局后结算层没出现');
  if (real.we !== '🎉') fail.push('真实结算的大图标不是 emoji：' + real.we);
  if (!new RegExp(real.expectSeed).test(real.qno)) fail.push(`真实结算题号不对：${real.qno}，期望含 ${real.expectSeed}`);
  if (!real.btns.some(t => /分享给好友/.test(t))) fail.push('真实结算没有分享按钮：' + real.btns.join('/'));
  if (!manual.opened) fail.push('首页接受挑战入口点了没反应');
  if (manual.hasTa && !manual.launched) fail.push('手动粘贴后没开局：' + manual.screen);
  if (errs.length) fail.push('控制台报错：' + errs.slice(0, 5).join(' | '));

  console.log('--- 结算页 / 分享 / 挑战 ---');
  console.log(JSON.stringify({ ...r, ch, launched, parse, real, manual }, null, 2));
  if (fail.length) {
    console.log('\n✗ 失败项：');
    fail.forEach(f => console.log('  - ' + f));
    process.exitCode = 1;
  } else {
    console.log('\n✓ 全部通过：题号 / emoji 动画 / 撒花 / 分享 / 挑战弹窗 / 解析 / 开局');
  }
})();
