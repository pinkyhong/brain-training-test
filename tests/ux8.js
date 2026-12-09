/* 体验提升八项验收：对应 docs 评审 2.1 / 2.2 / 2.3 / 3.1 / 3.2 / 3.3 / 3.4 / 3.7 */
const puppeteer = require('puppeteer-core');
const { CHROME, BASE, LAUNCH_ARGS } = require('./env');

const wait = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
function ok(name, cond, extra) {
  if (cond) console.log('  ok ' + name + (extra ? ' — ' + extra : ''));
  else { bad++; console.log('  FAIL ' + name + (extra ? ' — ' + extra : '')); }
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: LAUNCH_ARGS });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 160)); });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.goto(BASE, { waitUntil: 'networkidle2' });
  await wait(700);

  // ---------- 2.2 每日训练卡 ----------
  const d3 = await page.evaluate(() => {
    const n = document.getElementById('d3Name');
    const row = document.querySelector('.daily-row');
    const cs = getComputedStyle(row);
    const left = document.querySelector('#d3Card .dc-left');
    return {
      text: n ? n.textContent : '',
      cols: cs.gridTemplateColumns.split(' ').length,
      clipped: left ? (left.scrollWidth > left.clientWidth + 1) : null,
      w: left ? left.clientWidth : 0,
      spec: DAILY3.spec().events.map(e => e.key)
    };
  });
  ok('2.2 卡片写出三项名字', d3.text.split(' · ').length === 3 && d3.spec.length === 3, d3.text);
  ok('2.2 窄屏纵向堆叠', d3.cols === 1, 'grid cols=' + d3.cols);
  ok('2.2 名字没被裁掉', d3.clipped === false, 'left 宽 ' + d3.w + 'px');

  // ---------- 2.3 轮换分布 ----------
  const rot = await page.evaluate(() => {
    const cnt = {}, all = {};
    const d = new Date(Date.UTC(2026, 11, 1));
    for (let i = 0; i < 365; i++) {
      const dt = '' + d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
      const ev = DAILY3.spec(dt).events;
      cnt[ev[2].key] = (cnt[ev[2].key] || 0) + 1;
      ev.forEach(e => { all[e.key] = (all[e.key] || 0) + 1; });
      d.setUTCDate(d.getUTCDate() + 1);
    }
    const vals = Object.values(all);
    return { min: Math.min(...vals), max: Math.max(...vals), third: Math.max(...Object.values(cnt)) };
  });
  ok('2.3 16 款分布均匀', rot.max / rot.min < 2, `全年 每款 ${rot.min}–${rot.max} 次（期望 68）`);
  ok('2.3 第三项不再扎堆', rot.third <= 45, '单款最多占 ' + rot.third + '/365 天');

  // ---------- 2.1 答错揭晓 ----------
  const w1 = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    __BT.ngStart('math', 'easy', 123);
    await wait(120);
    const cur = NG.math.current;
    let wrong = 0;
    for (let i = 0; i < 4; i++) if (i !== cur.correct) { wrong = i; break; }
    const q0 = document.querySelector('#ngStage .ng-question').textContent;
    document.querySelector('[data-ngopt="' + wrong + '"]').click();
    await wait(160);
    const okBtn = document.querySelector('[data-ngopt="' + cur.correct + '"]');
    const reveal = document.querySelector('#ngStage .ng-reveal');
    const q1 = document.querySelector('#ngStage .ng-question').textContent;
    const review = (NG.review || []).slice();
    await wait(420);
    const q2 = document.querySelector('#ngStage .ng-question') ? document.querySelector('#ngStage .ng-question').textContent : '';
    await wait(700);
    const q3 = document.querySelector('#ngStage .ng-question') ? document.querySelector('#ngStage .ng-question').textContent : '';
    return {
      okMarked: okBtn ? okBtn.classList.contains('ok') : false,
      revealTxt: reveal ? reveal.textContent : '',
      correct: cur.options[cur.correct],
      stayed: q0 === q1,
      stayedLate: q2 === q0,
      advancedLate: q3 !== q0,
      review: review.length ? review[0] : null
    };
  });
  ok('2.1 正确项被标绿', w1.okMarked);
  ok('2.1 题干下有「正确答案：X」', w1.revealTxt.indexOf(String(w1.correct)) >= 0 && /正确答案|Correct answer/.test(w1.revealTxt), w1.revealTxt.replace(/\s+/g, ' '));
  ok('2.1 答错后停留够读', w1.stayed && w1.stayedLate && w1.advancedLate, '160ms/580ms 仍在原题，1280ms 才翻题');
  ok('2.1 记录进错题回顾', !!w1.review && String(w1.review.q).indexOf('=') > 0, w1.review ? (w1.review.n + ' ' + w1.review.q + ' → ' + w1.review.a) : 'null');

  // ---------- 3.1 分档结算 ----------
  const tiers = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const out = {};
    async function run(p, n, label) {
      showWin('🎉', '完成', 'x', [{ t: '返回', p: true, fn: function () {} }], { pb: { metric: 'correct', n: n, p: p, first: false, isNew: false, game: 'math', p: p, d: 'easy' } });
      await wait(160);
      const card = document.getElementById('winCard');
      out[label] = {
        emoji: card.querySelector('.we').textContent.trim(),
        burst: card.querySelectorAll('.win-burst').length,
        share: Array.from(card.querySelectorAll('.win-btns button')).some(b => /分享|Challenge/.test(b.textContent))
      };
      hideWin();
      await wait(60);
    }
    await run(0, 20, 'zero');
    await run(6, 20, 'low');     // 30%
    await run(15, 20, 'mid');    // 75%
    await run(20, 20, 'high');   // 100%
    return out;
  });
  ok('3.1 0 分不撒花不分享', tiers.zero.burst === 0 && tiers.zero.share === false, '表情 ' + tiers.zero.emoji);
  ok('3.1 低分少撒花换表情', tiers.low.burst === 6 && tiers.low.emoji !== '🎉', tiers.low.emoji + ' / ' + tiers.low.burst + ' 粒');
  ok('3.1 中分中等庆祝', tiers.mid.burst === 10, tiers.mid.emoji + ' / ' + tiers.mid.burst + ' 粒');
  ok('3.1 满分满庆祝', tiers.high.burst === 14, tiers.high.emoji + ' / ' + tiers.high.burst + ' 粒');

  // ---------- 3.7 结算入场 ----------
  const anim = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    showWin('🎉', '完成', 'x', [{ t: '返回', p: true, fn: function () {} }], {});
    await wait(60);
    const a = getComputedStyle(document.getElementById('winCard')).animationName;
    hideWin();
    return a;
  });
  ok('3.7 结算卡有入场动画', /cardIn/.test(anim), anim);

  // ---------- 3.2 连连看换选 ----------
  const lk = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const calls = [];
    const orig = SFX.judge;
    SFX.judge = function (o) { calls.push(o); return orig.apply(this, arguments); };
    __BT.linkStart(6, 4, 'practice', 123);
    await wait(150);
    const L = __BT.L;
    // 找两张不同图案的相邻可用牌
    let a = null, b = null;
    for (let r = 0; r < L.rows && !b; r++) for (let c = 0; c < L.cols && !b; c++) {
      if (L.grid[r][c] === null) continue;
      if (!a) { a = [r, c]; continue; }
      if (L.grid[r][c] !== L.grid[a[0]][a[1]]) b = [r, c];
    }
    document.querySelectorAll('#linkBoard .ltile')[a[0] * L.cols + a[1]].click();
    await wait(40);
    document.querySelectorAll('#linkBoard .ltile')[b[0] * L.cols + b[1]].click();
    await wait(120);
    const selAfter = L.sel ? [L.sel.r, L.sel.c] : null;
    SFX.judge = orig;
    return { calls, selAfter, b };
  });
  ok('3.2 换目标不报错', lk.calls.filter(x => x === false).length === 0, '错误判定 ' + lk.calls.filter(x => x === false).length + ' 次');
  ok('3.2 换选后选中第二张', lk.selAfter && lk.selAfter[0] === lk.b[0] && lk.selAfter[1] === lk.b[1]);

  // ---------- 3.3 快闪键盘 ----------
  const fl = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    __BT.flStart('practice', 1);
    await wait(2500);              // 等显示阶段结束进入输入
    return { phase: __BT.F.phase, input: __BT.F.input };
  });
  await page.keyboard.press('7');
  await wait(80);
  const fl2 = await page.evaluate(() => __BT.F.input);
  ok('3.3 快闪进入输入态', fl.phase === 'input', 'phase=' + fl.phase);
  ok('3.3 物理键盘能输入', fl2.indexOf('7') === 0, 'F.input="' + fl2 + '"');
  await page.keyboard.press('Backspace');
  await wait(60);
  const fl3 = await page.evaluate(() => __BT.F.input);
  ok('3.3 退格能删除', fl3 === '', '"' + fl3 + '"');

  // ---------- 3.4 铁人固定中档 ----------
  const iron = await page.evaluate(async () => {
    const bad = [];
    for (let t = 0; t < 40; t++) {
      ironRenderRandom();
      ironDrawn.forEach(e => {
        const want = IRON_FIX[e.key];
        if (want !== undefined && String(want) !== String(e.val)) bad.push(e.key + '=' + e.val + '(want ' + want + ')');
      });
    }
    show('hub');
    return bad;
  });
  ok('3.4 铁人随机不再抽到极端档', iron.length === 0, iron.slice(0, 4).join(', ') || '40 次抽签全部中档');

  // ---------- 控制台 ----------
  await wait(200);
  ok('无控制台错误', errs.length === 0, errs.slice(0, 3).join(' | '));

  await browser.close();
  console.log(bad === 0 ? '\n全部通过' : '\n失败 ' + bad + ' 项');
  if (bad) process.exitCode = 1;
})();
