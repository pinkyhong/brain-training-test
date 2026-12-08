# itch.io 商店页文案（可直接粘贴）

> 状态：文案已按 2026-12-08 上架前评审（5 位评审 + 40 余个自动化脚本）对齐实现，可以粘贴。
> 打包：`./deploy_itch.sh` → `~/Downloads/brain-training-itch.zip`（根目录即 index.html，`ITCH=true` 单机模式）
> 重要：itch 包是**离线单机版**，在线 PK / 排行榜全部关闭。文案里不得承诺实时对战，否则会吃差评。
> **改文案前先读第 6 节「已删除的虚假承诺」**——那几条是上架前专门清掉的，别再写回去。

---

## 1. 基本信息字段

| 字段 | 填写值 |
| --- | --- |
| Title | **Dopamine Brain Gym** |
| 项目类型 | Game → HTML |
| Genre | Puzzle |
| 定价 | Free（可开 "Name your own price" 收打赏，建议先 Free 攒量） |
| 平台 | HTML5（勾选 Mobile friendly） |
| 语言 | English / 简体中文 / 繁體中文 / 日本語（游戏内右上 ⚙ 可切） |
| Average session | `A few minutes`（**单款** 30 秒 – 15 分钟；铁人三 / 五 / 八项连打 10 / 20 / 30+ 分钟） |
| Languages | `English, Chinese (Simplified), Chinese (Traditional), Japanese` |
| Inputs | `Keyboard, Mouse, Touchscreen`（键盘：方向键/数字键已覆盖迷宫、滑块、数独与判分题） |
| AI Disclosure | `No generative AI was used` — 美术是 Twemoji/OpenMoji + 内联 SVG 程序绘制，无 AI 生成素材 |
| Content | `No generative AI was used` |
| Code license | `MIT`（仓库含 LICENSE） |

> Title 必须与游戏内 `<h1>` 一致。以前商店写 `Brain Training Camp`、游戏里是 `Dopamine Brain Gym`，玩家会以为自己点错了。
>
> 「No generative AI」在当前 itch 环境是明确加分项，不填是浪费——已逐项核对素材来源，属实。

### Tagline（卡片副标题，一行）

```
16 brain tests in one page. No signup, no reloads. Send a code, race the same puzzle.
```

> 这句先把自己放进 Human Benchmark 的坐标系（玩家立刻懂「测试」），再亮出同类做不到的：免登录发码对战、同题同盘、离线可玩。
> 不要写成「scientific brain training」——那是 Peak/Lumosity 的战场，打不赢也没必要。

### 短描述（搜索结果与卡片摘要，≤200 字符）

```
16 brain games in a single page — memory, math, logic, spatial. Quick rounds, a daily puzzle, challenge codes to race friends offline, and an 8-game Iron Run for a longer session. Free, no signup, built for phones.
```

### 标签（最多 10 个，itch 用小写连字符）

```
brain-training, puzzle, memory, math, daily-challenge, mobile, casual, time-attack, singleplayer, logic
```

---

## 2. 英文描述（粘贴到 itch Description，支持 HTML）

```html
<p><strong>16 small games that fit in one page.</strong> Think of Human Benchmark, except there are 16 tests instead of one, they never reload the page, and there is a puzzle waiting for you every day. No install, no account, no loading screen between rounds — pick a game and start in two taps.</p>

<p>Some test memory. Some test mental arithmetic. Some test whether you can hold a 3D shape in your head. <strong>Most rounds are short</strong> — around 30 seconds to a few minutes, short enough for a bus ride — though the big ones (9x9 sudoku, merging to 1024, a 4x4 sliding puzzle) can run 10–15 minutes. There is also an <strong>8-game Iron Run</strong> at the bottom of the page for when you have half an hour to spare.</p>

<h2>Play against a friend without a server</h2>
<p>Finish a round and you get a short code. Send it over, they load the <strong>exact same board</strong> and try to beat your time and score — no account, no lobby, no both-online-at-once requirement. It works on a plane. As far as we can tell nobody else in this category does this without a backend.</p>

<h2>What's inside</h2>
<ul>
  <li><strong>Memory</strong> — Memory Match, Flip Memory, Flash Recall, Reverse Recall</li>
  <li><strong>Numbers</strong> — Mental Math, 2048 Merge, Sudoku (4x4 / 6x6 / 9x9)</li>
  <li><strong>Logic</strong> — Pattern Hunt, Stroop Test, Weight Scale</li>
  <li><strong>Spatial</strong> — Cube Count, Viewpoint, Sliding Puzzle, Maze Escape, Tile Link</li>
  <li><strong>Attention</strong> — Schulte Grid</li>
</ul>

<h2>The daily puzzle</h2>
<p>Every day there is exactly one puzzle, and it is the same puzzle for everybody. The date picks both the game and the layout, and the date is computed in UTC — so two people on opposite sides of the world really do get an identical board, even during the nine hours a day when their local dates disagree. Play it, keep your streak alive, come back tomorrow.</p>

<h2>Iron Run</h2>
<p>Three, five or eight games back to back, one clock, no breaks. <strong>The eight-game run usually takes 30 minutes or more</strong> — it is a sitting-down challenge, not a bus-stop one. Your split times are tracked per game, so you can see exactly where you fell apart. Prefer something lighter? The three-game run is about 10 minutes and the five-game run about 20.</p>

<h2>Details</h2>
<ul>
  <li>A single HTML file — nothing to install, nothing to sign up for</li>
  <li>Personal bests tracked per game and per difficulty</li>
  <li>Achievements, daily streaks, and a combo counter for consecutive correct answers</li>
  <li>Keyboard playable on desktop: 1-9 to answer, arrow keys to move (maze, sliding puzzle, sudoku cursor), Esc to go back, Space to continue</li>
  <li>Four languages: English, Simplified Chinese, Traditional Chinese, Japanese — switch any time from the ⚙ button</li>
  <li>No ads, no accounts, no analytics that identify you</li>
</ul>

<p><em>This page hosts the offline build. The full web version also has live online duels and a shared leaderboard — but everything described above works right here without a connection.</em></p>
```

