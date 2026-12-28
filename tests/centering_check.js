// 居中/溢出专项检测：NG 7 游戏四档视口（竖屏大/小 + 横屏矮/高）+ hub/ngdetail 页
// 检查项：内容水平居中(左右边距差≤4px)、无水平滚动溢出、卡片完全在视口内、HUD 不被遮挡
const puppeteer = require('puppeteer-core');
const { CHROME, BASE } = require('./env');
const GAMES = ['reverse','memo','view','balance','poly','stack'];
const VIEWPORTS = [
  [412, 892, '竖屏412x892(标准)'],
  [360, 640, '竖屏360x640(小屏)'],
  [740, 360, '横屏740x360(矮)'],
  [800, 412, '横屏800x412(高)'],
];
let fails = 0;
(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new',
    args: ['--no-sandbox','--disable-gpu','--disable-dev-shm-usage'] });
  for (const [w, h, tag] of VIEWPORTS) {
    const p = await b.newPage();
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
    await p.goto(BASE, { waitUntil: 'networkidle2', timeout: 40000 });
    await p.evaluate(() => {
      document.documentElement.style.setProperty('--sys-top','28px');
      document.documentElement.style.setProperty('--sys-bottom','24px');
    });
    // hub 页
    let m = await p.evaluate(centerCheck);
    report(tag, 'hub', m, w);
    // ngdetail 页（取第一个游戏详情）
    await p.evaluate(() => { ngDetail('reverse'); });
    m = await p.evaluate(centerCheck);
    report(tag, 'ngdetail', m, w);
    // 7 个游戏
    for (const k of GAMES) {
      await p.evaluate((k) => { ngStart(k,'hard',12345,'practice'); }, k);
      await new Promise(r => setTimeout(r, k==='reverse'||k==='memo' ? 4200 : 500));
      m = await p.evaluate(centerCheck);
      report(tag, k, m, w);
      if (m.overflow || !m.centered || m.clipped) fails++;
    }
    await p.close();
  }
  await b.close();
  console.log(fails === 0 ? '\n=== 全部通过 ===' : '\n=== 共 ' + fails + ' 项异常 ===');
  process.exit(fails === 0 ? 0 : 1);

  function centerCheck() {
    const stage = document.getElementById('ngStage');
    const card = stage ? stage.querySelector('.ng-card, .ng-maze-wrap') : null;
    const screen = document.querySelector('.screen.active');
    const wrap = screen ? screen.querySelector('.wrap') : null;
    const res = { overflow: false, centered: true, clipped: false, detail: '' };
    // 1) 页面级水平溢出
    if (document.documentElement.scrollWidth > window.innerWidth + 1) {
      res.overflow = true;
      res.detail += ' docScrollW=' + document.documentElement.scrollWidth + '/' + window.innerWidth;
    }
    const target = card || wrap;
    if (target) {
      const r = target.getBoundingClientRect();
      const dl = r.left, dr = window.innerWidth - r.right;
      // 内容主体左右边距差 >4px 视为不居中（内容窄于视口时才判）
      if (r.width < window.innerWidth - 8 && Math.abs(dl - dr) > 4) {
        res.centered = false;
        res.detail += ' left=' + Math.round(dl) + ' right=' + Math.round(dr);
      }
      // 主体被视口裁切
      if (r.width > 0 && (r.left < -1 || r.right > window.innerWidth + 1)) {
        res.clipped = true;
        res.detail += ' clip L' + Math.round(r.left) + ' R' + Math.round(r.right);
      }
    }
    const hud = document.getElementById('ngHud');
    if (hud && stage && stage.offsetHeight > 0) {
      const hr = hud.getBoundingClientRect();
      if (hr.bottom > window.innerHeight + 1) { res.clipped = true; res.detail += ' hudOut=' + Math.round(hr.bottom - window.innerHeight); }
    }
    if (!res.detail) res.detail = 'ok';
    return res;
  }
  function report(tag, name, m, w) {
    const bad = m.overflow || !m.centered || m.clipped;
    if (bad) fails++;
    console.log((bad ? '✗ ' : '✓ ') + tag + ' ' + name + ' ' + (bad ? JSON.stringify(m) : 'ok'));
  }
})().catch(e => { console.log('FAILED:', e.message); process.exit(1); });
