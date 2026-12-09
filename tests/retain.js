/* 留存三项 + 分享卡回归：
   成就进度条 / 记录页近 5 次平均与趋势 / 连续天数节点 / 分享卡带成绩且不中英混排。
   跑法：BASE_URL=http://127.0.0.1:8099/index.html node tests/retain.js */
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

  // ---- 1 成就进度条 ----
  const ach = await p.evaluate(() => {
    localStorage.setItem('bt_ach_s', JSON.stringify({ plays: 3, games: { math: 1 }, combo: 2, week: 1, perfect: 0, pb: 1, iron: 0, pk: 0 }));
    localStorage.setItem('bt_ach', '{}');
    ACH.open();
    const box = document.getElementById('achOv');
    const bars = box.querySelectorAll('.ach-bar').length;
    const txt = box.querySelector('#achList').textContent;
    ACH.close();
    return { bars, txt };
  });
  ok('成就列表出现进度条', ach.bars >= 3, String(ach.bars));
  ok('十局老兵显示 3 / 10', /3 \/ 10/.test(ach.txt), ach.txt.replace(/\s+/g, ' ').slice(0, 120));
  ok('全能选手显示 1 / 16', /1 \/ 16/.test(ach.txt), ach.txt.replace(/\s+/g, ' ').slice(0, 200));

  // ---- 2 记录页近 5 次平均 + 趋势 ----
  const rec = await p.evaluate(() => {
    const now = Date.now();
    // 舒尔特算用时（越小越好）：后 5 次明显更快（80..50 vs 前 3 次 80/78/76 → 用 90/88/86 造对比）
    const seq = [90, 88, 86, 60, 58, 55, 52, 50];
    localStorage.setItem('bt_hist_schulte_n5', JSON.stringify(seq.map((v, i) => ({ p: v, t: v, n: 0, at: now - (seq.length - i) * 1000 }))));
    localStorage.setItem('bt_pb_schulte_n5', JSON.stringify({ p: 50, t: 50, n: 0, at: now }));
    show('records');
    const g = document.getElementById('recGrid');
    return { html: g.innerHTML, txt: g.textContent };
  });
  ok('记录页出现「近 5 次平均」', /近 5 次平均/.test(rec.txt), rec.txt.replace(/\s+/g, ' ').slice(0, 160));
  ok('趋势箭头向上（变快）', /↑/.test(rec.html) && /class="up"/.test(rec.html), rec.html.slice(0, 200));

  // ---- 3 连续天数节点 ----
  const mk = await p.evaluate(() => {
    const day = DAILY.spec().day;
    localStorage.setItem('bt_streak', JSON.stringify({ last: day, days: 3 }));
    DAILY.render();
    const t = document.getElementById('streakTrack');
    return { on: t.classList.contains('on'), dots: t.querySelectorAll('.st-dots i.on').length, txt: t.textContent };
  });
  ok('连击轨道出现', mk.on, JSON.stringify(mk));
  ok('点亮 3 个节点', mk.dots === 3, String(mk.dots));
  ok('提示还差 4 天', /3\/7/.test(mk.txt) && /4/.test(mk.txt), mk.txt);

  // ---- 4 分享卡带成绩 ----
  const cards = await p.evaluate(() => {
    const c = { g: 'math', diff: 'easy', seed: 12345, time: 42, code: '#MATH-EASY-AAAA-42' };
    const pb = { n: 20, p: 18, metric: 'correct', best: { p: 18 }, isNew: true };
    const withScore = BT_SHARE.card(c, pb);
    const timeCard = BT_SHARE.card(c, { n: 0, p: 42, metric: 'time', best: { p: 40 }, isNew: false });
    return { withScore, timeCard };
  });
  ok('分享卡带正确数', /18\/20/.test(cards.withScore), cards.withScore.replace(/\n/g, ' | '));
  ok('分享卡带题号', /#MATH-EASY-AAAA-42/.test(cards.withScore));
  ok('计时卡显示个人最佳', /个人最佳/.test(cards.timeCard) && /00:40/.test(cards.timeCard), cards.timeCard.replace(/\n/g, ' | '));

  // ---- 5 英文下分享卡不出现中文 ----
  const enCard = await p.evaluate(() => {
    BTI18N.set('en');
    const s = BT_SHARE.card({ g: 'math', diff: 'easy', seed: 1, time: 42, code: '#MATH-EASY-1-42' }, { n: 20, p: 18, metric: 'correct', isNew: true });
    BTI18N.set('zh-Hans');
    return s;
  });
  ok('英文分享卡无中文字符', !/[\u4e00-\u9fa5]/.test(enCard), enCard.replace(/\n/g, ' | '));

  const realErrs = errs.filter(e => !/net::ERR|Failed to load resource|favicon/i.test(e));
  ok('无 JS 报错', realErrs.length === 0, realErrs.slice(0, 3).join(' | '));

  await b.close();
  console.log(fail ? `\n${fail} 项失败` : '\n全部通过');
  if (fail) process.exitCode = 1;
})();