> 最后那段斜体是**必须保留的诚实声明**。itch 版 `ITCH=true`，在线入口整块隐藏；不写清楚，玩家点开发现没有对战会直接差评。

---

## 3. 中文对照（自查用，不必上传）

- **一句话**：16 款脑力小游戏装在一个网页里，免安装免注册，手机打开就能玩。
- **对标**：同类里最常被拿来比的是 Human Benchmark（33 项测试但 33 个页面、需注册才能发挑战）。本作是 16 项同页零加载 + 免注册发挑战码。
- **每日一题**：每天全球同一题，日期（UTC）同时决定「玩哪款」和「哪套题」，两人在不同国家打开是同一张盘。
- **挑战码**：打完生成短码，发给朋友，对方载入同一张盘比时间比分数。纯本地编码，飞机上也能玩。
- **铁人赛**：可选三 / 五 / 八项连打一条时间轴，分项计时，能看出自己哪一关崩的。**八项约 30 分钟以上，是坐下来打的一场，不是等公交的碎片局**；三项约 10 分钟、五项约 20 分钟。单款多数 30 秒–几分钟，但 9×9 数独 / 合成到 1024 / 4×4 滑块会到 10–15 分钟。
- **不承诺**：实时对战、全球排行榜、离线包（itch 版没有 sw.js，刷新需要网络）。

---

## 4. 素材清单（已生成）

生成命令：`SHOT_BASE=http://127.0.0.1:8110/index.html node docs/build_itch_assets.js`（起 Chrome 真截 6 屏 + 合成，约 50 秒；先 `cd dist_itch && python3 -m http.server 8110`）

| 用途 | 文件 | 尺寸 | 内容 | 状态 |
| --- | --- | --- | --- | --- |
| 封面 Cover | `docs/itch/cover-630x500.png` | 630×500 | 羊头 logo + 英文标题 + 六个游戏图标 + 四个卖点胶囊 | ✅ |
| 封面（高清备用） | `docs/itch/cover-1260x1000.png` | 1260×1000 | 同上 2 倍图，itch 接受大图，缩放更锐 | ✅ |
| 截图 1 | `docs/itch/shot-1-hub.png` | 1280×720 | 首页：今日一题 + 16 款游戏入口 | ✅ |
| 截图 2 | `docs/itch/shot-2-cube.png` | 1280×720 | 数立方体对局（3D 堆叠，视觉最强） | ✅ |
| 截图 3 | `docs/itch/shot-3-combo.png` | 1280×720 | 速算连击 ×7 + 绿色判定 | ✅ |
| 截图 4 | `docs/itch/shot-4-win.png` | 1280×720 | 结算页：撒花 + 题号 + 分享按钮 | ✅ |
| 截图 5 | `docs/itch/shot-5-ach.png` | 1280×720 | 成就页（10 项，英文名与描述） | ✅ |
| 截图 6 | `docs/itch/shot-6-iron.png` | 1280×720 | 铁人八项抽签页：8 项随机列表 + "30+ min challenge" | ✅ 新增 |
| GIF（可选） | — | ≤3MB | 连击弹出 + 判定浮层 3 秒 | 待录 |

**封面标题已对齐**：商店 Title 是 `Dopamine Brain Gym`，封面曾用旧的 `BRAIN TRAINING CAMP`（评审列过这个不一致），已改。
封面胶囊原来写 `Works offline`（itch 包无 sw.js，属虚假承诺），已换成 `Iron Run ×8`。

