// 翻牌记忆九宫格列宽回归：专治 Safari 上"轨道撑破容器、整张卡片往右溢出"。
//
// 为什么 Chrome 测不出来：.ng-memo 若写 repeat(N,1fr)，1fr 的自动最小值 = 内容 min-content。
// Safari 会从 <svg viewBox="0 0 100 100"> 推出 100×100 固有尺寸，再加 .mc 的 padding:8%
// （按 100 解析 = 8+8）→ 每格最小 116px，三列 364px 撑破 318px 的容器，右列被裁。
// Chrome 对百分比宽度的 SVG 取到的 min-content 是 0，所以永远是好的。
//
// 这里用「给每格塞一个 100px 的固定尺寸伪元素」把 min-content 抬到 116px，
// 在任何内核上重现 Safari 的取整，然后断言：轨道总宽 ≤ 容器宽、左右内边距对称。
const puppeteer = require('puppeteer-core');
const { CHROME, BASE } = require('./env');

const VPS = [[430, 932], [375, 812], [360, 640], [500, 1053], [844, 390]];
const DIFFS = ['easy', 'medium', 'hard'];
// 模拟 Safari 的固有尺寸：100px 内容 + .mc 自身 padding:8%
const SAFARI_FLOOR = '.ng-memo .mc::after{content:"";display:block;width:100px;height:100px;flex:0 0 auto}';

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
  let fail = 0, total = 0;

  async function run(w, h, d, withFloor) {
    const p = await b.newPage();
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await p.goto(BASE, { waitUntil: 'networkidle2', timeout: 40000 });
    await p.evaluate((d) => { ngDetail('memo'); ngStart('memo', d, 12345, 'practice'); }, d);
    await new Promise(r => setTimeout(r, 300));
    const m = await p.evaluate((floor, on) => {
      if (on) { const s = document.createElement('style'); s.id = 'safariFloor'; s.textContent = floor; document.head.appendChild(s); }
      const g = document.querySelector('.ng-memo'), card = document.querySelector('#ngStage .ng-card');
      if (!g || !card) return { noGrid: true };
      const gr = g.getBoundingClientRect(), cr = card.getBoundingClientRect();
      const tracks = getComputedStyle(g).gridTemplateColumns.split(' ').map(parseFloat);
      const gap = parseFloat(getComputedStyle(g).columnGap) || 0;
      const sum = tracks.reduce((a, v) => a + v, 0) + gap * (tracks.length - 1);
      return {
        cols: tracks.length,
        trackSum: +sum.toFixed(1),
        gridW: +gr.width.toFixed(1),
        over: +(sum - gr.width).toFixed(1),
        padL: +(gr.left - cr.left).toFixed(1),
        padR: +(cr.right - gr.right).toFixed(1),
        docOverflow: document.documentElement.scrollWidth - innerWidth
      };
    }, SAFARI_FLOOR, withFloor);
    await p.close();
    return m;
  }

  for (const [w, h] of VPS) {
    for (const d of DIFFS) {
      for (const floor of [false, true]) {
        const m = await run(w, h, d, floor);
        total++;
        const ok = !m.noGrid && m.over <= 1 && Math.abs(m.padL - m.padR) <= 1.5 && m.docOverflow <= 0;
        if (!ok) fail++;
        const tag = floor ? 'Safari模拟' : '基线    ';
        console.log(`${ok ? '✓' : '✗'} ${String(w).padStart(3)}x${String(h).padEnd(4)} ${d.padEnd(6)} ${tag}  ${m.cols}列 轨道${m.trackSum}/容器${m.gridW} 溢出${m.over} 内边距${m.padL}/${m.padR} 文档溢出${m.docOverflow}`);
      }
    }
  }
  await b.close();
  console.log(fail ? `\n失败 ${fail}/${total} 项` : `\n全部通过 ${total}/${total}`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAILED:', e.message); process.exit(1); });
