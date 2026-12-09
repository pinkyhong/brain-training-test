/**
 * 图标内联兜底检查（v1.2.24）
 *
 * index.html 里所有 <img src="icons/x.svg"> 都必须能在 window.BT_ICO 里找到同名内联副本，
 * 否则在「只加载 HTML、没有 icons/ 目录」的环境（桌面预览面板、单文件分发、
 * 老 APK 只热更 index.html）里会碎图。
 *
 * 改完图标记得：python3 tools/inline_icons.py
 * 跑法：BASE_URL=http://127.0.0.1:8099/index.html node tests/icon_inline.js
 */
const puppeteer = require('puppeteer-core');
const { CHROME } = require('./env');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8099/index.html';
let fail = 0;
function ok(name, cond, extra) {
  if (cond) console.log('  ✓ ' + name);
  else { fail++; console.log('  ✗ ' + name + (extra ? '  → ' + extra : '')); }
}

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const p = await b.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(BASE, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));

  const r = await p.evaluate(() => {
    var map = window.BT_ICO || {};
    var refs = {}, miss = [];
    Array.prototype.forEach.call(document.images, function (im) {
      var s = im.getAttribute('src') || '';
      var m = /^icons\/([a-z0-9-]+)\.svg$/.exec(s);
      if (!m) return;
      refs[m[1]] = 1;
      if (!map[m[1]]) miss.push(m[1]);
    });
    return {
      ids: Object.keys(map).length,
      refs: Object.keys(refs).length,
      miss: miss,
      broken: Array.prototype.filter.call(document.images, function (i) { return !i.complete || i.naturalWidth === 0; }).length,
      inlineUsed: Array.prototype.filter.call(document.images, function (i) { return (i.getAttribute('src') || '').indexOf('data:image/svg+xml') === 0; }).length
    };
  });

  ok('内联图标表已注入（BT_ICO 非空）', r.ids > 0, r.ids + ' 条');
  ok('每个外链 SVG 都有内联副本', r.miss.length === 0, '缺 ' + r.miss.join(','));
  ok('首页无碎图', r.broken === 0, r.broken + ' 张坏图');
  ok('图标文件存在时不走内联（应为 0）', r.inlineUsed === 0, '当前 ' + r.inlineUsed + ' 张用了 data URI');
  console.log('  引用 ' + r.refs + ' 个图标 / 内联表 ' + r.ids + ' 条');

  await b.close();
  console.log(fail ? '\n✗ 图标检查失败 ' + fail + ' 项' : '\n✓ 图标检查通过');
  if (fail) process.exitCode = 1;
})();
