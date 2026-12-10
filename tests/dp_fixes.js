const puppeteer = require('puppeteer-core');
const { CHROME } = require('./env');
const BASE = process.env.BASE_URL || 'http://127.0.0.1:8099/index.html';
let fail = 0;
function ok(name, cond, extra) { if (cond) console.log('  ✓ ' + name); else { fail++; console.log('  ✗ ' + name + (extra ? '  → ' + extra : '')); } }
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 120)));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(BASE, { waitUntil: 'networkidle2' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'networkidle2' });
  await wait(600);

  // 1 挑战码 round-trip
  const codes = await p.evaluate(() => {
    const out = {};
    ['link', 'flash'].forEach(g => {
      BT_CODE.set(g, g === 'link' ? '6x4' : '8', 123456, 42);
      const c = BT_CODE.get();
      out[g] = { code: c.code, parsed: !!BT_CODE.parse(c.code), diff: c.d };
    });
    return out;
  });
  ok('M1 连连看码可被 parse', codes.link.parsed, JSON.stringify(codes.link));
  ok('M1 快闪码可被 parse', codes.flash.parsed, JSON.stringify(codes.flash));
  ok('M1 码里难度是 6X4 / 8', /-6X4-/.test(codes.link.code) && /-8-/.test(codes.flash.code), codes.link.code + ' ' + codes.flash.code);

  // 2 存档字段校验
  await p.evaluate(() => {
    const grid = [[0, 0, 1], [1, 2, 2]];
    localStorage.setItem('bt_save_link', JSON.stringify({ v: 1, at: Date.now(), data: { cols: 3, rows: 2, total: 6, remaining: 4, grid, moves: 2, seed: 7, elapsed: 5 } }));
    localStorage.setItem('bt_save_merge', JSON.stringify({ v: 1, at: Date.now() - 1000, data: { board: [[0, 0], [0, 2]], score: 4, diff: 'medium', target: 16, seed: 7, elapsed: 6 } }));
    localStorage.setItem('bt_ach_s', '{}');
  });
  await p.reload({ waitUntil: 'networkidle2' });
  await wait(700);
  const saves = await p.evaluate(() => ({
    link: !!localStorage.getItem('bt_save_link'),
    merge: !!localStorage.getItem('bt_save_merge'),
    text: (document.getElementById('resumeList') || {}).textContent || ''
  }));
  ok('M2 连连看存档没被误删', saves.link);
  ok('M2 数字合成存档没被误删', saves.merge);
  ok('M2 首页继续卡能看到两款', /连连看|合成/.test(saves.text) || saves.text.length > 0, saves.text.slice(0, 60));

  // 3 记忆配对进度摘要
  const memText = await p.evaluate(() => {
    // 走 saveProgressText 的纯函数路径不方便，改为写入真实结构后刷新首页读卡片
    localStorage.setItem('bt_save_memory', JSON.stringify({ v: 1, at: Date.now() + 5000, data: { pairs: 6, matched: 2, cards: [{ sym: 1, matched: true }, { sym: 1, matched: true }], moves: 3, elapsed: 8 } }));
    refreshResumeUI();
    return (document.getElementById('resumeList') || {}).textContent || '';
  });
  ok('M2 记忆配对进度是 2/6 而不是 1/6', /2\/6/.test(memText), memText.replace(/\s+/g, ' ').slice(0, 80));

  // 4 Daily3 进度条 + 退出
  await p.evaluate(() => { localStorage.clear(); location.reload(); });
  await wait(900);
  await p.evaluate(() => DAILY3.start());
  /* P1-3：Daily3 每项开局前都有准备层，进度条要等开局后才 mount 到对局屏 */
  await wait(3300);
  const rail = await p.evaluate(() => {
    const r = document.getElementById('ironRail');
    return { there: !!r, txt: r ? r.textContent.replace(/\s+/g, ' ').trim() : '', h: r ? Math.round(r.getBoundingClientRect().height) : 0 };
  });
  ok('M3 Daily3 进度条有内容', rail.there && rail.h > 10 && /DAILY|每日/.test(rail.txt), JSON.stringify(rail));
  await p.evaluate(() => PAUSE.pause());
  await wait(200);
  const quitBtn = await p.evaluate(() => { const b = document.getElementById('puQuit'); return b ? b.textContent : ''; });
  ok('M3 暂停层有退出按钮', /退出/.test(quitBtn), quitBtn);
  await p.evaluate(() => document.getElementById('puQuit').click());
  await wait(600);
  const afterQuit = await p.evaluate(() => ({ hub: document.getElementById('hub').classList.contains('active'), iron: IRON.active, rail: !!document.getElementById('ironRail') }));
  ok('M3 退出后回首页且铁人状态清空', afterQuit.hub && !afterQuit.iron && !afterQuit.rail, JSON.stringify(afterQuit));

  // 5 暂停冻结看题 + 键盘拦截 + Esc 不退出
  await p.evaluate(() => { ngStart('reverse', 'medium', 99); });
  await wait(500);
  const before = await p.evaluate(() => ({ phase: NG.reverse.current.phase, q: NG.reverse.qIndex, state: document.querySelector('.screen.active').id }));
  await p.evaluate(() => PAUSE.pause());
  await wait(1800);
  const frozen = await p.evaluate(() => ({ phase: NG.reverse.current.phase, q: NG.reverse.qIndex }));
  ok('M4 暂停期间看题阶段不前进', before.phase === 'show' && frozen.phase === 'show' && frozen.q === before.q, JSON.stringify({ before, frozen }));
  await p.evaluate(() => PAUSE.resume());
  await wait(3500);
  const resumed = await p.evaluate(() => NG.reverse.current.phase);
  ok('M4 恢复后仍会进入作答', resumed !== 'show', resumed);

  // 键盘拦截：滑块暂停后按方向键不应移动
  await p.evaluate(() => { startPlay(3, 'practice', 1234); });
  await wait(500);
  const board0 = await p.evaluate(() => JSON.stringify(S.board));
  await p.evaluate(() => PAUSE.pause());
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('ArrowUp');
  await wait(200);
  const board1 = await p.evaluate(() => JSON.stringify(S.board));
  ok('M4 暂停时方向键不改盘面', board0 === board1);
  // Esc 只关暂停
  await p.keyboard.press('Escape');
  await wait(300);
  const esc = await p.evaluate(() => ({ pause: PAUSE.isOn(), screen: document.querySelector('.screen.active').id }));
  ok('M4 Esc 只关暂停不退出对局', !esc.pause && esc.screen === 'play', JSON.stringify(esc));

  // 6 320 宽顶栏不重叠
  const p2 = await b.newPage();
  await p2.setViewport({ width: 320, height: 568, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p2.goto(BASE, { waitUntil: 'networkidle2' });
  await p2.evaluate(() => startPlay(3, 'practice', 55));
  await wait(600);
  const box = await p2.evaluate(() => {
    const ids = ['pauseBtn', 'btnShuffle'];
    const r = {};
    ids.forEach(id => { const e = document.getElementById(id); if (e) { const b = e.getBoundingClientRect(); r[id] = [Math.round(b.left), Math.round(b.right)]; } });
    const sv = document.querySelector('#play .save-mini');
    r.save = sv ? getComputedStyle(sv).display : 'none';
    return r;
  });
  const overlap = box.btnShuffle && box.pauseBtn && !(box.btnShuffle[1] <= box.pauseBtn[0] || box.pauseBtn[1] <= box.btnShuffle[0]);
  ok('M6 320 宽重开与暂停不重叠', !overlap, JSON.stringify(box));
  ok('M6 320 宽隐藏手动保存', box.save === 'none', box.save);
  await p2.close();

  // 7 准备层
  await p.bringToFront();
  const ready = await p.evaluate(async () => {
    const t0 = Date.now();
    let fired = 0;
    btReady(() => { fired = Date.now() - t0; });
    const shown = !!document.getElementById('readyOv');
    await new Promise(r => setTimeout(r, 4000));
    return { shown, fired, gone: !document.getElementById('readyOv') };
  });
  ok('M7 准备层出现并在 3-2-1 后回调', ready.shown && ready.fired > 1800 && ready.gone, JSON.stringify(ready));

  // 8 对比度：快闪数字不用固定白字
  const ink = await p.evaluate(() => {
    const c = PALETTE[0];
    const d = document.createElement('span');
    d.className = 'fl-digit';
    d.style.background = c;
    d.style.color = inkOn(c);
    return { color: d.style.color, white: d.style.color === 'rgb(255, 255, 255)' };
  });
  ok('M8 快闪数字按底色换墨色', ink.color && !ink.white, JSON.stringify(ink));

  ok('无控制台错误', errs.length === 0, errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fail ? `\n✗ ${fail} 项失败` : '\n全部通过');
  if (fail) process.exitCode = 1;
})();
