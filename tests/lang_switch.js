// 语言切换回归：点语言 chip 切到英文后，「JS 渲染 + data-noi18n」的区块必须跟着变。
//
// 背景：每日一题 / 成就 / 入口按钮这几块是 JS 写进去的，DOM 上又带 data-noi18n
// （防止词表覆盖 JS 值），所以词表扫不到；而 btLang() 读的是 window.BT_LANG，
// 切换语言时漏同步它 → 英文界面里这四块永远是中文，i18n_check 也查不出来。
//
// 用法：node lang_switch.js
const puppeteer = require('puppeteer-core');
const { CHROME, BASE, LAUNCH_ARGS } = require('./env');

const CJK = /[\u4e00-\u9fff]/;

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: LAUNCH_ARGS });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(BASE, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));

  const snap = () => ({
    dailyTag: (document.getElementById('dailyTag') || {}).textContent || '',
    dailyStreak: (document.getElementById('dailyStreak') || {}).textContent || '',
    dailyGo: (document.getElementById('dailyGo') || {}).textContent || '',
    ach: (document.getElementById('achEntry') || {}).textContent || '',
    aud: (document.getElementById('audSfx') || {}).textContent || '',
    h1: (document.querySelector('.hero h1') || {}).textContent || ''
  });

  await page.evaluate(() => { document.querySelector('#langRow [data-lang="en"]').click(); });
  await new Promise(r => setTimeout(r, 600));

  const out = await page.evaluate(snap);
  await browser.close();

  const fail = Object.keys(out).filter(k => CJK.test(out[k]));
  console.log('切到英文后:', JSON.stringify(out, null, 1));
  if (fail.length) {
    console.log('\n✗ 仍在显示中文：' + fail.join(', '));
    console.log('  多半是 window.BT_LANG 没跟着 LANG 同步（btLang() 读它）');
    process.exitCode = 1;
  } else {
    console.log('\n✓ 切换语言后各区块一致');
  }
})();
