// 手机 + 平板竖屏适配性全扫描：多视口 × 18 款玩法 + hub/关于/成就。
// 检查：文档横向溢出、主体居中、主体/关键元素被视口裁切、HUD 越界、文字溢出、元素重叠。
const puppeteer = require('puppeteer-core');
const { CHROME, BASE } = require('./env');

// 手机竖屏 + 平板竖屏（含 iPad mini / iPad / iPad Pro 11 / 安卓平板常见值）
const VIEWPORTS = [
  [320, 568, '手机-小 SE'],
  [360, 640, '手机-安卓小'],
  [375, 812, '手机-iPhone X'],
  [390, 844, '手机-iPhone 14'],
  [412, 892, '手机-大'],
  [430, 932, '手机-Pro Max'],
  [600, 960, '平板-小(折叠)'],
  [768, 1024, '平板-iPad'],
  [810, 1080, '平板-安卓'],
  [820, 1180, '平板-iPad Air'],
  [834, 1194, '平板-iPad Pro11'],
  [1024, 1366, '平板-iPad Pro12'],
];

// NG 11 款：key -> 难度（用最简单，保证渲染完整且不超时）
const NG = [
  ['math', 'easy'], ['maze', 7], ['pattern', 'easy'], ['stroop', 'easy'],
  ['cube', 'easy'], ['reverse', 'easy'], ['memo', 'easy'], ['view', 'easy'], ['balance', 'easy'],
  ['poly', 'easy'], ['stack', 'easy'],
];

// 老游戏 7 款：直接调用其 start 函数
const OLD = [
  ['slide', () => startPlay(4, 'practice', 12345)],
  ['memory', () => memStart(12, 'practice', 12345)],
  ['link', () => linkStart(4, 4, 'practice', 12345)],
  ['schulte', () => schStart(4, 'practice', 12345)],
  ['flash', () => flStart('practice', 12345)],
  ['maze-gen', () => mgStart('easy', 'practice', 12345)],
  ['sudoku', () => sdStart(4, 'easy', 'practice', 12345)],
];

let fails = 0, total = 0;
const samples = [];

const probe = () => {
  const res = { docOverflow: 0, centered: true, clipped: [], textOverflow: [], hudOut: 0, dL: 0, dR: 0 };
  const vw = innerWidth, vh = innerHeight;
  res.docOverflow = document.documentElement.scrollWidth - vw;

  // 主体超出视口时，若存在可滚动祖先兜底（hub 的长列表 / 浮层），属正常滚动，不算裁切。
  function scrollableAncestor(el) {
    let p = el && el.parentElement, n = 0;
    while (p && n++ < 12) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2) return true;
      p = p.parentElement;
    }
    return false;
  }

  const screen = document.querySelector('.screen.active');
  const stage = document.getElementById('ngStage');
  // 主体：优先 ng-card / 各 play 的 board/wrap，再退回 screen 的 .wrap
  let main = null;
  if (stage && stage.offsetHeight > 0) main = stage.querySelector('.ng-card, .ng-maze-wrap');
  if (!main && screen) main = screen.querySelector('.board, .sd-board, #ngBoard, .ng-memo, .wrap');
  if (main) {
    const r = main.getBoundingClientRect();
    res.dL = Math.round(r.left); res.dR = Math.round(vw - r.right);
    if (r.width < vw - 8 && Math.abs(res.dL - res.dR) > 6) res.centered = false;
    if (r.left < -2 || r.right > vw + 2) res.clipped.push('main(L' + res.dL + '/R' + res.dR + ')');
    if (r.bottom > vh + 2 && !scrollableAncestor(main)) res.clipped.push('mainBottom(' + Math.round(r.bottom - vh) + ')');
  }
  // HUD / topbar 越界
  ['ngHud', 'hud'].forEach(id => {
    const e = document.getElementById(id);
    if (e && e.offsetHeight > 0) {
      const r = e.getBoundingClientRect();
      if (r.bottom > vh + 2 || r.top < -2) res.hudOut = Math.max(res.hudOut, Math.round(Math.max(r.bottom - vh, -r.top)));
    }
  });
  // 文本溢出：可见元素里 scrollWidth 明显大于 clientWidth 的（排除已知可横向滚动容器）
  const all = document.querySelectorAll('.screen.active button, .screen.active .p-ico, .screen.active .sz, .screen.active .ng-prompt, .screen.active h1, .screen.active h2, .screen.active .card-title, .screen.active .txt');
  for (const e of all) {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.overflowX === 'auto' || cs.overflowX === 'scroll') continue;
    if (e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 0) {
      res.textOverflow.push((e.className || e.tagName) + ':' + e.scrollWidth + '/' + e.clientWidth);
    }
  }
  res.textOverflow = res.textOverflow.slice(0, 4);
  return res;
};

