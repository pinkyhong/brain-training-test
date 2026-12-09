/* itch 评审第二批（M10）回归：记录页难度码 / NG 空档误删 / 详情页按钮文案 /
   结算层屏校验 / 铁人计入成就 / 在线 PK 并列 / itch 角标 / 版本号一致 /
   记录页入口 / 清除成绩与成就。
   跑法：BASE_URL=http://127.0.0.1:8099/index.html node tests/m10_fixes.js */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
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

  // ---- 1 记录页不再摊内部难度码 ----
  await p.evaluate(() => {
    const rec = (p, t) => ({ p, t, n: 0, at: Date.now() });
    localStorage.setItem('bt_pb_sudoku_4-easy', JSON.stringify(rec(300, 300)));
    localStorage.setItem('bt_pb_memory_p6', JSON.stringify(rec(22, 22)));
    localStorage.setItem('bt_pb_schulte_n4', JSON.stringify(rec(18, 18)));
    localStorage.setItem('bt_pb_link_6x4', JSON.stringify(rec(31, 31)));
    localStorage.setItem('bt_pb_flash_8', JSON.stringify({ p: 7, t: 40, n: 8, at: Date.now() }));
    localStorage.removeItem('bt_pb_math_easy');
  });
  const recTxt = await p.evaluate(() => {
    show('records');
    return (document.getElementById('recGrid') || {}).textContent || '';
  });
  ok('M10 数独记录显示 4×4 · 简单', /4×4 · 简单/.test(recTxt), recTxt.slice(0, 120));
  ok('M10 记忆配对显示 6 对', /6 对/.test(recTxt), recTxt.slice(0, 120));
  ok('M10 舒尔特显示 4×4', /4×4/.test(recTxt), recTxt.slice(0, 120));
  ok('M10 连连看显示 6×4', /6×4/.test(recTxt), recTxt.slice(0, 120));
  ok('M10 快闪显示 标准', /标准/.test(recTxt), recTxt.slice(0, 160));
  ok('M10 记录页没有裸难度码', !/n4|p6|4-easy|6x4/.test(recTxt), recTxt.slice(0, 160));

  // ---- 2 NG 开局不久返回，存档不再被误判空档 ----
  await p.evaluate(() => {
    localStorage.setItem('bt_save_math', JSON.stringify({
      v: 1, at: Date.now(), data: { key: 'math', diff: 'easy', seed: 99, elapsed: 0, moves: 0,
        state: { qIndex: 3, total: 20, correct: 3, wrong: 0, score: 3, combo: 0,
          current: { q: '1+1', a: 2, phase: 'ask' }, rngState: 12345 } }
    }));
    refreshResumeUI();
  });
  const keepNg = await p.evaluate(() => !!localStorage.getItem('bt_save_math'));
  ok('M10 答了 3 题的 NG 存档没被删', keepNg);

  // ---- 3 详情页「开始 · 难度」跟着 NG.diff 走 ----
  const diffBtn = await p.evaluate(() => {
    NG.key = 'math'; NG.diff = 'easy'; show('ngdetail');
    const a = document.getElementById('ngPracticeBtn').textContent;
    NG.diff = 'hard'; show('ngdetail');
    const c = document.getElementById('ngPracticeBtn').textContent;
    return { a, c };
  });
  ok('M10 详情页按钮先是「简单」', /简单/.test(diffBtn.a), diffBtn.a);
  ok('M10 换成困难后按钮同步', /困难/.test(diffBtn.c), diffBtn.c);

  // ---- 4 结算层不压到详情页 ----
  const guard = await p.evaluate(() => {
    hideWin(); show('ngdetail');
    NG.key = 'math'; NG.diff = 'easy'; NG.solved = false; NG.mode = 'practice';
    window.ngFinish();
    const left = document.getElementById('winOverlay').classList.contains('on');
    return { left, solved: NG.solved };
  });
  ok('M10 离开对局页后不再弹结算', !guard.left, JSON.stringify(guard));

  // ---- 5 铁人 / 每日训练计入成就局数 ----
  const ironPlays = await p.evaluate(() => {
    localStorage.setItem('bt_ach_s', JSON.stringify({ plays: 0, games: {}, combo: 0, week: 0, perfect: 0, pb: 0, iron: 0, pk: 0 }));
    IRON.events = [{ key: 'math' }, { key: 'maze' }, { key: 'cube' }];
    IRON.times = [1, 2, 3]; IRON.total = 6; IRON.online = false; IRON.daily3 = false;
    window.ironFinish();
    const s = JSON.parse(localStorage.getItem('bt_ach_s') || '{}');
    return { plays: s.plays, games: Object.keys(s.games || {}).sort().join(',') };
  });
  ok('M10 铁人三项计入 3 局', ironPlays.plays === 3, JSON.stringify(ironPlays));
  ok('M10 三款玩法都记进 games', ironPlays.games === 'cube,math,maze', ironPlays.games);

  // ---- 6 在线 PK 并列名次（闭包内函数，走源码断言 + 名次口径） ----
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  ok('M10 在线 PK 有并列判定', /function gpkTie\(/.test(src) && /gpkRanks\(list\)/.test(src) && /btTr\('并列'\)/.test(src));

  // ---- 7 版本号：首页与代码常量一致 ----
  const ver = await p.evaluate(() => ({ web: (document.getElementById('verWeb') || {}).textContent || '', c: window.BT_WEB_VER }));
  ok('M10 首页版本号 = 代码常量', ver.web.trim() === ver.c && /^\d+\.\d+\.\d+$/.test(ver.c), JSON.stringify(ver));

  // ---- 8 首页记录入口 ----
  const recEntry = await p.evaluate(() => {
    show('hub');
    const btn = document.getElementById('hubRec');
    if (!btn) return { has: false };
    btn.click();
    return { has: true, active: document.getElementById('records').classList.contains('active') };
  });
  ok('M10 首页有记录入口', recEntry.has);
  ok('M10 点记录入口进记录页', recEntry.active, JSON.stringify(recEntry));

  // ---- 9 清除范围：只清进度 / 含成绩与成就 ----
  const clearScopes = await p.evaluate(() => {
    localStorage.setItem('bt_save_slide', JSON.stringify({ v: 1, at: Date.now(), data: { n: 3, board: [1, 2, 3], blank: 8, moves: 2, seed: 1, elapsed: 3 } }));
    localStorage.setItem('bt_pb_math_easy', JSON.stringify({ p: 18, t: 30, n: 20, at: Date.now() }));
    localStorage.setItem('bt_ach', JSON.stringify({ first: 1 }));
    window.clearAllSaves();
    const a = { save: !!localStorage.getItem('bt_save_slide'), pb: !!localStorage.getItem('bt_pb_math_easy'), ach: !!localStorage.getItem('bt_ach') };
    localStorage.setItem('bt_save_slide', JSON.stringify({ v: 1, at: Date.now(), data: { n: 3, board: [1, 2, 3], blank: 8, moves: 2, seed: 1, elapsed: 3 } }));
    window.clearAllData();
    const c = { save: !!localStorage.getItem('bt_save_slide'), pb: !!localStorage.getItem('bt_pb_math_easy'), ach: !!localStorage.getItem('bt_ach') };
    return { a, c };
  });
  ok('M10 只清进度不动成绩', clearScopes.a.save === false && clearScopes.a.pb === true && clearScopes.a.ach === true, JSON.stringify(clearScopes.a));
  ok('M10 含成绩与成就一并清掉', clearScopes.c.save === false && clearScopes.c.pb === false && clearScopes.c.ach === false, JSON.stringify(clearScopes.c));

  // ---- 10 itch 角标改口而不是消失 ----
  const q = await b.newPage();
  await q.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await q.goto(BASE + '?itch=1', { waitUntil: 'networkidle2' });
  await wait(500);
  const badge = await q.evaluate(() => {
    const el = document.querySelector('.p-badge');
    if (!el) return { has: false };
    const cs = getComputedStyle(el);
    const af = getComputedStyle(el, '::after');
    return { has: true, display: cs.display, content: af.content, fs: af.fontSize };
  });
  ok('M10 itch 包角标仍在', badge.has && badge.display !== 'none', JSON.stringify(badge));
  ok('M10 itch 角标文案已改口', /练习 \/ 好友挑战码|Practice/.test(String(badge.content)), String(badge.content));

  const realErrs = errs.filter(e => !/net::ERR|Failed to load resource|favicon/i.test(e));
  ok('无 JS 报错', realErrs.length === 0, realErrs.slice(0, 3).join(' | '));

  await b.close();
  console.log(fail ? `\n${fail} 项失败` : '\n全部通过');
  if (fail) process.exitCode = 1;
})();