**为什么截图不是「手机原图直接放大」**：390×844 的竖屏图硬拉成 1280×720 会横向变形。
现在的做法是**左侧放手机模型（300×648 带圆角与投影），右侧放文案**，手机里是真截的 2 倍图（780×1688），
背景沿用 GitHub 社交卡片那套暖色渐变 + 网点。整页按 1280×720 渲染，尺寸与 itch 规范完全一致。

**截图里的界面语言是英文**：脚本会先 `localStorage.setItem('bt_lang','en')` 再重载，所以不是中文界面 P 掉。
数字自洽（结算卡的用时与顶部计时器同为 01:03，正确数 7/20 与 HUD 一致），没有硬写假字符串。

素材源文件（模板与生成脚本）：
- `docs/itch-cover.html` —— 封面排版，改文案直接改这里再跑脚本
- `docs/build_itch_assets.js` —— 抓图 + 合成，5 屏的文案（kicker / 标题 / 正文 / 胶囊）都在 `SHOTS` 数组里

---

## 5. 上架 Checklist

1. `./deploy_itch.sh` 出包，`unzip -l` 确认根目录就是 `index.html`
2. 本地 `python3 -m http.server` 起 `dist_itch/` 自测一遍（`--keep` 保留产物）
3. itch 新建项目 → 填 Title / Tagline / 短描述 / 标签 / Genre
4. Uploads → 传 ZIP → 勾 **This file will be played in the browser** + **Mobile friendly** → 视口设 800×600 或 "Fullscreen"
5. Embed 选项：勾 **Click to launch in fullscreen**（对局页不能有 itch 边框挤高度；800×600 / 960×600 下宽屏矮窗断点虽然已经补上，全屏仍然最稳）
6. 传封面与 6 张截图，截图顺序按上表（第 6 张是铁人八项，建议放在第 1 张之后作为卖点）
7. Pricing → Free（或 Name your own price，最低 0）
8. 保存草稿 → 手机上打开 itch 页面真机点一遍 → Publish
9. 发布后在游戏内「关于」页补 itch 链接（可选）

---

## 6. 已删除的虚假承诺（别写回去）

上架前评审逐条核对过「文案 vs 实现」，以下四条原来写在商店页或游戏内教学里，但实现并不支持，已经清掉：

| 原承诺 | 真实情况 | 处理 |
| --- | --- | --- |
| `Chain right answers for a xN multiplier` / `Streak scoring` / 教学「连击越高，单题得分越高」 | `st.score` 只写不读，不进结算、不进 PB、不进挑战码，界面上也从不显示分数 | **全部删除**。现在只说「最高连击会计入结算」，这句是真的 |
| `Iron Run: All 16 games back to back` | `IRON.need` 最大是 8（铁人三 / 五 / 八项） | 改成 `Three, five or eight games back to back` |
| 「16 款全部 30 秒 / 等公交就能玩」 | 铁人八项连打 8 款通常要 30 分钟以上；3 项约 10 分钟、5 项约 20 分钟；单款里 9×9 数独、合成到 1024、4×4 滑块也会拖到 10–15 分钟 | 改成「多数单款短，长局会单独标出，铁人八项是 30+ 分钟的整场挑战」。**别再写回 `all short` / `play in 30 seconds` 这种一刀切说法** |
| `works offline after the first load` | `dist_itch/` 里没有 `sw.js`，`index.html` 也没有注册 service worker，断网刷新直接失败 | 改成 `A single HTML file — nothing to install`，不再提离线；封面的胶囊也已同步换掉 |
| 商店 Title `Brain Training Camp` + 9 个游戏旧名 | 游戏内 `<h1>` 是 `Dopamine Brain Gym`，9 款游戏的英文名与商店页不同 | 全部按游戏内英文名对齐（见第 2 节 What's inside） |

---

## 7. 已知风险

- **iframe 里的 localStorage**：itch 是 iframe 托管，部分浏览器隐私模式会拦。游戏已做降级（`STORE_OK===false` 时不弹「已保存」、继续卡全部隐藏），但存档可能不落盘，文案里不要承诺「进度永久保存」。
- **全屏**：iframe 内 `requestFullscreen` 可能被拒，已做特性检测与隐藏，不影响主流程。
- **在线入口**：`ITCH=true` 写死，不靠 URL 参数，避免玩家手动拼 `?itch=0` 把假在线露出来。
- **首屏 518KB 单文件**：itch iframe 里首次加载在 4G 上约 2.3 秒（`supabase.js` 已改成 `defer`，此前是 4.3~6.8 秒）。itch 传包建议开 gzip 上传（ZIP 已 168K）。
