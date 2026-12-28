// 叠叠消（stack）专项回归：生成器 / 三档规格 / 遮挡与三消 / 失败 / 结算 / 存档 / 挑战码 / 教学 / 多视口
// 用法：node stack_check.js   （先确保本地 8099 静态服务已起）
const puppeteer = require('puppeteer-core');
const { CHROME, BASE, LAUNCH_ARGS } = require('./env');

const wait = ms => new Promise(r => setTimeout(r, ms));
let fail = 0;
function ok(name, cond, extra) {
  if (cond) console.log('  ✓ ' + name + (extra ? ' — ' + extra : ''));
  else { fail++; console.log('  ✗ ' + name + (extra ? ' — ' + extra : '')); }
}

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: LAUNCH_ARGS });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 160)); });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.goto(BASE, { waitUntil: 'networkidle2' });
  await wait(700);

  // ---------- 首页与详情 ----------
  const hub = await p.evaluate(() => {
    const card = document.querySelector('.proj-card[data-ng="stack"]');
    const ico = card && card.querySelector('.p-ico');
    return {
      cards: document.querySelectorAll('.proj-card').length,
      name: card ? card.querySelector('.p-name').textContent : '',
      icoOk: !!(ico && ico.complete && ico.naturalWidth > 0),
    };
  });
  ok('首页 18 张卡片', hub.cards === 18, String(hub.cards));
  ok('叠叠消卡片与图标', hub.name === '叠叠消' && hub.icoOk, hub.name);

  await p.evaluate(() => ngDetail('stack'));
  await wait(100);
  const detail = await p.evaluate(() => ({
    active: document.querySelector('.screen.active').id,
    title: document.getElementById('ngdTitle').textContent,
    desc: document.getElementById('ngdDesc').textContent,
    startBtn: document.getElementById('ngPracticeBtn').textContent,
  }));
  ok('详情页与开始按钮', detail.active === 'ngdetail' && detail.title === '叠叠消' && /开始/.test(detail.startBtn), detail.startBtn);

  // ---------- 三档规格 + 确定性 ----------
  const gen = await p.evaluate(() => {
    const out = {};
    const sig = m => m.tiles.map(t => [t.x, t.y, t.z, t.type].join(',')).sort().join(';');
    ['easy', 'medium', 'hard'].forEach(d => {
      const a = __BT.stackGen(d, 777), b2 = __BT.stackGen(d, 777), c = __BT.stackGen(d, 778);
      const tc = {};
      a.tiles.forEach(t => { tc[t.type] = (tc[t.type] || 0) + 1; });
      out[d] = {
        n: a.total, tiles: a.tiles.length, types: a.kinds.length,
        layers: Math.max(...a.tiles.map(t => t.z)) + 1,
        mult3: Object.values(tc).every(v => v % 3 === 0),
        det: sig(a) === sig(b2), diff: sig(a) !== sig(c),
      };
    });
    return out;
  });
  ok('简单：45 块 / 3 层 / 6 种', gen.easy.n === 45 && gen.easy.layers === 3 && gen.easy.types === 6 && gen.easy.mult3, JSON.stringify(gen.easy));
  ok('中等：60 块 / 4 层 / 8 种', gen.medium.n === 60 && gen.medium.layers === 4 && gen.medium.types === 8 && gen.medium.mult3, JSON.stringify(gen.medium));
  ok('困难：90 块 / 5 层 / 10 种', gen.hard.n === 90 && gen.hard.layers === 5 && gen.hard.types === 10 && gen.hard.mult3, JSON.stringify(gen.hard));
  ok('同种子确定性 / 不同种子不同盘', gen.easy.det && gen.medium.det && gen.hard.det && gen.easy.diff && gen.hard.diff);

  // 连续 60 个种子：可解（跟着生成顺序拿，卡槽不超过 7 格）且每种图案 3 的倍数
  const bulk = await p.evaluate(() => {
    let bad = 0;
    for (let s = 1; s <= 60; s++) {
      for (const d of ['easy', 'medium', 'hard']) {
        const m = __BT.stackGen(d, s * 97 + 5);
        if (m.total % 3) { bad++; continue; }
        const tc = {};
        m.tiles.forEach(t => { tc[t.type] = (tc[t.type] || 0) + 1; });
        if (Object.values(tc).some(v => v % 3)) { bad++; continue; }
        const tray = [];
        for (const id of m.order) {
          const t = m.tiles[id];
          for (const o of m.tiles) {
            if (o.st === 0 && o.z > t.z && Math.abs(o.x - t.x) < 2 && Math.abs(o.y - t.y) < 2) { bad++; break; }
          }
          t.st = 1; tray.push(t.type);
          const cnt = tray.filter(x => x === t.type).length;
          if (cnt === 3) { for (let k = tray.length - 1; k >= 0; k--) if (tray[k] === t.type) tray.splice(k, 1); }
          if (tray.length > 7) bad++;
          t.st = 2;
        }
        if (tray.length) bad++;
      }
    }
    return bad;
  });
  ok('60 个种子 × 3 档全部可解且合法', bulk === 0, 'bad=' + bulk);

  // ---------- 对局 UI：遮挡 / 点选 / 三消 ----------
  await p.evaluate(() => __BT.ngStart('stack', 'easy', 123, 'practice'));
  await wait(200);
  const start = await p.evaluate(() => ({
    active: document.querySelector('.screen.active').id,
    tiles: document.querySelectorAll('#ngStage [data-stktile]').length,
    cov: document.querySelectorAll('#ngStage .stk-tile.cov').length,
    slots: document.querySelectorAll('#ngStage .stk-slot').length,
    hud: document.getElementById('ngHud').textContent,
  }));
  ok('开局渲染 45 块 / 7 格卡槽', start.active === 'ngplay' && start.tiles === 45 && start.slots === 7, JSON.stringify(start));
  ok('有被压住的暗块', start.cov > 0, 'cov=' + start.cov);
  ok('HUD 显示剩余与用时', /剩余\s*45\s*\/\s*45/.test(start.hud) && /用时/.test(start.hud), start.hud);

  // 点被压住的方块：不进入卡槽
  const covClick = await p.evaluate(async () => {
    const el = document.querySelector('#ngStage .stk-tile.cov');
    const id = +el.getAttribute('data-stktile');
    const before = NG.stack.tray.length;
    el.click();
    await new Promise(r => setTimeout(r, 80));
    return { id, before, after: NG.stack.tray.length, st: NG.stack.tiles[id].st };
  });
  ok('点被压住的方块不放入卡槽', covClick.after === covClick.before && covClick.st === 0, JSON.stringify(covClick));

  // 跟着生成顺序连点 3 块同图案 → 自动消除
  const triple = await p.evaluate(async () => {
    const m = NG.stack, ids = m.order.slice(0, 3);
    const types = ids.map(id => m.tiles[id].type);
    document.querySelector('[data-stktile="' + ids[0] + '"]').click();
    await new Promise(r => setTimeout(r, 50));
    const after1 = m.tray.length;
    document.querySelector('[data-stktile="' + ids[1] + '"]').click();
    await new Promise(r => setTimeout(r, 50));
    const after2 = m.tray.length;
    document.querySelector('[data-stktile="' + ids[2] + '"]').click();
    await new Promise(r => setTimeout(r, 60));
    const matchCls = document.querySelectorAll('#ngStage .stk-slot.match').length;
    await new Promise(r => setTimeout(r, 320));
    return { same: types[0] === types[1] && types[1] === types[2], after1, after2, matchCls, tray: m.tray.length, cleared: m.cleared, hud: document.getElementById('ngHud').textContent };
  });
  ok('点 3 块同图案进卡槽', triple.same && triple.after1 === 1 && triple.after2 === 2, JSON.stringify(triple));
  ok('第 3 块触发三消动画并清除', triple.matchCls === 3 && triple.tray === 0 && triple.cleared === 3, JSON.stringify(triple));
  ok('三消后 HUD 剩余 42/45', /剩余\s*42\s*\/\s*45/.test(triple.hud), triple.hud);

  // ---------- 三消动画 240ms 内连点：第 4 块必须被忽略（防止 cleared 变成 4 的倍数错乱 → 死局） ----------
  const rapid = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('stack', 'easy', 3062856911, 'practice'); await wait(120);
    const m = NG.stack;
    // 全部改成同一图案，模拟玩家在 240ms 动画里连点 4 块
    m.tiles.forEach(t => { t.type = 0; });
    let picked = 0;
    for (let i = 0; i < m.tiles.length && picked < 4; i++) {
      if (__BT.stackFree(m, i)) { __BT.stackPick(i); picked++; }
    }
    const trayDuring = m.tray.length;
    await wait(420);
    return { picked, trayDuring, cleared: m.cleared, tray: m.tray.length, left: m.tiles.filter(t => t.st === 0).length };
  });
  ok('三消动画内连点第 4 块被忽略', rapid.trayDuring === 3 && rapid.cleared === 3 && rapid.tray === 0 && rapid.left === 42, JSON.stringify(rapid));

  // ---------- 动画中存档 → 恢复时自动补消卡槽里的 3 个同款；死局存档 → 弹未通关 ----------
  const midSave = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('stack', 'easy', 777, 'practice'); await wait(120);
    const m = NG.stack, ids = m.order.slice(0, 3);
    ids.forEach(id => __BT.stackPick(id));
    const saved = __BT.ngSaveData();
    await wait(400);
    __BT.resumeNg(saved); await wait(200);
    const m2 = NG.stack;
    return { tray: m2.tray.length, cleared: m2.cleared, left: m2.tiles.filter(t => t.st === 0).length };
  });
  ok('动画中存档恢复后自动补消卡槽三连', midSave.tray === 0 && midSave.cleared === 3 && midSave.left === 42, JSON.stringify(midSave));
  const deadSave = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('stack', 'easy', 888, 'practice'); await wait(120);
    const dead = __BT.ngSaveData();
    dead.state.board = []; dead.state.tray = [0, 1, 2]; dead.state.cleared = 42; dead.state.moves = 10;
    __BT.resumeNg(dead); await wait(320);
    const wo = document.getElementById('winOverlay');
    return {
      solved: NG.solved,
      winOn: !!(wo && wo.classList.contains('on')),
      txt: wo ? wo.textContent.replace(/\s+/g, ' ').slice(0, 140) : '',
      share: wo ? /分享/.test(wo.textContent) : false,
      saved: !!localStorage.getItem('bt_save_stack'),
    };
  });
  ok('死局存档恢复 → 弹「未通关」失败卡且没有分享按钮', deadSave.solved && deadSave.winOn && /未通关/.test(deadSave.txt) && /还剩 3 块没消掉/.test(deadSave.txt) && !deadSave.share, deadSave.txt.slice(0, 80));

  // ---------- 存档 / 恢复 ----------
  const sr = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    __BT.ngStart('stack', 'medium', 321, 'practice'); await wait(120);
    const m = NG.stack;
    const ids = m.order.slice(0, 2);
    document.querySelector('[data-stktile="' + ids[0] + '"]').click(); await wait(40);
    document.querySelector('[data-stktile="' + ids[1] + '"]').click(); await wait(60);
    const saved = __BT.ngSaveData();
    const before = { tray: m.tray.length, board: m.tiles.filter(t => t.st === 0).length, cleared: m.cleared };
    __BT.resumeNg(saved); await wait(120);
    const m2 = NG.stack;
    return {
      before,
      after: { tray: m2.tray.length, board: m2.tiles.filter(t => t.st === 0).length, cleared: m2.cleared },
      savedBoard: saved.state.board.length, savedTray: saved.state.tray.length,
    };
  });
  ok('存档恢复盘面与卡槽', sr.before.tray === 2 && sr.after.tray === 2 && sr.after.board === sr.before.board && sr.after.cleared === sr.before.cleared, JSON.stringify(sr));
  const badSave = await p.evaluate(async () => {
    const good = __BT.ngSaveData();
    const bad = JSON.parse(JSON.stringify(good));
    bad.state.board[0] = 999;
    __BT.resumeNg(bad); await new Promise(r => setTimeout(r, 100));
    const m = NG.stack;
    return { tray: m.tray.length, board: m.tiles.filter(t => t.st === 0).length, cleared: m.cleared, total: m.total };
  });
  ok('损坏存档回退为空盘', badSave.tray === 0 && badSave.cleared === 0 && badSave.board === badSave.total, JSON.stringify(badSave));

  // ---------- 卡槽塞满失败 ----------
  const lose = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    __BT.ngStart('stack', 'easy', 999, 'practice'); await wait(120);
    const m = NG.stack;
    // 找一块当前可点的方块
    let free = -1;
    for (let i = 0; i < m.tiles.length; i++) if (__BT.stackFree(m, i)) { free = i; break; }
    const ft = m.tiles[free].type;
    // 构造卡槽里 6 块互不相同的图案（含 free 的图案），再点 free → 第 7 格且不凑三消
    const picks = [], usedType = {};
    for (const t of m.tiles) {
      if (t.id === free || t.st !== 0) continue;
      if (t.type === ft && !usedType[ft]) { usedType[ft] = 1; picks.push(t.id); }
    }
    for (const t of m.tiles) {
      if (picks.length >= 6 || t.id === free || t.st !== 0 || usedType[t.type]) continue;
      usedType[t.type] = 1; picks.push(t.id);
    }
    picks.forEach(id => { m.tiles[id].st = 1; });
    m.tray = picks.slice();
    document.querySelector('[data-stktile="' + free + '"]').click();
    await wait(200);
    const wo = document.getElementById('winOverlay');
    return {
      tray: m.tray.length, failed: m.failed, solved: NG.solved,
      winOn: !!(wo && wo.classList.contains('on')),
      txt: wo ? wo.textContent.replace(/\s+/g, ' ').slice(0, 120) : '',
      pb: localStorage.getItem('bt_pb_stack_easy'),
      btnTxt: wo ? wo.querySelector('#winBtns').textContent : '',
    };
  });
  ok('卡槽满 7 格触发失败', lose.tray === 7 && lose.failed && lose.solved && lose.winOn, JSON.stringify({ tray: lose.tray, failed: lose.failed }));
  ok('失败卡显示「卡槽满了」且不计 PB', /卡槽满了/.test(lose.txt) && lose.pb === null && /再来一局/.test(lose.btnTxt), lose.txt.slice(0, 70));

  // ---------- 完整通关 + PB + 挑战码 ----------
  const win = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('stack', 'easy', 555, 'practice'); await wait(120);
    const m = NG.stack, ord = m.order.slice();
    for (let g = 0; g < ord.length; g += 3) {
      for (let k = 0; k < 3; k++) {
        const el = document.querySelector('[data-stktile="' + ord[g + k] + '"]');
        if (el) el.click();
        await wait(k < 2 ? 35 : 300);
      }
    }
    await wait(420);
    const wo = document.getElementById('winOverlay');
    const res = __BT.ngResult(), code = __BT.ngEncode(res), dec = __BT.ngDecode(code);
    const pb = JSON.parse(localStorage.getItem('bt_pb_stack_easy') || 'null');
    const shareCode = (BT_CODE.get() || {}).code || '';
    const parsed = BT_CODE.parse(shareCode);
    return {
      solved: NG.solved, cleared: m.cleared, total: m.total,
      winOn: !!(wo && wo.classList.contains('on')),
      winTxt: wo ? wo.textContent.replace(/\s+/g, ' ').slice(0, 120) : '',
      res, dec, pb: !!pb, shareCode, parsed: parsed ? { g: parsed.g, d: parsed.d } : null,
    };
  });
  ok('按顺序点完全部方块自动结算', win.solved && win.cleared === 45 && win.winOn, win.winTxt.slice(0, 70));
  ok('结算文案只报用时', /用时/.test(win.winTxt) && !/正确 0\/0/.test(win.winTxt), win.winTxt.slice(0, 60));
  ok('记录个人最佳（time 指标）', win.pb);
  ok('N1 挑战码可解码且难度合法', !!win.dec && win.dec.key === 'stack' && win.dec.diff === 'easy', JSON.stringify(win.dec));
  ok('统一分享码解析为 stack', win.parsed && win.parsed.g === 'stack' && win.parsed.d === 'E', win.shareCode + ' ' + JSON.stringify(win.parsed));

  // ---------- 结算延迟（三消 240ms + 260ms）竞态 ----------
  // 完成态存档（三消已完成、结算未到）恢复后必须补走结算，不能停在「剩余 0」计时空转
  const settleSave = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('stack', 'easy', 889, 'practice'); await wait(100);
    const m = NG.stack;
    for (let i = 0; i < m.order.length; i++) {
      __BT.stackPick(m.order[i]);
      if ((i + 1) % 3 === 0) await wait(250);
    }
    let tick = 0; while (!m.done && tick++ < 100) await wait(10);
    const saved = __BT.ngSaveData();
    await wait(420); hideWin();
    __BT.resumeNg(saved); await wait(360);
    const wo = document.getElementById('winOverlay');
    return {
      savedBoard: saved.state.board.length, savedTray: saved.state.tray.length, savedCleared: saved.state.cleared,
      solved: NG.solved, winOn: !!(wo && wo.classList.contains('on')), timerOn: !!NG.timer,
      txt: wo ? wo.textContent.replace(/\s+/g, ' ').slice(0, 80) : '',
    };
  });
  ok('完成态存档恢复后自动结算（不卡在剩余 0 空转）', settleSave.savedBoard === 0 && settleSave.savedTray === 0 && settleSave.savedCleared === 45 && settleSave.solved && settleSave.winOn && !settleSave.timerOn && /完成/.test(settleSave.txt), settleSave.txt);

  // 结算延迟内换一局：旧定时器不能把新盘直接判通关
  const settleSwap = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('stack', 'easy', 890, 'practice'); await wait(100);
    __BT.stackSolve(); await wait(50);
    const done0 = NG.stack.done;
    ngStart('stack', 'easy', 891, 'practice'); await wait(450);
    return { done0, seed: NG.seed, cleared: NG.stack.cleared, total: NG.stack.total,
      solved: NG.solved, winOn: document.getElementById('winOverlay').classList.contains('on') };
  });
  ok('结算延迟内换一局不被旧定时器误结算', settleSwap.done0 && settleSwap.seed === 891 && settleSwap.cleared === 0 && !settleSwap.solved && !settleSwap.winOn, JSON.stringify(settleSwap));

  // 三消动画（240ms）内换一局：旧回调不能改新局盘面/卡槽
  const lockSwap = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    __BT.ngStart('stack', 'easy', 892, 'practice'); await wait(100);
    const ids = NG.stack.order.slice(0, 3);
    ids.forEach(id => __BT.stackPick(id));
    await wait(60);
    const locked = NG.stack.lock;
    ngStart('stack', 'easy', 893, 'practice'); await wait(360);
    return { locked, seed: NG.seed, cleared: NG.stack.cleared, tray: NG.stack.tray.length,
      total: NG.stack.total, left: NG.stack.tiles.filter(t => t.st === 0).length, solved: NG.solved };
  });
  ok('三消动画内换一局不影响新局', lockSwap.locked && lockSwap.seed === 893 && lockSwap.cleared === 0 && lockSwap.tray === 0 && lockSwap.left === 45 && !lockSwap.solved, JSON.stringify(lockSwap));

  // 继续卡进度：卡槽里待消的块不算已消
  const progTxt = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    __BT.ngStart('stack', 'easy', 894, 'practice'); await wait(80);
    const m = NG.stack, ids = m.order.slice(0, 2);
    ids.forEach(id => __BT.stackPick(id));
    const d = __BT.ngSaveData();
    return { tray: d.state.tray.length, cleared: d.state.cleared, text: saveProgressText('stack', d) };
  });
  ok('继续卡进度只算已消块（卡槽里的不算）', progTxt.tray === 2 && progTxt.cleared === 0 && /^0\//.test(progTxt.text), JSON.stringify(progTxt));

  // ---------- 教学 3 步 ----------
  const tut = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    hideWin();
    ngDetail('stack'); await wait(80);
    ngShowTut(); await wait(100);
    const steps = [];
    for (let i = 0; i < 3; i++) {
      steps.push({ t: document.getElementById('ngTutTitle').textContent, mini: document.getElementById('ngTutMini').innerHTML.length });
      if (i < 2) { document.getElementById('ngTutNext').click(); await wait(60); }
    }
    document.getElementById('ngTutNext').click(); await wait(80);
    return { steps, after: document.querySelector('.screen.active').id };
  });
  ok('教学 3 步且可完成返回', tut.steps.length === 3 && tut.steps.every(s => s.mini > 20) && tut.after === 'ngdetail', JSON.stringify(tut.steps.map(s => s.t)));

  // ---------- 注册表（在线 / 铁人 / 每日） ----------
  const reg = await p.evaluate(() => {
    const d1 = {};
    for (let i = -400; i <= 0; i++) d1[DAILY.spec(i).game.k] = 1;
    const d3 = {};
    const d = new Date(Date.UTC(2026, 0, 1));
    for (let i = 0; i < 400; i++) {
      const dt = '' + d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
      DAILY3.spec(dt).events.forEach(e => { d3[e.key] = 1; });
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return {
      online: !!(window.ONLINE_CFG && ONLINE_CFG.stack),
      iron: IRON_PROJECTS.some(x => x.key === 'stack'),
      fix: IRON_FIX.stack,
      d1: !!d1.stack, d3: !!d3.stack,
      short: BT_CODE.make('stack', BT_CODE.shortDiff('easy'), 123, 10),
    };
  });
  ok('在线 / 铁人 / 每日 / Daily3 注册表含 stack', reg.online && reg.iron && reg.fix === 'medium' && reg.d1 && reg.d3, JSON.stringify(reg));
  ok('分享码前缀 STAK', /^#STAK-E-/.test(reg.short), reg.short);

  // ---------- 多视口布局（困难档最挤） ----------
  for (const [w, h, tag] of [[390, 844, '竖屏390'], [360, 640, '小屏360'], [740, 360, '横屏740']]) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await p.goto(BASE, { waitUntil: 'networkidle2' }); await wait(450);
    const m = await p.evaluate(async () => {
      document.documentElement.style.setProperty('--sys-top', '28px');
      document.documentElement.style.setProperty('--sys-bottom', '24px');
      __BT.ngStart('stack', 'hard', 12345, 'practice');
      await new Promise(r => setTimeout(r, 180));
      const card = document.querySelector('#ngStage .ng-card');
      const hud = document.getElementById('ngHud');
      const cr = card.getBoundingClientRect(), hr = hud.getBoundingClientRect();
      const br = document.querySelector('.stk-board-wrap').getBoundingClientRect();
      const tr = document.querySelector('.stk-tray').getBoundingClientRect();
      return {
        docW: document.documentElement.scrollWidth, vw: innerWidth,
        clipped: cr.left < -1 || cr.right > innerWidth + 1 || cr.bottom > innerHeight + 1,
        hudOut: hr.bottom > innerHeight + 2 || hr.top < -2,
        boardW: Math.round(br.width), boardH: Math.round(br.height), trayW: Math.round(tr.width), cardW: Math.round(cr.width),
      };
    });
    ok(tag + ' 困难档不溢出/不裁切', m.docW <= m.vw + 1 && !m.clipped && !m.hudOut && m.boardW > 150 && m.trayW <= m.cardW, JSON.stringify(m));
  }

  console.log('\n控制台错误：' + (errs.length ? errs.slice(0, 5).join(' | ') : '无'));
  if (errs.length) fail++;
  await b.close();
  console.log(fail === 0 ? '\n=== 叠叠消专项全部通过 ===' : '\n=== 共 ' + fail + ' 项失败 ===');
  process.exit(fail === 0 ? 0 : 1);
})();
