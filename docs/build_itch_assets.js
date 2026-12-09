// 生成 itch 商店素材：630×500 封面 + 5 张 1280×720 截图
// 用法：node docs/build_itch_assets.js
// 产物：docs/itch/{cover-630x500.png, cover-1260x1000.png, shot-1..5.png, raw/*}
const fs = require('fs');
const path = require('path');
const puppeteer = require(path.join(__dirname, '..', 'tests', 'node_modules', 'puppeteer-core'));
const { CHROME, BASE } = require('../tests/env');
/* 默认抓「完整版」；要拍和 itch 包完全一致的界面（在线入口隐藏、卡片不带 Online 角标）
   用 SHOT_BASE=http://127.0.0.1:8110/index.html 指向 dist_itch。**上架素材必须用后者**，
   否则截图里的 Online PK 是 itch 版根本没有的功能。 */
const SHOT_BASE = process.env.SHOT_BASE || BASE;

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'itch');
const RAW = path.join(OUT, 'raw');
const LAUNCH = ['--no-sandbox', '--allow-file-access-from-files', '--font-render-hinting=none'];

fs.mkdirSync(RAW, { recursive: true });

const SHOTS = [
  {
    key: 'hub', kicker: '16 GAMES · ONE PAGE',
    title: 'Pick a game. Start in two taps.',
    desc: 'Memory, math, logic and spatial puzzles — sixteen exercises that open instantly in a browser tab. Quick rounds, or a full Iron Run when you have time.',
    chips: ['16 games', 'No signup'],
  },
  {
    key: 'cube', kicker: 'SPATIAL REASONING',
    title: 'Count the cubes hiding behind the stack.',
    desc: 'The classic hidden-block puzzle. Every round is generated fresh, so you cannot memorise the answer.',
    chips: ['3 difficulties', 'New layout each round'],
  },
  {
    key: 'combo', kicker: 'COMBO STREAK',
    title: 'Keep the combo alive while the clock runs.',
    desc: 'Every correct answer extends the streak, one miss resets it to zero, and the clock never stops — that tension is the whole game.',
    chips: ['Speed math', '20 questions'],
  },
  {
    key: 'win', kicker: 'RESULT CARD',
    title: 'Every round ends with a card you can share.',
    desc: 'Time, accuracy and personal best — plus a puzzle number that points to the exact same board.',
    chips: ['Personal best', 'Shareable code'],
  },
  {
    key: 'ach', kicker: 'PROGRESSION',
    title: 'Twenty achievements to chase, quietly.',
    desc: 'No coins, no energy bars. Just milestones that track how far you have actually come.',
    chips: ['20 achievements', 'Daily streak'],
  },
  {
    key: 'iron', kicker: 'IRON RUN · EIGHT GAMES',
    title: 'Half an hour, eight games, one clock.',
    desc: 'Pick eight games back to back and race the total time. Split times show you exactly which game cost you the run. Three and five-game versions too.',
    chips: ['8 games in a row', '30+ min challenge'],
  },
];

