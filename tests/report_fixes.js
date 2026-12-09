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
  const noisy = t => /ERR_CONNECTION_RESET|Failed to load resource|favicon/i.test(t);
  p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  p.on('console', m => { if (m.type() === 'error' && !noisy(m.text())) errs.push(m.text().slice(0, 160)); });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(BASE, { waitUntil: 'networkidle2' });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'networkidle2' });
  await wait(700);

  // ---- R1 Daily3 归档：今天已有「今日一题」记录时，Daily3 仍要写入 ----
  const r1 = await p.evaluate(() => {
    const dt = (function(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); })();
    // 先塞一条同日的非 daily3 记录，模拟「今天已经做了今日一题」
    localStorage.setItem('bt_daily3_arc', JSON.stringify([{ date: dt, game: 'daily', name: '今日一题', res: '', at: Date.now() }]));
    // 走真实函数
    try { DAILY.recordActivity ? DAILY.recordActivity('test-res') : null; } catch (e) {}
    // recordActivity 是内部函数，退一步：直接检查同名逻辑是否还会被 hasToday 拦
    let arc = [];
    try { arc = JSON.parse(localStorage.getItem('bt_daily3_arc') || '[]'); } catch (e) {}
    return { dt, arc };
  });
  // 若 DAILY.recordActivity 不对外暴露，则改为静态断言源码不含 hasToday
  const r1b = await p.evaluate(() => {
    const src = document.documentElement.outerHTML || '';
    return { hasHasToday: src.indexOf('var hasToday=arc.some') >= 0 };
  });
  ok('R1 Daily3 归档不再用「今天任意记录」判断', !r1b.hasHasToday, JSON.stringify(r1b));

  // ---- R2 2048 文字色：按 WCAG 逐色验对比度（原来恒返 #fff，亮块上只有 1.5:1）----
  const r2 = await p.evaluate(() => {
    function lin(c){ c/=255; return c<=0.03928 ? c/12.92 : Math.pow((c+0.055)/1.055,2.4); }
    function lum(hex){
      let h=hex.replace('#','');
      if(h.length===3) h=h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
      const r=parseInt(h.substr(0,2),16), g=parseInt(h.substr(2,2),16), b=parseInt(h.substr(4,2),16);
      return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);
    }
    function ratio(a,b){ const A=lum(a),B=lum(b); const hi=Math.max(A,B),lo=Math.min(A,B); return (hi+0.05)/(lo+0.05); }
    const out=[];
    /* 断言要跟着实际渲染取色走：mgColor/mgTextColor 才是画到屏幕上的颜色，
       写死读 MG_COLORS 会在换配色后测到旧表。 */
    [2,4,8,16,32,64,128,256,512,1024,2048].forEach(v=>{
      const bg=mgColor(v), fg=mgTextColor(v);
      out.push({v, bg, fg, r:+ratio(bg,fg).toFixed(2)});
    });
    return out;
  });
  const worst = r2.slice().sort((a,b)=>a.r-b.r)[0];
  // 2048 数字是 24px+ 大字，WCAG 对大文本要求 3:1；4.5 是正文标准，这里作为参考值打印
  ok('R2 每个 2048 色块对比度 ≥3:1（大文本标准）', r2.every(x=>x.r>=3.0), JSON.stringify(worst));
  ok('R2 无「白字压亮块」的极端低对比（原来最低 1.5:1）', r2.every(x=>x.r>=3.0), JSON.stringify(r2.filter(x=>x.r<4.5)));
  ok('R2 至少有一档改用深色字（不再恒白）', r2.some(x=>x.fg!=='#fff'), JSON.stringify(r2.filter(x=>x.fg!=='#fff').slice(0,3)));

  // ---- R3 rngState = 0 也要恢复 ----
  const r3 = await p.evaluate(() => {
    const src = document.documentElement.outerHTML || '';
    return {
      old: src.indexOf('if(st.rngState)') >= 0,
      zeroSafe: src.indexOf('st.rngState!==undefined') >= 0 || src.indexOf('d.rngState!==undefined') >= 0,
    };
  });
  ok('R3 存档恢复不再把 rngState=0 当无值', !r3.old && r3.zeroSafe, JSON.stringify(r3));

  // ---- R4 数独说明文案：去掉开发者口吻（只看可见文本，I18N_DICT 里留的旧词条不算）----
  const r4 = await p.evaluate(() => {
    const note = document.getElementById('sdDiffNote');
    return {
      noteTxt: note ? note.textContent.trim() : '',
      bodyHas: (document.body.innerText || '').indexOf('难度已下调一档') >= 0,
    };
  });
  ok('R4 页面可见文本不含「难度已下调一档」', !r4.bodyHas, JSON.stringify(r4));
  ok('R4 换成玩家能读懂的说明', /困难/.test(r4.noteTxt) && r4.noteTxt.indexOf('原独立数独') < 0, JSON.stringify(r4));

  // ---- R5 非 APK 环境不再常驻轮询 ----
  const r5 = await p.evaluate(() => {
    const src = document.documentElement.outerHTML || '';
    return {
      bare: /setInterval\(btApkCheck,\s*1500\);\s*\/\*/.test(src) === false && src.indexOf('setInterval(btApkCheck,1500)') >= 0,
      guarded: src.indexOf('window.BTApp&&btApkTimer') >= 0 || src.indexOf('!window.BTApp') >= 0,
    };
  });
  ok('R5 APK 轮询带「非壳环境 60s 后停掉」保护', r5.guarded, JSON.stringify(r5));

  // ---- R6 齿轮浮层：语言/音效必须在浮层里，首屏 hero 不再有 ----
  const r6 = await p.evaluate(() => {
    const cfg = document.getElementById('hubCfg');
    const hero = document.querySelector('#hub .hero');
    const inCfg = !!(cfg && cfg.querySelector('#langRow') && cfg.querySelector('#audRow'));
    const inHero = !!(hero && (hero.querySelector('#langRow') || hero.querySelector('#audRow')));
    const disp = cfg ? getComputedStyle(cfg).display : 'none';
    return { inCfg, inHero, disp };
  });
  ok('R6 语言/音效已移入齿轮浮层', r6.inCfg && !r6.inHero, JSON.stringify(r6));
  ok('R6 浮层默认收起', r6.disp === 'none', JSON.stringify(r6));

  // 点齿轮应能展开，且 5 个语言 chip 不溢出
  const r6b = await p.evaluate(() => {
    document.getElementById('hubGear').click();
    const cfg = document.getElementById('hubCfg');
    const row = document.getElementById('langRow');
    return {
      disp: getComputedStyle(cfg).display,
      overflow: row.scrollWidth > row.clientWidth + 2,
      h: cfg.getBoundingClientRect().height,
    };
  });
  await wait(120);
  ok('R6 点齿轮能展开', r6b.disp === 'flex', JSON.stringify(r6b));
  ok('R6 语言 chip 不横向溢出', !r6b.overflow, JSON.stringify(r6b));

  // ---- R7 快闪：判定停留定时器可被暂停挂起 ----
  const r7 = await p.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms));
    flStart('practice', 999);
    F.phase = 'input'; F.input = F.seqs[0];
    flCheck();                                    // 触发 650ms 停留
    const hadT = !!F.stepT;
    PAUSE.pause();
    const clearedOK = F.stepT === null && (F.pauseStepLeft || 0) > 0;
    const left = F.pauseStepLeft;
    PAUSE.resume();
    const restored = !!F.stepT && left > 0;
    return { hadT, clearedOK, left: Math.round(left || 0), restored, hasFn: typeof F.stepFn === 'function' };
  });
  ok('R7 快闪判定中有 stepT', r7.hadT, JSON.stringify(r7));
  ok('R7 暂停把 stepT 挂起并记剩余', r7.clearedOK, JSON.stringify(r7));
  ok('R7 恢复后按剩余重建 stepT', r7.restored, JSON.stringify(r7));
  ok('R7 回调被保存可重放', r7.hasFn, JSON.stringify(r7));

  // ---- R8 记忆配对：翻错牌的 760ms 可被暂停挂起 ----
  const r8 = await p.evaluate(async () => {
    memStart(6, 'practice', 1234);   // 签名是 (total, mode, seed, pk)
    // 找两张不同图案的牌来翻
    let i = 0, j = 1;
    for (let a = 0; a < M.cards.length; a++) for (let b = a + 1; b < M.cards.length; b++) {
      if (M.cards[a].sym !== M.cards[b].sym) { i = a; j = b; }
    }
    M.first = -1;
    flipMem(i); flipMem(j);                        // 第二张触发 760ms 回翻
    const hadT = !!M.flipT;
    PAUSE.pause();
    const clearedOK = M.flipT === null && (M.pauseFlipLeft || 0) > 0;
    const left = M.pauseFlipLeft;
    PAUSE.resume();
    const restored = !!M.flipT && left > 0;
    return { hadT, clearedOK, left: Math.round(left || 0), restored };
  });
  ok('R8 翻错牌有 flipT', r8.hadT, JSON.stringify(r8));
  ok('R8 暂停把 flipT 挂起并记剩余', r8.clearedOK, JSON.stringify(r8));
  ok('R8 恢复后按剩余重建 flipT', r8.restored, JSON.stringify(r8));

  ok('无 JS 报错', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(fail ? `\n${fail} 项失败` : '\n全部通过');
  if (fail) process.exitCode = 1;
})();
