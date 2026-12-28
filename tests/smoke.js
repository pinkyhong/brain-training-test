const puppeteer = require('puppeteer-core');
const { CHROME, BASE } = require('./env');   // Chrome 路径与地址由 env.js 统一探测

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 160)); });
  page.on('requestfailed', r => { const u = r.url(); if (!/abacus|supabase|favicon/.test(u)) errs.push('REQFAIL: ' + u.slice(0, 90)); });

  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.goto(BASE, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));

  // 全流程冒烟：每个游戏开局 → 交互几次 → 返回首页
  const smoke = await page.evaluate(async () => {
    const log = [];
    const wait = ms => new Promise(r => setTimeout(r, ms));
    function step(name, fn) { try { fn(); log.push('ok ' + name); } catch (e) { log.push('FAIL ' + name + ' :: ' + e.message); } }

    step('滑块归位', () => { __BT.startPlay(3, 'practice', 123); __BT.slideByDir('left'); __BT.slideByDir('up'); });
    await wait(150);
    step('记忆配对', () => { __BT.memStart(12, 'practice', 123); });
    await wait(150);
    step('记忆翻牌', () => { const c = document.querySelectorAll('#memBoard .mcard')[0]; c && c.click(); });
    step('连连看', () => { __BT.linkStart(6, 4, 'practice', 123); });
    await wait(150);
    step('舒尔特', () => { __BT.schStart(5, 'practice', 123); });
    await wait(150);
    step('快闪', () => { __BT.flStart('practice', 1); });
    await wait(150);
    step('数字合成', () => { __BT.mgStart('easy', 'practice', 123); __BT.mgMove('left'); });
    step('数独', () => { __BT.sdStart(9, 'easy', 'practice', 123); });
    await wait(200);
    step('数独输入', () => { const n=__BT.SD.n; let t=null; for(let i=0;i<n*n;i++){const r=(i/n)|0,c=i%n; if(__BT.SD.grid[r][c]===0&&!__BT.SD.fixed[r][c]){t=[r,c];break;}} if(!t) throw new Error('没有空格可填'); __BT.selectSdCell(t[0],t[1]); __BT.sdInput(__BT.SD.sol[t[0]][t[1]]); });
    step('速算', () => { __BT.ngStart('math', 'easy', 123); });
    await wait(200);
    step('速算答题', () => { const b = document.querySelector('#ngStage .ng-opt'); b && b.click(); });
    step('迷宫7', () => { __BT.ngStart('maze', 7, 123); });
    await wait(200);
    step('迷宫移动', () => { __BT.ngMazeMove('e'); __BT.ngMazeMove('s'); });
    step('找规律', () => { __BT.ngStart('pattern', 'easy', 123); });
    await wait(200);
    step('色词', () => { __BT.ngStart('stroop', 'easy', 123); });
    await wait(200);
    step('三角拼图', () => { __BT.ngStart('poly', 'easy', 123); });
    await wait(200);
    step('三角拼图放置', () => { __BT.polySelect(0); const m=NG.poly; const idx=m.cellIndex[m.pieces[0].sol[0].join(',')]; if(!__BT.polyPlaceAt(0, idx, null)) throw new Error('放不下'); });
    step('叠叠消', () => { __BT.ngStart('stack', 'easy', 123); });
    await wait(200);
    step('叠叠消取块', () => { const m=NG.stack; let id=-1; for(let i=0;i<m.tiles.length;i++){ if(__BT.stackFree(m,i)){ id=i; break; } } if(id<0) throw new Error('没有可点方块'); __BT.stackPick(id); if(m.tray.length!==1) throw new Error('卡槽没进块'); });
    step('铁人三项', () => { __BT.show('tri'); document.querySelector('[data-mode]') && null; });
    step('在线页', () => { __BT.show('online'); });
    step('回首页', () => { __BT.show('hub'); });
    await wait(400);

    // 存档：离开快闪后应出现「继续上一局」
    const resume = {
      box: !!document.querySelector('#resumeBox'),
      text: (document.querySelector('#resumeBox') || {}).textContent || '',
      keys: Object.keys(localStorage).filter(k => /^bt_|save|progress/i.test(k)),
    };
    return { log, resume };
  });
  console.log('--- 冒烟 ---');
  smoke.log.forEach(l => console.log('  ' + l));
  console.log('--- 存档 ---');
  console.log('  resumeBox:', smoke.resume.box, JSON.stringify(smoke.resume.text.trim().slice(0, 80)));
  console.log('  keys:', smoke.resume.keys.join(', '));

  // 重启页面验证恢复
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 800));
  const resume2 = await page.evaluate(() => ({
    box: !!document.querySelector('#resumeBox'),
    text: (document.querySelector('#resumeBox') || {}).textContent || '',
  }));
  console.log('  reload 后 continue 卡片:', resume2.box, JSON.stringify(resume2.text.trim().slice(0, 80)));

  console.log('--- 控制台错误 ---');
  console.log(errs.length ? errs.slice(0, 15).join('\n') : '  无');

  // 横屏截图：数独 / 速算 / 快闪
  await page.setViewport({ width: 844, height: 390, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 500));
  await page.evaluate(() => __BT.sdStart(9, 'easy', 'practice', 123));
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: '/tmp/shot-land-sd.png' });
  await page.evaluate(() => __BT.ngStart('math', 'easy', 123));
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: '/tmp/shot-land-math.png' });
  await page.evaluate(() => __BT.flStart('practice', 1));
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: '/tmp/shot-land-fl.png' });
  // 平板竖屏
  await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 500));
  await page.evaluate(() => __BT.ngStart('maze', 11, 123));
  await new Promise(r => setTimeout(r, 400));
  await page.screenshot({ path: '/tmp/shot-ipad-maze.png' });
  await page.evaluate(() => __BT.show('hub'));
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: '/tmp/shot-ipad-hub.png' });

  await browser.close();
})();