function composeHtml(b64, s) {
  return `<!doctype html><meta charset="utf-8"><style>
  @page{margin:0}
  html,body{margin:0;width:1280px;height:720px;overflow:hidden;
    font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif;color:#2E2049;}
  .bg{position:absolute;inset:0;
    background:radial-gradient(700px 400px at 6% 4%,#FFE7EF 0%,rgba(255,231,239,0) 62%),
      radial-gradient(640px 380px at 98% 98%,#FFF0D6 0%,rgba(255,240,214,0) 60%),
      linear-gradient(152deg,#FFFDF8 0%,#FFF6E7 100%);}
  .dots{position:absolute;inset:0;opacity:.42;
    background-image:radial-gradient(#EBD9C4 1.4px,transparent 1.4px);background-size:30px 30px;
    -webkit-mask-image:linear-gradient(160deg,rgba(0,0,0,.55),rgba(0,0,0,0) 70%);
    mask-image:linear-gradient(160deg,rgba(0,0,0,.55),rgba(0,0,0,0) 70%);}
  .stage{position:relative;height:100%;display:flex;align-items:center;gap:64px;padding:0 88px;box-sizing:border-box;}
  .phone{flex:0 0 auto;width:300px;height:648px;border-radius:42px;background:#fff;padding:9px;box-sizing:border-box;
    box-shadow:0 32px 74px -22px rgba(90,70,140,.42),0 0 0 1px rgba(90,70,140,.07);}
  .phone img{width:100%;height:100%;border-radius:33px;display:block;object-fit:cover;object-position:top center;}
  .txt{flex:1 1 auto;max-width:680px;}
  .kick{font-size:13.5px;letter-spacing:3.6px;font-weight:800;color:#E4567A;text-transform:uppercase;}
  .kick::after{content:'';display:block;width:46px;height:3px;border-radius:2px;background:#FFC2D2;margin-top:13px;}
  h2{margin:20px 0 0;font-size:45px;line-height:1.2;font-weight:800;letter-spacing:-.5px;max-width:600px;}
  p{margin:20px 0 0;font-size:19px;line-height:1.68;color:#7E6C7C;max-width:560px;}
  .chips{display:flex;gap:10px;margin-top:28px;}
  .chip{font-size:13px;font-weight:800;color:#6B5A66;background:#fff;border:1.6px solid #F3E3D0;
    border-radius:999px;padding:9px 15px;}
  </style>
  <div class="bg"></div><div class="dots"></div>
  <div class="stage">
    <div class="phone"><img src="data:image/png;base64,${b64}"></div>
    <div class="txt">
      <div class="kick">${s.kicker}</div>
      <h2>${s.title}</h2>
      <p>${s.desc}</p>
      <div class="chips">${s.chips.map(c => `<span class="chip">${c}</span>`).join('')}</div>
    </div>
  </div>`;
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: LAUNCH });

  // ---------- 1. 封面 ----------
  for (const [file, dsf] of [['cover-1260x1000.png', 2], ['cover-630x500.png', 1]]) {
    const p = await browser.newPage();
    await p.setViewport({ width: 630, height: 500, deviceScaleFactor: dsf });
    await p.goto('file://' + path.join(ROOT, 'docs', 'itch-cover.html'), { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 500));
    await p.screenshot({ path: path.join(OUT, file) });
    await p.close();
    console.log('封面 →', file);
  }

  // ---------- 2. 抓真实界面（英文） ----------
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(SHOT_BASE, { waitUntil: 'networkidle2' });
  await page.evaluate(() => localStorage.setItem('bt_lang', 'en'));
  await page.goto(SHOT_BASE, { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1100));

  const snap = async name => {
    await page.screenshot({ path: path.join(RAW, name + '.png') });
    console.log('  抓图', name);
  };

  // 首页
  await snap('hub');

  // 直接调 ngStart 开局：详情页的「练习模式」只是进难度选择屏，不是对局屏。
  // 固定种子，保证每次跑出来的截图一致。
  const launch = async (key, diff, seed) => page.evaluate(async ([k, d, sd]) => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    ngStart(k, d, sd, 'practice');
    await wait(900);
    return document.querySelector('.screen.active').id;
  }, [key, diff, seed]);

  console.log('  cube →', await launch('cube', 'medium', 812345));
  await snap('cube');

  await page.evaluate(() => { show('hub'); });
  await new Promise(r => setTimeout(r, 400));
  console.log('  math →', await launch('math', 'easy', 456123));
  await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 6; i++) {
      if (!window.NG || !NG.math || !NG.math.current) return;
      ngAnswerOpt(NG.math.current.correct);
      await wait(330);
    }
    if (window.NG && NG.math && NG.math.current) ngAnswerOpt(NG.math.current.correct);
  });
  /* 60ms 时 HUD 还没刷新，会出现「×7 弹窗 + Correct 6」自相矛盾；
     连击弹窗 560ms 才淡出，300ms 抓既能保住弹窗又能让 HUD 追平。 */
  await new Promise(r => setTimeout(r, 300));
  await snap('combo');

  // 结算页（英文文案 + 撒花进行中）
  await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    /* 副标题必须和背景里的 HUD 一致，否则同一张图里 7/20 和 18/20 打架。
       真实跑一局要 40 秒以上，这里把起跑时间往前推 63 秒，让计时器自己走到 01:03，
       顶部 HUD 与结算卡就都是同一个数（不是硬写死字符串）。 */
    NG.startAt = Date.now() - 63000;
    await wait(340);
    const st = NG.math, t = Math.floor(NG.elapsed || 0);
    const sub = fmtTime(t) + ' · ' + st.correct + ' / ' + st.total +
                ' correct · best combo ×' + Math.max(st.maxCombo, st.combo);
    BT_CODE.set('math', 'E', NG.seed, t);
    showWin('🎉', 'Complete!', sub,
      [{ t: 'Play again', p: true, fn: function () {} }, { t: 'Back', fn: function () {} }],
      /* 卡片要真的出现「Personal best」那一行，否则右侧卖点胶囊在骗人 */
      { pb: { game: 'math', metric: 'correct', p: st.correct, n: st.total, first: false,
              isNew: true, best: { p: st.correct, n: st.total, t: t } } });
    await wait(20);
  });
  await new Promise(r => setTimeout(r, 300));
  await snap('win');

  // 成就页
  await page.evaluate(async () => {
    hideWin();
    if (window.ACH) ACH.open();
    await new Promise(r => setTimeout(r, 260));
  });
  await new Promise(r => setTimeout(r, 420));
  await snap('ach');

  // 铁人八项选项目页：先关成就浮层，再 openTri('octa')。
  // itch 版隐藏的只是在线按钮，本地入口照常可用。
  await page.evaluate(async () => {
    if (window.ACH) ACH.close();
    await new Promise(r => setTimeout(r, 260));
    openTri('octa');
  });
  await new Promise(r => setTimeout(r, 420));
  await snap('iron');

  await page.close();

  // ---------- 3. 合成 1280×720 ----------
  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    const b64 = fs.readFileSync(path.join(RAW, s.key + '.png')).toString('base64');
    const p = await browser.newPage();
    await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    await p.setContent(composeHtml(b64, s), { waitUntil: 'load' });
    await new Promise(r => setTimeout(r, 320));
    const out = path.join(OUT, `shot-${i + 1}-${s.key}.png`);
    await p.screenshot({ path: out });
    await p.close();
    console.log('截图 →', path.basename(out));
  }

  await browser.close();
  console.log('完成，输出目录：docs/itch/');
})();