const check = (tag, name, m) => {
  total++;
  const bad = m.docOverflow > 1 || !m.centered || m.clipped.length || m.hudOut > 2 || m.textOverflow.length;
  if (bad) {
    fails++;
    samples.push({ vp: tag, game: name, ...m });
    console.log('✗ ' + tag + ' ' + name + ' ' + JSON.stringify(m));
  }
  return bad;
};

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
  for (const [w, h, tag] of VIEWPORTS) {
    const p = await b.newPage();
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE, { waitUntil: 'load', timeout: 40000 });
    await new Promise(r => setTimeout(r, 400));
    await p.evaluate(() => {
      document.documentElement.style.setProperty('--sys-top', '28px');
      document.documentElement.style.setProperty('--sys-bottom', '24px');
    });
    check(tag, 'hub', await p.evaluate(probe));

    // 关于 / 成就浮层
    await p.evaluate(() => { if (window.ABOUT) ABOUT.open(); });
    await new Promise(r => setTimeout(r, 200));
    check(tag, '关于浮层', await p.evaluate(probe));
    await p.evaluate(() => { if (window.ABOUT) ABOUT.close(); if (window.ACH) ACH.open(); });
    await new Promise(r => setTimeout(r, 200));
    check(tag, '成就浮层', await p.evaluate(probe));
    await p.evaluate(() => { if (window.ACH) ACH.close(); });

    // NG 9 款
    for (const [k, diff] of NG) {
      await p.evaluate(([k, d]) => { ngStart(k, d, 12345, 'practice'); }, [k, diff]);
      await new Promise(r => setTimeout(r, k === 'memo' ? 900 : 250));
      check(tag, 'ng:' + k, await p.evaluate(probe));
    }
    // 老游戏 7 款（用字符串注入，避免闭包序列化）
    const OLD_SRC = OLD.map(([k, fn]) => [k, fn.toString()]);
    for (const [k, fnSrc] of OLD_SRC) {
      try {
        await p.evaluate((src) => { (0, eval)('(' + src + ')')(); }, fnSrc);
        await new Promise(r => setTimeout(r, 220));
        check(tag, 'old:' + k, await p.evaluate(probe));
      } catch (e) {
        check(tag, 'old:' + k + '(启动失败)', { docOverflow: 0, centered: false, clipped: [e.message.slice(0, 60)], textOverflow: [], hudOut: 0 });
      }
    }
    if (errs.length) { fails++; console.log('✗ ' + tag + ' JS报错 ' + errs.slice(0, 2).join(' | ')); }
    await p.close();
  }
  await b.close();
  console.log('\n=== 合计 ' + total + ' 组，异常 ' + fails + ' 组 ===');
  if (samples.length) {
    console.log('\n异常样本（最多 40 条）：');
    samples.slice(0, 40).forEach(s => console.log(JSON.stringify(s)));
  }
  process.exit(fails === 0 ? 0 : 1);
})().catch(e => { console.log('FAILED:', e.message); process.exit(2); });
