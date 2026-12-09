// 铁人赛规则验证：出错不允许跳过，必须重答本题直至答对
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { CHROME, BASE: URL } = require('./env');   // Chrome 路径与地址由 env.js 统一探测
const ok = (c, m) => console.log((c ? '  PASS' : '  FAIL') + '  ' + m);

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto(URL, { waitUntil: 'networkidle2', timeout: 40000 });
  await p.waitForFunction('window.IRON && window.F && window.NG', { timeout: 20000 });

  // ---------- 快闪记忆 ----------
  console.log('\n[快闪记忆] 铁人模式答错应重看本题');
  await p.evaluate(() => {
    IRON.active = true; IRON.events = [{ key: 'flash', name: '快闪记忆', val: 0 }]; IRON.idx = 0; IRON.online = false;
    flStart('practice', 12345);
  });
  await sleep(400);
  const flWrong = await p.evaluate(() => {
    const seq = F.seqs[F.q];
    let w = seq.split('').reverse().join('');
    if (w === seq) w = '0'.repeat(seq.length);
    F.input = w; flCheck();
    return { q: F.q, prompt: document.getElementById('flPrompt').textContent };
  });
  ok(flWrong.prompt.includes('本题重来'), '答错提示「本题重来」（实际：' + flWrong.prompt + '）');
  await sleep(1600);
  const flAfter = await p.evaluate(() => ({ q: F.q, phase: F.phase, label: document.getElementById('flLabel').textContent }));
  ok(flAfter.q === 0, '答错后题号仍是第 1 题（实际 F.q=' + flAfter.q + '）');

  await p.evaluate(() => { F.input = F.seqs[F.q]; flCheck(); });
  await sleep(900);
  const flNext = await p.evaluate(() => F.q);
  ok(flNext === 1, '答对后才进入第 2 题（实际 F.q=' + flNext + '）');

  // ---------- 速算冲刺 ----------
  console.log('\n[速算冲刺] 铁人模式答错应重答本题');
  await p.evaluate(() => {
    IRON.active = true; IRON.idx = 0;
    ngStart('math', 'easy', 999, 'practice');
  });
  await sleep(400);
  const mq0 = await p.evaluate(() => NG.math.qIndex);
  await p.evaluate(() => { const c = NG.math.current.correct; ngAnswerOpt((c + 1) % NG.math.current.options.length); });
  await sleep(1250);   // 答错后停 1000ms 让玩家看正确答案（v1.2.23 起），这里等它读完
  const m1 = await p.evaluate(() => ({ q: NG.math.qIndex, wrong: NG.math.wrong, total: NG.math.total }));
  ok(m1.q === mq0, '答错后题号不推进（' + mq0 + ' → ' + m1.q + '）');
  ok(m1.wrong === 1, '失误差计 1 次（实际 ' + m1.wrong + '）');

  await p.waitForFunction('!NG.lock', { timeout: 4000 });
  const sameQ = await p.evaluate(() => {
    const c1 = NG.math.current.text; const before = NG.math.qIndex;
    const ci = NG.math.current.correct;
    ngAnswerOpt(ci);          // 答对
    return { before, text: c1 };
  });
  await sleep(700);
  const m2 = await p.evaluate(() => NG.math.qIndex);
  ok(m2 === sameQ.before + 1, '答对后才进入下一题（' + sameQ.before + ' → ' + m2 + '）');

  // ---------- 回归：练习模式不受影响 ----------
  console.log('\n[回归] 练习模式答错仍然照常进入下一题');
  await p.evaluate(() => { IRON.active = false; ngStart('math', 'easy', 777, 'practice'); });
  await sleep(400);
  const pq0 = await p.evaluate(() => NG.math.qIndex);
  await p.evaluate(() => { ngAnswerOpt((NG.math.current.correct + 1) % NG.math.current.options.length); });
  await sleep(1250);   // 练习模式答错也停 1000ms（同上）
  const pq1 = await p.evaluate(() => NG.math.qIndex);
  ok(pq1 === pq0 + 1, '练习模式答错后正常推进（' + pq0 + ' → ' + pq1 + '）');

  // ---------- 铁人模式禁止返回 ----------
  console.log('\n[拦截] 铁人赛进行中点击返回应被拦下');
  const backBlocked = await p.evaluate(() => {
    IRON.active = true;
    const btn = document.getElementById('sdBack');
    let prevented = false;
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    const orig = ev.preventDefault.bind(ev);
    ev.preventDefault = function () { prevented = true; return orig(); };
    btn.dispatchEvent(ev);
    return prevented;
  });
  ok(backBlocked === true, '返回按钮在铁人赛中被拦截');

  console.log('\n页面报错:', JSON.stringify(errs));
  await b.close();
})().catch(e => { console.log('FAILED:', e.message); process.exit(1); });
