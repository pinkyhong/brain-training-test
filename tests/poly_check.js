// 三角拼图（poly）专项回归：生成器 / 三档规格 / 点选·拖拽·旋转·移除 / 结算 / 存档 / 挑战码 / 教学 / 多视口
// 用法：node poly_check.js   （先确保本地 8099 静态服务已起）
const puppeteer = require('puppeteer-core');
const { CHROME, BASE, LAUNCH_ARGS } = require('./env');

const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0;
function ok(name, cond, extra) {
  if (cond) console.log('  ✓ ' + name + (extra ? ' — ' + extra : ''));
  else { fail++; console.log('  ✗ ' + name + (extra ? ' — ' + extra : '')); }
}

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: LAUNCH_ARGS });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 160)); });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(BASE, { waitUntil: 'networkidle2' });
  await wait(700);

  // ---------- 首页与详情 ----------
  const hub = await p.evaluate(() => {
    const card = document.querySelector('.proj-card[data-ng="poly"]');
    const ico = card && card.querySelector('.p-ico');
    return {
      cards: document.querySelectorAll('.proj-card').length,
      name: card ? card.querySelector('.p-name').textContent : '',
      icoOk: !!(ico && ico.complete && ico.naturalWidth > 0),
    };
  });
  ok('首页 18 张卡片', hub.cards === 18, String(hub.cards));
  ok('三角拼图卡片与图标', hub.name === '三角拼图' && hub.icoOk, hub.name);

  await p.evaluate(() => ngDetail('poly'));
  await wait(100);
  const detail = await p.evaluate(() => ({
    active: document.querySelector('.screen.active').id,
    title: document.getElementById('ngdTitle').textContent,
    desc: document.getElementById('ngdDesc').textContent,
    startBtn: document.getElementById('ngPracticeBtn').textContent,
    tutBtn: document.getElementById('ngTutBtn').textContent,
  }));
  ok('详情页与开始按钮', detail.active === 'ngdetail' && detail.title === '三角拼图' && /开始/.test(detail.startBtn), detail.startBtn);

  // ---------- 三档规格 + 确定性 ----------
  const gen = await p.evaluate(() => {
    const out = {};
    const sig = m => m.pieces.map(x => x.sol.map(c => c.join('')).sort().join('|')).sort().join(';');
    ['easy', 'medium', 'hard'].forEach(d => {
      const a = __BT.polyInit(d, 777), b2 = __BT.polyInit(d, 777), c = __BT.polyInit(d, 778);
      out[d] = {
        cells: a.target.length, pieces: a.pieces.length,
        sizes: a.pieces.map(x => x.size).reduce((s, v) => s + v, 0),
        det: sig(a) === sig(b2), diff: sig(a) !== sig(c),
      };
    });
    return out;
  });
  ok('简单：24 格 / 6 块', gen.easy.cells === 24 && gen.easy.pieces === 6 && gen.easy.sizes === 24, JSON.stringify(gen.easy));
  ok('中等：36 格 / 8 块', gen.medium.cells === 36 && gen.medium.pieces === 8 && gen.medium.sizes === 36, JSON.stringify(gen.medium));
  ok('困难：54 格 / 10 块', gen.hard.cells === 54 && gen.hard.pieces === 10 && gen.hard.sizes === 54, JSON.stringify(gen.hard));
  ok('同种子确定性 / 不同种子不同盘', gen.easy.det && gen.medium.det && gen.hard.det && gen.easy.diff && gen.hard.diff);

  // 连续 60 个种子都能生成合法切分
  const bulk = await p.evaluate(() => {
    let bad = 0;
    for (let s = 1; s <= 60; s++) {
      for (const d of ['easy', 'medium', 'hard']) {
        const m = __BT.polyInit(d, s * 97 + 5);
        if (m.placedCount !== 0 || m.pieces.some(x => !x.sol || x.sol.length !== x.size)) bad++;
      }
    }
    return bad;
  });
  ok('60 个种子 × 3 档全部生成成功', bulk === 0, 'bad=' + bulk);

  // ---------- 对局 UI + 点选/旋转/放置/移除 ----------
  await p.evaluate(() => __BT.ngStart('poly', 'easy', 123, 'practice'));
  await wait(200);
  const start = await p.evaluate(() => ({
    active: document.querySelector('.screen.active').id,
    cells: document.querySelectorAll('#ngStage [data-polycell]').length,
    tray: document.querySelectorAll('#ngStage [data-polypc]').length,
    hud: document.getElementById('ngHud').textContent,
    rotBtn: document.querySelector('[data-polyrot]').textContent,
  }));
  ok('开局渲染 24 格 / 6 块', start.active === 'ngplay' && start.cells === 24 && start.tray === 6, JSON.stringify(start));
  ok('HUD 显示剩余与用时', /剩余\s*6\s*\/\s*6/.test(start.hud) && /用时/.test(start.hud), start.hud);

  // 点选拼块 → 旋转按钮 → 点盘面放置
  const geom = await p.evaluate(() => {
    const m = NG.poly, p0 = m.pieces[0], idx = m.cellIndex[p0.sol[0].join(',')];
    const pc = document.querySelector('[data-polypc="0"]').getBoundingClientRect();
    const cell = document.querySelector('[data-polycell="' + idx + '"]').getBoundingClientRect();
    const rb = document.querySelector('[data-polyrot]').getBoundingClientRect();
    return { pc: [pc.left + pc.width / 2, pc.top + pc.height / 2], cell: [cell.left + cell.width / 2, cell.top + cell.height / 2], rb: [rb.left + rb.width / 2, rb.top + rb.height / 2] };
  });
  await p.mouse.click(geom.pc[0], geom.pc[1]); await wait(100);
  const sel = await p.evaluate(() => ({ sel: NG.poly.selected, cls: !!document.querySelector('.poly-pc.sel') }));
  ok('点拼块选中', sel.sel === 0 && sel.cls);
  await p.mouse.click(geom.rb[0], geom.rb[1]); await wait(100);
  const rot = await p.evaluate(() => NG.poly.pieces[0].rot);
  ok('旋转按钮每次 +1（60°）', rot === 1, 'rot=' + rot);
  // 转回 0 再放到解的位置
  await p.evaluate(() => { for (let i = 0; i < 5; i++) polyRotate(); });
  await wait(80);
  await p.mouse.click(geom.cell[0], geom.cell[1]); await wait(150);
  const placed = await p.evaluate(() => ({ n: NG.poly.placedCount, sel: NG.poly.selected, on: NG.poly.board.filter(x => x >= 0).length, hud: document.getElementById('ngHud').textContent }));
  ok('点盘面格放置拼块', placed.n === 1 && placed.sel === -1 && placed.on === 4, JSON.stringify(placed));
  ok('放置后 HUD 剩余 5/6', /剩余\s*5\s*\/\s*6/.test(placed.hud), placed.hud);
  // 点已放置的拼块拿回托盘
  const occ = await p.evaluate(() => {
    const idx = NG.poly.board.findIndex(x => x >= 0);
    const r = document.querySelector('[data-polycell="' + idx + '"]').getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  await p.mouse.click(occ[0], occ[1]); await wait(120);
  const removed = await p.evaluate(() => ({ n: NG.poly.placedCount, sel: NG.poly.selected, on: NG.poly.board.filter(x => x >= 0).length }));
  ok('点盘面已放拼块可拿回', removed.n === 0 && removed.sel === 0 && removed.on === 0, JSON.stringify(removed));

  // 拖拽放置
  const drag = await p.evaluate(() => {
    const m = NG.poly, p2 = m.pieces[2], idx = m.cellIndex[p2.sol[0].join(',')];
    const pc = document.querySelector('[data-polypc="2"]').getBoundingClientRect();
    const cell = document.querySelector('[data-polycell="' + idx + '"]').getBoundingClientRect();
    return { from: [pc.left + pc.width / 2, pc.top + pc.height / 2], to: [cell.left + cell.width / 2, cell.top + cell.height / 2] };
  });
  await p.mouse.move(drag.from[0], drag.from[1]);
  await p.mouse.down();
  for (let i = 1; i <= 8; i++) {
    await p.mouse.move(drag.from[0] + (drag.to[0] - drag.from[0]) * i / 8, drag.from[1] + (drag.to[1] - drag.from[1]) * i / 8);
    await wait(20);
  }
  const mid = await p.evaluate(() => ({ ghost: !!document.querySelector('.poly-drag-ghost'), prev: document.querySelectorAll('.poly-ghost polygon').length }));
  await p.mouse.up(); await wait(180);
  const after = await p.evaluate(() => ({ n: NG.poly.placedCount, ghost: !!document.querySelector('.poly-drag-ghost'), on: NG.poly.board.filter(x => x >= 0).length }));
  ok('拖拽过程有浮块与落点预览', mid.ghost && mid.prev > 0, JSON.stringify(mid));
  ok('拖拽松手落到盘面', after.n === 1 && !after.ghost && after.on > 0, JSON.stringify(after));

  // 无效落点：拖到已占用格不增加
  const inv = await p.evaluate(() => {
    const m = NG.poly, occIdx = m.board.findIndex(x => x >= 0);
    const pc = document.querySelector('[data-polypc="3"]').getBoundingClientRect();
    const cell = document.querySelector('[data-polycell="' + occIdx + '"]').getBoundingClientRect();
    return { from: [pc.left + pc.width / 2, pc.top + pc.height / 2], to: [cell.left + cell.width / 2, cell.top + cell.height / 2], before: m.placedCount };
  });
  await p.mouse.move(inv.from[0], inv.from[1]); await p.mouse.down();
  for (let i = 1; i <= 6; i++) {
    await p.mouse.move(inv.from[0] + (inv.to[0] - inv.from[0]) * i / 6, inv.from[1] + (inv.to[1] - inv.from[1]) * i / 6);
    await wait(20);
  }
  await p.mouse.up(); await wait(150);
  const invAfter = await p.evaluate(() => NG.poly.placedCount);
  ok('非法落点不放置', invAfter === inv.before, inv.before + ' → ' + invAfter);

  // ---------- 存档 / 恢复 ----------
  const sr = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    __BT.ngStart('poly', 'easy', 321, 'practice'); await wait(120);
    const m = NG.poly, idx = m.cellIndex[m.pieces[0].sol[0].join(',')];
    __BT.polyPlaceAt(0, idx, null); await wait(60);
    __BT.polySelect(1); __BT.polyRotate(); await wait(60);
    const saved = __BT.ngSaveData();
    __BT.resumeNg(saved); await wait(120);
    const m2 = NG.poly;
    return { placed: m2.placedCount, p0: m2.pieces[0].placed, rot1: m2.pieces[1].rot, cells: m2.board.filter(x => x >= 0).length, saved: saved.state };
  });
  ok('存档恢复已放拼块与旋转', sr.placed === 1 && sr.p0 && sr.rot1 === 1 && sr.cells === 4, JSON.stringify({ placed: sr.placed, rot1: sr.rot1, cells: sr.cells }));
  const badSave = await p.evaluate(async () => {
    const good = __BT.ngSaveData();
    const bad = JSON.parse(JSON.stringify(good));
    bad.state.board[0] = 99;
    __BT.resumeNg(bad); await new Promise(r => setTimeout(r, 100));
    return NG.poly.placedCount;
  });
  ok('损坏存档回退为空盘', badSave === 0, String(badSave));

  // ---------- 结算延迟（260ms）竞态：撤块 / 换一局 / 完成态存档恢复 ----------
  const settle = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('poly', 'easy', 565, 'practice'); await wait(100);
    __BT.polySolve(); await wait(40);
    const m = NG.poly, idx = m.board.findIndex(x => x >= 0);
    const rm = polyRemoveAt(idx);
    polyBoardTap(idx);
    const during = m.placedCount;
    await wait(420);
    return { rm, during, placed: m.placedCount, total: m.pieces.length, solved: NG.solved,
      winOn: document.getElementById('winOverlay').classList.contains('on') };
  });
  ok('最后一块落下后 260ms 内不能撤块，正常结算', settle.rm === false && settle.during === 6 && settle.placed === 6 && settle.solved && settle.winOn, JSON.stringify(settle));

  const swap = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('poly', 'easy', 566, 'practice'); await wait(100);
    __BT.polySolve(); await wait(40);
    ngStart('poly', 'easy', 567, 'practice');
    const m2 = NG.poly; await wait(450);
    return { seed: NG.seed, placed: m2.placedCount, total: m2.pieces.length, solved: NG.solved,
      winOn: document.getElementById('winOverlay').classList.contains('on') };
  });
  ok('结算延迟内换一局不被旧定时器误结算', swap.seed === 567 && swap.placed === 0 && !swap.solved && !swap.winOn, JSON.stringify(swap));

  const doneSave = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('poly', 'easy', 568, 'practice'); await wait(100);
    __BT.polySolve(); await wait(40);
    const saved = __BT.ngSaveData();
    await wait(420); hideWin();
    __BT.resumeNg(saved); await wait(300);
    const wo = document.getElementById('winOverlay');
    return { solved: NG.solved, placed: NG.poly.placedCount, winOn: !!(wo && wo.classList.contains('on')), timerOn: !!NG.timer,
      txt: wo ? wo.textContent.replace(/\s+/g, ' ').slice(0, 60) : '' };
  });
  ok('完成态存档恢复后自动结算（不卡在剩余 0 空转）', doneSave.solved && doneSave.placed === 6 && doneSave.winOn && !doneSave.timerOn && /完成/.test(doneSave.txt), doneSave.txt);

  // 拖拽途中换一局：浮块不残留、不把落点带进新盘
  const dg0 = await p.evaluate(() => {
    hideWin();
    __BT.ngStart('poly', 'easy', 569, 'practice');
    const r = document.querySelector('[data-polypc="0"]').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await wait(120);
  await p.mouse.move(dg0.x, dg0.y); await p.mouse.down();
  await p.mouse.move(dg0.x + 24, dg0.y + 70, { steps: 6 });
  const ghostMid = await p.evaluate(() => !!document.querySelector('.poly-drag-ghost'));
  await p.evaluate(() => ngStart('poly', 'easy', 570, 'practice'));
  await p.mouse.up(); await wait(150);
  const ghostAfter = await p.evaluate(() => ({ ghost: !!document.querySelector('.poly-drag-ghost'), placed: NG.poly.placedCount, hover: NG.poly.hover, dragId: NG.poly.dragId, seed: NG.seed }));
  ok('拖拽途中换一局不残留浮块、不误落子', ghostMid && !ghostAfter.ghost && ghostAfter.placed === 0 && ghostAfter.hover === -1 && ghostAfter.seed === 570, JSON.stringify(ghostAfter));

  // ---------- 通关结算 + PB + 挑战码 ----------
  const win = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    __BT.ngStart('poly', 'easy', 555, 'practice'); await wait(120);
    __BT.polySolve(); await wait(520);
    const wo = document.getElementById('winOverlay');
    const res = __BT.ngResult(), code = __BT.ngEncode(res), dec = __BT.ngDecode(code);
    const pb = JSON.parse(localStorage.getItem('bt_pb_poly_easy') || 'null');
    const shareCode = (BT_CODE.get() || {}).code || '';
    const parsed = BT_CODE.parse(shareCode);
    return {
      solved: NG.solved,
      winOn: !!(wo && wo.classList.contains('on')),
      winTxt: wo ? wo.textContent.replace(/\s+/g, ' ').slice(0, 120) : '',
      res, dec, pb: !!pb, shareCode, parsed: parsed ? { g: parsed.g, d: parsed.d } : null,
    };
  });
  ok('拼满自动结算并弹出结算层', win.solved && win.winOn, win.winTxt);
  ok('结算文案只报用时', /用时/.test(win.winTxt) && !/正确 0\/0/.test(win.winTxt), win.winTxt.slice(0, 60));
  ok('记录个人最佳（time 指标）', win.pb);
  ok('N1 挑战码可解码且难度合法', !!win.dec && win.dec.key === 'poly' && win.dec.diff === 'easy', JSON.stringify(win.dec));
  ok('统一分享码解析为 poly', win.parsed && win.parsed.g === 'poly' && win.parsed.d === 'E', win.shareCode + ' ' + JSON.stringify(win.parsed));

  // ---------- 教学 3 步 ----------
  const tut = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    ngDetail('poly'); await wait(80);
    ngShowTut(); await wait(100);
    const steps = [];
    for (let i = 0; i < 3; i++) {
      steps.push({ t: document.getElementById('ngTutTitle').textContent, mini: document.getElementById('ngTutMini').innerHTML.length });
      if (i < 2) { document.getElementById('ngTutNext').click(); await wait(60); }
    }
    document.getElementById('ngTutNext').click(); await wait(80);
    return { steps, after: document.querySelector('.screen.active').id };
  });
  ok('教学 3 步且可完成返回', tut.steps.length === 3 && tut.steps.every(s => s.mini > 20) && tut.after === 'ngdetail', JSON.stringify(tut.steps.map(s => s.t)));

  // ---------- 注册表（在线 / 铁人 / 每日） ----------
  const reg = await p.evaluate(() => {
    const d1 = {};
    for (let i = -400; i <= 0; i++) d1[DAILY.spec(i).game.k] = 1;
    const d3 = {};
    const d = new Date(Date.UTC(2026, 0, 1));
    for (let i = 0; i < 400; i++) {
      const dt = '' + d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
      DAILY3.spec(dt).events.forEach(e => { d3[e.key] = 1; });
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return {
      online: !!(window.ONLINE_CFG && ONLINE_CFG.poly),
      iron: IRON_PROJECTS.some(x => x.key === 'poly'),
      fix: IRON_FIX.poly,
      d1: !!d1.poly, d3: !!d3.poly,
      short: BT_CODE.make('poly', BT_CODE.shortDiff('easy'), 123, 10),
    };
  });
  ok('在线 / 铁人 / 每日 / Daily3 注册表含 poly', reg.online && reg.iron && reg.fix === 'medium' && reg.d1 && reg.d3, JSON.stringify(reg));
  ok('分享码前缀 POLY', /^#POLY-E-/.test(reg.short), reg.short);

  // ---------- 多视口布局（困难档最挤） ----------
  for (const [w, h, tag] of [[390, 844, '竖屏390'], [360, 640, '小屏360'], [740, 360, '横屏740']]) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await p.goto(BASE, { waitUntil: 'networkidle2' }); await wait(450);
    const m = await p.evaluate(async () => {
      document.documentElement.style.setProperty('--sys-top', '28px');
      document.documentElement.style.setProperty('--sys-bottom', '24px');
      __BT.ngStart('poly', 'hard', 12345, 'practice');
      await new Promise(r => setTimeout(r, 180));
      const card = document.querySelector('#ngStage .ng-card');
      const hud = document.getElementById('ngHud');
      const cr = card.getBoundingClientRect(), hr = hud.getBoundingClientRect();
      return {
        docW: document.documentElement.scrollWidth, vw: innerWidth,
        clipped: cr.left < -1 || cr.right > innerWidth + 1 || cr.bottom > innerHeight + 1,
        hudOut: hr.bottom > innerHeight + 2 || hr.top < -2,
        boardW: Math.round(document.querySelector('.poly-board').getBoundingClientRect().width),
      };
    });
    ok(tag + ' 困难档不溢出/不裁切', m.docW <= m.vw + 1 && !m.clipped && !m.hudOut && m.boardW > 100, JSON.stringify(m));
  }

  console.log('\n控制台错误：' + (errs.length ? errs.slice(0, 5).join(' | ') : '无'));
  if (errs.length) fail++;
  await b.close();
  console.log(fail === 0 ? '\n=== 三角拼图专项全部通过 ===' : '\n=== 共 ' + fail + ' 项失败 ===');
  process.exit(fail === 0 ? 0 : 1);
})();
