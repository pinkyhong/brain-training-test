// itch 单机包专项检查：dist_itch/ 的产物是否真的可用、真的没有在线残留。
// 与 smoke.js 的区别：smoke 测的是网页正式版，这里测的是 ITCH=true 的构建产物。
//
// 用法：
//   ./deploy_itch.sh --keep
//   (cd dist_itch && python3 -m http.server 8099 &)
//   BASE_URL=http://127.0.0.1:8099/index.html node tests/itch_build.js
const puppeteer = require('puppeteer-core');
const { CHROME, BASE } = require('./env');

const URL = process.env.BASE_URL || BASE;

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errs = [];
  const net = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 160)); });
  page.on('request', r => {
    const u = r.url();
    if (/supabase|abacus/.test(u)) net.push(u.slice(0, 90));
  });
  page.on('requestfailed', r => {
    const u = r.url();
    // itch 包里不该再有 supabase.js / manifest 的 404
    if (!/favicon/.test(u)) errs.push('REQFAIL: ' + u.slice(0, 90));
  });

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(URL, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 900));

  const out = await page.evaluate(() => {
    const vis = el => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const q = s => document.querySelector(s);
    const cards = [...document.querySelectorAll('.proj-card[data-proj],.proj-card[data-ng]')];
    const badges = [...document.querySelectorAll('.p-badge')];
    // itch 模式角标不再整行隐藏，而是用 ::after 显示「练习 / 好友挑战码」（四语）
    const badgeAfters = badges.map(b => getComputedStyle(b, '::after'));
    const badgeTexts = [...new Set(badgeAfters.map(a => String(a.content || '')))];
    const badgeFs = badgeAfters.length ? parseFloat(badgeAfters[0].fontSize) : 0;
    const dailyName = (q('#dailyName') || {}).textContent || '';

    return {
      itchClass: document.documentElement.className.includes('itch'),
      cardCount: cards.length,
      cardsVisible: cards.filter(vis).length,
      badgeVisible: badges.filter(vis).length,
      badgeTexts: badgeTexts,
      badgeFs: badgeFs,
      hubNetVisible: vis(q('#hubNet')),
      hubStatsVisible: vis(q('#hubStats')),
      onlineBtnsVisible: [...document.querySelectorAll('[data-online],#ngOnlineBtn,#ironOnline')].filter(vis).length,
      verUpdateVisible: vis(q('#verUpdate')),
      dailyName: dailyName.trim(),
      manifestLink: !!q('link[rel="manifest"]'),
      supabaseLoaded: typeof window.supabase !== 'undefined',
      dailyText: (q('#dailyTag') || {}).textContent || '',
    };
  });

  // 进一款游戏的详情页，确认开始按钮可点、能进对局屏
  const play = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const card = document.querySelector('.proj-card[data-ng="cube"]');
    if (!card) return { ok: false, why: '找不到数立方体卡片' };
    card.click();
    await wait(400);
    const detail = document.querySelector('.screen.active');
    const detailId = detail ? detail.id : '';
    const start = [...document.querySelectorAll('.screen.active button')]
      .find(b => /开始|练习|挑战|Start/i.test(b.textContent || ''));
    if (!start) return { ok: false, why: '详情页找不到开始按钮', detailId };
    start.click();
    await wait(700);
    const after = document.querySelector('.screen.active');
    return {
      ok: !!after && after.id !== detailId,
      detailId,
      afterId: after ? after.id : '',
      hasBoard: !!document.querySelector('.screen.active .ng-board, .screen.active .board, .screen.active .ng-cell'),
    };
  });

  await browser.close();

  const fail = [];
  if (!out.itchClass) fail.push('ITCH 标记未生效（html 上没有 itch 类）');
  if (out.cardCount !== 16) fail.push(`首页游戏卡片 ${out.cardCount} 个，应为 16`);
  if (out.cardsVisible !== 16) fail.push(`可见卡片只有 ${out.cardsVisible} 个`);
  // 旧断言按「角标应整行隐藏」判定；现设计为 ::after 显示「练习 / 好友挑战码」（四语）
  if (out.badgeVisible !== 16) fail.push(`角标可见 ${out.badgeVisible} 个，应为 16（itch 改为显示新文案，不再隐藏）`);
  if (!(out.badgeFs > 0)) fail.push('角标 ::after 未显示（字号为 0 或缺失）');
  var badgeOk = /练习 \/ 好友挑战码|練習 \/ 好友挑戰碼|Practice \/ Friend codes|練習 \/ フレンドコード/;
  if (!out.badgeTexts.length || out.badgeTexts.some(function(t){ return !badgeOk.test(t); }))
    fail.push('角标文案未改口：' + out.badgeTexts.join(' , '));
  if (out.hubNetVisible) fail.push('在线人数条仍可见');
  if (out.hubStatsVisible) fail.push('访问统计仍可见');
  if (out.onlineBtnsVisible > 0) fail.push(`仍有 ${out.onlineBtnsVisible} 个在线按钮可见`);
  if (out.verUpdateVisible) fail.push('版本更新提示仍可见');
  if (out.manifestLink) fail.push('manifest 链接未移除（itch 里会 404）');
  if (out.supabaseLoaded) fail.push('supabase SDK 仍被加载');
  if (!out.dailyName || out.dailyName === '—') fail.push('每日一题没渲染出游戏名');
  if (net.length) fail.push('仍在请求外部服务：' + net.join(' , '));
  if (!play.ok) fail.push('进详情页/开局失败：' + (play.why || `${play.detailId} → ${play.afterId}`));
  if (errs.length) fail.push('控制台报错：' + errs.slice(0, 4).join(' | '));

  console.log('--- itch 包检查 ---');
  console.log(JSON.stringify({ ...out, play }, null, 2));
  if (fail.length) {
    console.log('\n✗ 失败项：');
    fail.forEach(f => console.log('  - ' + f));
    process.exitCode = 1;
  } else {
    console.log('\n✓ itch 包通过：16 卡片齐全、在线残留清零、无外部请求、可进对局');
  }
})();
