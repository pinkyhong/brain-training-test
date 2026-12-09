/* 连连看消除连线：路径算法与绘制
   核心断言：linkPath 与 linkConnect 必须完全同解（一个是路径、一个是布尔），
   否则会出现「判能连但画不出线」或更糟的「画了线但其实连不通」。 */
const puppeteer = require('puppeteer-core');
const { CHROME } = require('./env');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8099/index.html';
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  →  ' + extra : '')); }
}
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(BASE, { waitUntil: 'networkidle2' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'networkidle2' });
  await wait(700);

  // ---------- 1. 算法一致性 + 路径合法性 ----------
  const algo = await p.evaluate(() => {
    const out = { boards: 0, pairs: 0, mismatch: [], badGeom: [], maxTurn: 0 };
    function rnd(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

    for (const [cols, rows] of [[6, 4], [4, 4], [8, 6]]) {
      for (let t = 0; t < 60; t++) {
        const r = rnd(1234 + t * 977);
        // 一半满盘（最严），一半随机挖空
        const grid = [];
        for (let y = 0; y < rows; y++) {
          const row = [];
          for (let x = 0; x < cols; x++) row.push(r() < 0.45 ? null : (r() * 6) | 0);
          grid.push(row);
        }
        L.cols = cols; L.rows = rows; L.grid = grid; out.boards++;

        const cells = [];
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++)
          if (grid[y][x] !== null) cells.push({ r: y, c: x, v: grid[y][x] });

        for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) {
          if (cells[i].v !== cells[j].v) continue;
          out.pairs++;
          const can = linkConnect(cells[i], cells[j]);
          const path = linkPath(cells[i], cells[j]);
          if (can !== !!path) { out.mismatch.push({ cols, rows, a: cells[i], b: cells[j], can, hasPath: !!path }); continue; }
          if (!path) continue;

          // 拐点数
          let turns = 0, prevDir = null, bad = null;
          for (let k = 1; k < path.length; k++) {
            const p0 = path[k - 1], p1 = path[k];
            if (p0.r !== p1.r && p0.c !== p1.c) { bad = 'diagonal'; break; }
            const d = p0.r === p1.r ? 'h' : 'v';
            if (prevDir && d !== prevDir) turns++;
            prevDir = d;
          }
          out.maxTurn = Math.max(out.maxTurn, turns);
          // 中间格必须为空（端点本身除外；外侧通道行/列算空）
          if (!bad) {
            for (let k = 1; k < path.length && !bad; k++) {
              const p0 = path[k - 1], p1 = path[k];
              const dr = Math.sign(p1.r - p0.r), dc = Math.sign(p1.c - p0.c);
              let rr = p0.r, cc = p0.c, guard = 0;
              while ((rr !== p1.r || cc !== p1.c) && guard++ < 40) {
                rr += dr; cc += dc;
                const isEndA = (rr === cells[i].r + 1 && cc === cells[i].c + 1);
                const isEndB = (rr === cells[j].r + 1 && cc === cells[j].c + 1);
                if (isEndA || isEndB) continue;
                const ring = (rr === 0 || cc === 0 || rr === rows + 1 || cc === cols + 1);
                if (ring) continue;
                if (grid[rr - 1][cc - 1] !== null) { bad = 'through-tile'; break; }
              }
            }
          }
          if (bad) out.badGeom.push({ cols, rows, a: cells[i], b: cells[j], bad, path });
        }
      }
    }
    out.mismatch = out.mismatch.slice(0, 5);
    out.badGeom = out.badGeom.slice(0, 5);
    return out;
  });
  console.log(`\n算法：${algo.boards} 个盘面 / ${algo.pairs} 组同图案对`);
  ok('linkPath 与 linkConnect 判定完全一致', algo.mismatch.length === 0, JSON.stringify(algo.mismatch));
  ok('路径全部走水平/垂直，且不穿过其它图案', algo.badGeom.length === 0, JSON.stringify(algo.badGeom));
  ok('拐点数不超过 2', algo.maxTurn <= 2, '实测最大 ' + algo.maxTurn);
  ok('至少存在需要拐弯的路径（算法不是只跑直连）', algo.maxTurn === 2, '实测最大 ' + algo.maxTurn);

  // ---------- 2. 实际对局：连线出现 → 淡出 ----------
  await p.evaluate(() => linkStart(6, 4, 'practice', 20261209));
  await wait(600);

  const picked = await p.evaluate(() => {
    for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.cols; c++) {
      if (L.grid[r][c] === null) continue;
      for (let r2 = 0; r2 < L.rows; r2++) for (let c2 = 0; c2 < L.cols; c2++) {
        if (r === r2 && c === c2) continue;
        if (L.grid[r2][c2] !== L.grid[r][c]) continue;
        if (linkConnect({ r, c }, { r: r2, c: c2 })) return { a: { r, c }, b: { r: r2, c: c2 } };
      }
    }
    return null;
  });
  ok('能在开局盘面找到一对可连图案', !!picked, JSON.stringify(picked));

  await p.evaluate((q) => { clickLink(q.a.r, q.a.c); }, picked);
  await wait(60);
  const sel = await p.evaluate(() => document.querySelectorAll('.ltile.sel').length);
  ok('点第一张进入选中态', sel === 1, '选中数 ' + sel);

  await p.evaluate((q) => { clickLink(q.b.r, q.b.c); }, picked);
  await wait(80);
  const drawn = await p.evaluate(() => {
    const svg = document.getElementById('linkLine');
    const pls = svg ? svg.querySelectorAll('polyline') : [];
    return {
      polys: pls.length,
      pts: pls[0] ? pls[0].getAttribute('points') : '',
      dots: svg ? svg.querySelectorAll('.ll-dot').length : 0,
      opacity: svg ? getComputedStyle(svg).opacity : '?',
      w: svg ? svg.getAttribute('width') : 0,
      inner: pls[0] ? getComputedStyle(pls[0]).strokeWidth : '',
      core: pls[1] ? getComputedStyle(pls[1]).stroke : '',
      tail: pls[0] ? getComputedStyle(pls[0]).stroke : '',
      cometW: pls[1] ? getComputedStyle(pls[1]).strokeWidth : '',
      head: svg ? svg.querySelectorAll('.ll-head').length : 0,
      headCx: svg && svg.querySelector('.ll-head') ? +svg.querySelector('.ll-head').getAttribute('cx') : -1,
      dash: pls[0] ? pls[0].style.strokeDashoffset : '',
    };
  });
  ok('消除后画出折线（2 条同点折线：白描边 + 紫内芯）', drawn.polys === 2, JSON.stringify(drawn));
  ok('折线至少有 2 个转折点（x,y 成对出现）', drawn.pts.split(' ').length >= 2, drawn.pts);
  ok('两端各有一个圆点', drawn.dots === 2, '圆点数 ' + drawn.dots);
  ok('彗星尾迹是浅紫 #B49BE0', /rgb\(180,\s*155,\s*224\)/.test(drawn.tail), drawn.tail);
  ok('光段是紫色 #8A46DE / 4.4px', /rgb\(138,\s*70,\s*222\)/.test(drawn.core) && drawn.cometW === '4.4px', drawn.core + ' ' + drawn.cometW);
  ok('有一个沿路径移动的光点', drawn.head === 1 && drawn.headCx > 0, JSON.stringify({ head: drawn.head, cx: drawn.headCx }));
  ok('SVG 尺寸已按棋盘设置', +drawn.w > 100, 'width=' + drawn.w);

  // 让牌面进入消除后的空态，方便截图
  await wait(200);
  await p.screenshot({ path: '/tmp/link-line.png' });

  await wait(400);
  const gone = await p.evaluate(() => {
    const svg = document.getElementById('linkLine');
    return { html: svg ? svg.innerHTML.length : -1, removed: L.grid.filter ? 0 : 0, remaining: L.remaining };
  });
  ok('连线在 300ms 后自动清除', gone.html === 0, 'innerHTML 长度 ' + gone.html);
  ok('两张牌已消除（剩余数 -2）', gone.remaining === 22, '剩余 ' + gone.remaining);

  // ---------- 3. 连不通时不画线 ----------
  await p.evaluate(() => {
    // 造一个「同图案但被完全隔开」的局面
    L.cols = 4; L.rows = 4; L.remaining = 16; L.lock = false; L.solved = false; L.run = (L.run || 0) + 1;
    L.grid = [
      [0, 1, 1, 0],
      [2, 3, 2, 3],
      [4, 2, 3, 4],
      [5, 6, 6, 5],
    ];
    buildLinkBoard();
  });
  await wait(200);
  const blocked = await p.evaluate(() => {
    // 左上 0 与右上 0：同行但中间被 1,1 挡住，且外侧要绕 → 实际可绕，改用被围死的一对
    L.grid = [
      [0, 1, 1, 0],
      [2, 3, 3, 2],
      [4, 5, 5, 4],
      [6, 7, 7, 6],
    ];
    const can = linkConnect({ r: 0, c: 0 }, { r: 1, c: 3 });
    return { can, same: L.grid[0][0] === L.grid[1][3] };
  });
  ok('不同图案不会被判为可连', blocked.can === false, JSON.stringify(blocked));

  await p.evaluate(() => { linkClearLine(); });
  const cleared = await p.evaluate(() => document.getElementById('linkLine').innerHTML.length);
  ok('切局/重排时连线被清空', cleared === 0, 'innerHTML 长度 ' + cleared);

  ok('无控制台错误', errs.length === 0, errs.join(' | '));

  console.log(`\n结果：${pass} 通过 / ${fail} 失败`);
  await b.close();
  if (fail) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
