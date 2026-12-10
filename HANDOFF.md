# 多巴胺脑力锻炼营 · 交接文档（HANDOFF）

> 用途：让新接手的 Agent 在不加载旧 23MB 会话的前提下，快速理解项目并继续开发。
> 基线：2026-12-05 工作区（新游戏固定题量 + PK/在线 PK + 铁人八项 + 色词选项浅底），`index.html` 共 3465 行 / 258 KB。
> 更新时间：2026-12-05

---

## 1. 一句话说明

纯静态单页 PWA，11 个小游戏 + 铁人三项/五项/八项 + 在线人数/在线 PK，使用 Supabase Realtime（Presence + Broadcast），通过 GitHub Pages 部署。**没有构建步骤，直接改 `index.html` 即可。**

---

## 2. 立即上手

```bash
# 项目目录
cd <项目目录>/brain-training

# 本地预览（不要用 file://，Supabase 和 PWA 需要 http）
python3 -m http.server 8080
# 打开 http://localhost:8080/index.html

# 语法自检：本机没有 node，直接浏览器打开看 Console 是否有 SyntaxError
# 或用 macOS 自带 JXA 编译内联脚本（把绝对路径换成实际路径）：
osascript -l JavaScript -e 'ObjC.import("Foundation");var p="<项目目录>/brain-training/index.html";var h=ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(p,$.NSUTF8StringEncoding,null));var r=/<script>([\s\S]*?)<\/script>/g,m,i=0;while((m=r.exec(h))!==null){i++;new Function(m[1]);}console.log("JS OK "+i)'
```

线上地址：

| 用途 | 地址 | 仓库 | 部署方式 |
|---|---|---|---|
| 生产 | https://pinkyhong.github.io/brain-training/ | `pinkyhong/brain-training` | GitHub Actions（`master`/`main` 推送触发） |
| 测试 | https://pinkyhong.github.io/brain-training-test/ | `pinkyhong/brain-training-test` | Pages 分支部署（`master` 根目录），Actions 工作流已移除 |
| 独立数独 | https://pinkyhong.github.io/sudoku-pwa-test/ | `pinkyhong/sudoku-pwa-test` | 独立项目，**不要混入本项目改动** |

本地 git 远程：

```bash
git remote -v
# origin = git@github.com:pinkyhong/brain-training.git      （生产）
# test   = git@github.com:pinkyhong/brain-training-test.git （测试）
```

发布约定：**先推 `test` 验证，再推 `origin` 生产**。测试站推送后需推一次提交触发 Pages 分支重建；生产站依赖 Actions。
生产 Actions 已加「等待 `github-pages` artifact 索引就绪 + 部署重试」，修复偶发 `No artifacts named "github-pages"`。

---

## 3. 文件清单

| 文件 | 作用 | 备注 |
|---|---|---|
| `index.html` | 全部 UI + 样式 + 游戏逻辑 + 在线逻辑 | 单文件，258 KB，3465 行；改前先备份/用 git diff |
| `supabase.js` | Supabase JS SDK 打包产物（约 223 KB） | 不要手改；升级 SDK 时整体替换 |
| `manifest.webmanifest` | PWA 清单 | 名称、图标、主题色 |
| `sw.js` | Service Worker | 目前几乎为空（不缓存），改缓存策略时注意版本号 |
| `icons/` | 应用图标与 11 个项目图标 | 原有 7 个 + `proj-math.svg` / `proj-maze.svg` / `proj-pattern.svg` / `proj-stroop.svg`；后 4 个已同时内联为 data URI，旧 APK 断网/备用源也能显示 |
| `*-icon-options/` | 本地图标候选草稿 | 已在 `.gitignore` 排除，不参与部署 |
| `.github/workflows/deploy.yml` | 生产 Actions 部署 | 测试仓库已删除该文件 |
| `README.md` | 极简说明 | 可补充链接到本文件 |
| `HANDOFF.md` | 本交接文档 | 新增 |
| `NEXT_TASKS.md` | 待办清单与验收标准 | 新增 |
| `HOT_UPDATE.md` | APK 在线热更新说明（1.1.6 起；1.1.4 为旧壳） | 新增 |

项目外层（`<项目目录>/`）还有：

- `多巴胺脑力锻炼营.apk`：已打包的 Android WebView 壳（`android-apk-build/` 生成）。
- `android-apk-build/`：APK 构建脚本与暂存目录（`build_bt.sh`、`.stage_bt/`、`dist_bt/`）。
- `app-store/`：应用介绍、隐私政策、截图、商店图标。
- `health_check.sh` / `health.log`：线上健康检查脚本与日志。
- `sudoku-pwa-test/`：独立数独项目，**与主项目分开维护**。

APK **1.1.6** 的 `assets/index.html` 为 257861 字节（含铁人八项/无彩色点版本）；1.1.6 起主通道改为 GitHub Pages，网页更新自动生效。1.1.4 及以前需安装 1.1.6。

---

## 4. 页面与代码映射

所有页面都是 `<section class="screen">`，通过 `show(id)` 切换（`index.html:1184`）。

| 玩法 | section id | 核心 JS（行号基于当前版本） | 状态对象 |
|---|---|---|---|
| 首页/入口 | `hub` | `updateHub()` `index.html:2558` | `stt`、`OL` |
| 滑块归位 二级菜单 | `detail` | — | — |
| 滑块归位 练习选盘 | `practice` | `practiceSize` `index.html:1325` | — |
| 滑块归位 对局 | `play` | `startPlay:1211`、`renderBoard:1222`、`tryMove:1244`、`slideByDir:1270`、`finish:1294` | `S` |
| 记忆配对 | `memdetail` / `mempractice` / `memplay` / `mempk` / `memtutorial` | `memStart:1420`、`flipMem:1447` | `M` |
| 图形连连看 | `linkdetail` / `linkpractice` / `linkplay` / `linkpk` / `linktutorial` | `linkStart:1538`、`linkConnect` | `L` |
| 舒尔特方格 | `schdetail` / `schpractice` / `schplay` / `schpk` / `schtutorial` | `schStart`、`schDeck` | `C` |
| 快闪记忆 | `fldetail` / `flplay` / `flpk` / `fltutorial` | `FL_LEVELS:1850`、`flStart:1857`、`buildFlPad:1862`、`flShowQuestion:1871`、`flCheck:1895` | `F` |
| 数字合成（2048 类） | `mgdetail` / `mgpractice` / `mgplay` / `mgpk` / `mgtutorial` | `mgStart`、`mgMove`（触摸手势 `index.html:2077` 起） | `D` |
| 数独 | `sddetail` / `sdpractice` / `sdplay` / `sdpk` / `sdtutorial` | `sdStart`、`sdGen:2071`、`sdInput` | `SD` |
| 新游戏（速算/迷宫/找规律/色词） | `ngdetail` / `ngpractice` / `ngpk` / `ngplay` / `ngtutorial` | `NG_CFG:2762`、`ngStart:2949`、`ngRender:2903`、`ngSaveData:3051`、`ngPkOpen:3070` | `NG`（子对象 math/maze/pattern/stroop） |
| 铁人三项/五项/八项 | `tri` / `triplay` | `openTri:2695`、`ironBegin:2710`、`ironEventDone:2736`、`ironFinish:2743` | `IRON` |
| 在线 PK 选择 | `online` | `openOnline:2387`、`ONLINE_CFG` | `onlineProj` / `onlineVal` |
| 在线大厅/PK | `online` 及各 `*pk` | Presence/Broadcast `index.html:2538-2701` | `stt` / `OL` |

调试接口：`window.__BT`（`index.html:3166`），可直接在控制台调用 `__BT.startPlay(...)`、`__BT.flStart(...)`、`__BT.mgMove(...)`、`__BT.ngStart('math','easy',123)` 等做快速验证。

---

## 5. 在线能力现状（重要）

- Supabase 项目 URL / publishable key 内联在 `index.html:2541` 的 `CFG`。**不要把 key 复制到文档或提交信息里**，改配置只改这一处。
- 已真正联网的部分：
  - 首页「当前在线 N 人」：Supabase Presence，频道 `bt-hub`，`updateHub()` `index.html:2558`。
  - 接受/拒绝 PK、铁人三项/五项/八项的在线邀请与成绩广播：`index.html:2564` 起。
- **未真正联网的部分**：各小游戏的「在线 PK」目前只是本地同盘/同题挑战码（`H1-...` / `M1-...` / `F1-...` 等编码），`online` 页面文案也写明「接入后端后开放」。
- Supabase 仍无持久化业务表；「今日/累计人数」改用外部计数服务 abacus（见第 10 节），不写用户身份信息。

---

## 6. 当前状态

- 最新已发布 commit：`f6d4c81`（内容 `42d0a8b`）；4 个新游戏固定题量 + PK/在线 PK 已推送生产 / 测试 / Gitee。
- GitHub Actions 已修复偶发 `No artifacts named "github-pages"`：上传后轮询 artifact 索引，就绪后等待 5s 再部署，并保留一次部署重试。
- 工作区还有 `?? icon-options/`（本地图标草稿，可忽略）。
- 新游戏的 4 个 SVG 图标在 `icons/proj-{math,maze,pattern,stroop}.svg`；HTML 内已内联 data URI，APK 旧本地包缺文件也能正常显示。
- 2026-12-05 已完成：
  1. 滑块归位支持四向手机滑动 + 位移动画；点击仍保留兼容桌面；
  2. 对局页禁止页面滚动，棋盘/键盘加 `touch-action:none`，闪存页压缩高度适配小屏；
  3. 快闪键盘改为 1-9 / 空位 / 0 / 删除，0 在底部中间；
  4. 快闪最难档 700ms → 800ms；
  5. 首页新增「今日 / 累计」人数（外部计数服务，断网显示缓存/—）。
  6. 新增 4 个游戏：速算冲刺 / 迷宫逃脱 / 找规律 / 色词干扰，共用 `NG` 框架，均支持难度、新手教学、自动存档 + 对局页手动 💾、首页「继续上一局」。
  7. 4 个新游戏全部加入 PK 对战与在线 PK：速算/色词固定 20 题、找规律 12 题，按正确率→用时排名；迷宫同种子比步数→用时。
  8. 速算/找规律题面改成糖果色数字格子；迷宫起点/终点改用兔子/苹果 SVG 图标（告别 emoji 与白底黑字）。
  9. 生产 Actions 偶发 artifact 未索引导致部署失败；已在 workflow 中增加 artifact 就绪轮询 + 部署重试。
  10. 新增铁人八项：`openTri('octa')` 取 8 项，`IRON_PROJECTS` 扩展到 11 项（含 4 个新游戏），`ironStartEvent` 路由到 `ngStart`，`ngFinish` 检测 `IRON.active` 后交回 `ironEventDone`。
  11. 色词干扰选项统一为浅色渐变底、无彩色圆点，选项底色不再与题面颜色相同。
- 数字合成已恢复 ↑←↓→ 4 个按钮，并与滑动、键盘方向键并存：桌面可用鼠标点按钮，手机可滑动。
- 旧会话因 `ProviderError: ... x-auth-token not found` 中断，已归档到 `~/.codearts/kernel/sessions_archive/`。
- 本地验证：18 项浏览器断言全部 PASS（滑动四向、无效方向、键盘布局、0 键、800ms、按钮移除、滚动/`touch-action`、统计元素）。

---

## 7. 已知坑与开发约定

1. **单文件很大**：不要整份读入上下文。用 `grep -n` 定位后按行段 `sed -n 'a,bp'` / 编辑器局部读取。
2. **改 UI 先看 CSS 顶部**：`.screen`（`index.html:23`）、`.board`（`:75`）、`.fl-pad`（`:181`）、`.hub-net`（`:257`）是本次需求的关键样式。
3. **移动端滚动**：菜单页允许纵向滚动；对局页（`#play/#flplay/#mgplay/#sdplay/#linkplay/#memplay/#schplay/#triplay`）已 `overflow:hidden`，棋盘/键盘已加 `touch-action:none`。新增棋盘必须一起加，否则会带动页面。
4. **行号会漂移**：本文行号基于当前工作区 `3465` 行版本；改代码后用 `grep -n` 重新定位。
5. **测试站与生产站共用同一份代码历史**，但仓库独立；不要为了测试站删文件而影响 `origin` 生产仓库。
6. **纯网页改动不需要重发 APK**（1.1.6 起主通道 GitHub Pages，重开 App 即更新）；只有改原生壳/包名/远程地址/本地 assets 才需要 `android-apk-build/build_bt.sh` 重打。
7. **数独独立项目**：`sudoku-pwa-test` 有独立仓库，不要在其中提交多巴胺主项目文件（历史上有一次误放已回滚）。
8. **Pages 偶发 `No artifacts named "github-pages"`**：上传成功但索引有延迟；`deploy.yml` 已加 artifact 轮询 + 一次部署重试，不要删掉 `Wait for pages artifact`。

---

## 8. 新游戏框架（2026-12-05）

- 入口：首页 11 张 `proj-card`，新卡片用 `data-ng="math|maze|pattern|stroop"` 区分；点击进入 `ngdetail`。
- 配置：`NG_CFG` 定义名称/图标/说明/难度/计时方式/教学步骤；`NG.key` 为当前游戏。
- 对局：`ngStart(key,diff,seed)` 初始化并 `show('ngplay')`；`ngRender()` 渲染到 `#ngStage`，`ngHud()` 渲染到底部。
- 规则：
  - `math` 速算冲刺：固定 20 题，答对连击加分（10/20/30/40/50），答错只清空连击；按正确率→用时结算；
  - `stroop` 色词干扰：固定 20 题，点字的颜色而非字义，答错只清空连击；
  - `pattern` 找规律：固定 12 题，等差/倍数/交替/斐波那契/平方，只累计用时；
  - `maze` 迷宫逃脱：DFS 生成，7×7 / 9×9 / 11×11，滑动或方向键，步数 + 计时；同种子可 PK。
- 存档：key 即 `math` / `maze` / `pattern` / `stroop`，schema 仍为 `{v,at,deviceId,data}`；`data` 含 `key,diff,seed,elapsed,state`，RNG 用 `getState/setState` 续接；PK 不存档。
- PK：详情页「PK 对战」进入 `ngpk`，挑战码 `N1-<key>-<diff>-<seed>-<correct>-<wrong>-<time>-<steps>-<nick>`；`ngEncode/ngDecode/ngCompare` 负责发起/加入/排名。
- 在线 PK：`ONLINE_CFG` 增加 4 个新游戏，详情页「在线 PK」→ 统一 `online` 页选难度 → `ngPkOpen` 到 `ngpk`。
- 已接入：`saveActiveGame()`（离开 `ngplay` 自动保存并停表）、`RESUME_DEFS`（含 `noBtn:true`，不重复注入按钮）、`manualSave(NG.key)`、`resumeGame(key)`、首页继续卡片、`window.__BT.NG*` 调试接口。
- 验证：Headless Chrome 于 360px / 390px 视口通过：4 张卡片与 4 个页面、三种题型答对/答错扣时、12 题完赛、迷宫 BFS 通关、存档→离开→继续、11×11 布局不横向溢出、图标 data URI 正常解码。

---

## 9. 接手检查清单

- [x] 阅读 `NEXT_TASKS.md`；T1 的 4 个按钮已确认属于数字合成并已移除。
- [x] 本地验证完成（Headless Chrome，18 项断言全部 PASS）。
- [x] JS 语法自检通过（3 个内联脚本）。
- [ ] 手机/WebView 实测：滑动不滚页、动画不卡、键盘布局正确、统计能显示。
- [ ] 推 `test` 分支验证 → 推 `origin` 生产 → 需要时重新打 APK。
- [x] `NEXT_TASKS.md` 已同步状态。

---

## 10. 2026-12-05 修复记录

| 项 | 实现 |
|---|---|
| T1 | `tryMove()` 加 FLIP 位移动画；新增 `slideByDir()` + `#board` 的 touchstart/touchmove/touchend；数字合成保留 ↑←↓→ 按钮 + 滑动 + 键盘，桌面鼠标可操作 |
| T2 | `html,body` 禁止 overscroll；对局页 `overflow:hidden`；`.play-wrap` 用 flex 填满剩余高度；闪存键盘/舞台紧凑化；棋盘与键盘 `touch-action:none` |
| T3 | `buildFlPad()` 改为 1-9 + 空占位 + 0 + 删除；0 在底部中间，删除在底部右 |
| T4 | `FL_LEVELS` 最后一档 `ms` 改为 800 |
| T5 | 末尾新增统计脚本：abacus 计数；同一设备累计只 +1、同一天今日只 +1；`localStorage` 缓存；失败显示 — |

注意：

- 统计依赖第三方 `abacus.jasoncameron.dev`（CORS 开放）。若该服务不可达，会显示上次缓存或 `—`；要完全自控可改用 `NEXT_TASKS.md` T5 的 Supabase 表 + RPC 方案。
- 网页代码已提交并推送；APK **1.1.6** 已改为 GitHub Pages 主通道（含 Gitee / rawcdn / jsDelivr 固定 commit 备用），详见第 11 节。

---

## 11. APK 在线热更新（1.1.6 起；1.1.4 为旧壳）

详细说明见 `HOT_UPDATE.md`，这里只记关键点：

- 壳源码：`android-apk-build/java/com/pinkyhong/brain/MainActivity.java`（注意不是 sudoku 那份）。
- document URL 用 GitHub Pages：`https://pinkyhong.github.io/brain-training/index.html`，icons / supabase.js 等同源加载。
- 1.1.6 起用 `shouldInterceptRequest` 原生拉 HTML，强制 `text/html`；避免第三方 CDN 分支缓存。
- HTML 首选 GitHub Pages（推送后 10 分钟内生效），失败依次试 Gitee / rawcdn / jsDelivr 固定 `@125e172`。
- **Gitee 国内备用**：Gitee Pages 已于 2024-05 下线，改用现有 `pinkyhong/sudoku-pwa` 仓库的 `brain-training` 分支 raw：
  `https://gitee.com/pinkyhong/sudoku-pwa/raw/brain-training/index.html`。
  壳原生拉 HTML，icons / supabase.js / manifest / sw.js 由 APK 本地 assets 返回，规避 Gitee raw 的 `text/plain`。
- 页面兜底顺序：GitHub Pages → Gitee → rawcdn → jsDelivr 固定 commit → 本地。Gitee 新提交首次访问可能 451，壳会自动重试一次。
- 以后改网页除了 `git push origin master`，还要同步 Gitee：`git push git@gitee.com:pinkyhong/sudoku-pwa.git master:brain-training`。
- 以后改网页：推 `origin master` 即可，朋友重开 App 就是新版；只有改原生壳才需要重发 APK。
- 改 icons / supabase.js / manifest / sw.js 后，可运行 `android-apk-build/purge_jsdelivr.sh` 清 jsDelivr 缓存。
- 模拟器验证日志：`adb logcat -s BrainTraining:I`，正常应出现 `html source=pages`、`intercept ok`、`dom {"t":"多巴胺脑力锻炼营","bt":"object","keys":4,...}`。

---

## 12. 2026-12-06 适配修复（横屏 / 缩放 / 存档）

提交：`85a602f`

- 新增 `@media (orientation:landscape) and (max-height:540px)`：对局页改**左右分栏**
  - 快闪：左题面 / 右键盘；数独：左棋盘 / 右状态+操作+键盘；迷宫：左棋盘 / 右方向键。
  - `#ngplay` 补进 `overflow:hidden` 名单（原来漏了，滑动会带页面滚）。
- 输入框 `font-size` 14px → 16px（iOS Safari 低于 16px 会聚焦自动放大页面）。
- `html,body` 与 buttons/cards 统一 `touch-action:manipulation`，禁双击缩放（iOS 忽略 `user-scalable=no`）。
- `html,body` 加 `-webkit-text-size-adjust:100%;text-size-adjust:100%`。
- 8 个存档函数加进度判断：**没玩过的局不写存档**；历史空档在 `refreshResumeUI()` 里自动清理；手动 💾 用 `force=true` 仍可强制保存。
- `ngStart` 迷宫难度夹取 5–13，非法值回落 9×9（防异常挑战码/旧档白屏）。
- 验证：11 游戏 × 12 视口（320 宽起）对局页零裁切零横向溢出；冒烟 0 JS 报错；存档写入/读回正确。

> 待真机：iOS 手势、软键盘弹起、鸿蒙 WebView；若朋友「字体变大」是系统字体缩放，需在 `MainActivity` 加 `setTextZoom(100)` 并发 1.1.7。

---

## 13. 2026-12-06 发布 + APK 1.1.8（通道修复）

### 网页（已推三通道，commit `0d7e077`）
- 生产 `pinkyhong.github.io/brain-training` ✅ 262190B，md5 `3aed5992…` 与本地一致
- 测试 `pinkyhong.github.io/brain-training-test` ✅（同步时剔除了 `.github/workflows/deploy.yml`，测试仓是分支部署）
- Gitee `sudoku-pwa@brain-training` ✅ 文件已更新

### 发布踩坑（重要）
1. **测试仓会 non-fast-forward**：dev 分支上有大量 `Merge ... into tmp-test` 部署提交。不能 `git push test master`
   直接推，也不能 force（会把生产的 `deploy.yml` 带进测试仓、与分支部署打架）。
   做法：临时分支基于 `test/master` → `git checkout master -- .` → 删掉 `.github` → `git add -u` → commit → `git push test HEAD:master`。
   注意**别用 `git add -A`**，会把本地未跟踪的 `icon-options/` 设计稿一起提交。
2. **`gitee.com/.../raw/...` 已被内容审核稳定拦截**：请求 302 到带 signature 的 `raw.giteeusercontent.com`，
   该链返回 `451 The content may contain violation information`。而**裸域名**（不带 signature）
   `https://raw.giteeusercontent.com/pinkyhong/sudoku-pwa/raw/brain-training/index.html` 直接 200。
   → 1.1.8 起 `GITEE_BASE` 改裸域名。
3. **`rawcdn.githack.com` 返回 175KB 截断旧版**（正常 262KB），`fetchBytes` 只校验标题能过，会把用户带进旧界面 → 整层移除。
4. **jsDelivr 兜底原来固定在 `@125e172`**（很旧），改成 `@master`。

### APK 1.1.8 / versionCode 10
- `setTextZoom(100)`：锁死系统字体缩放，解决「用户调大系统字号 → WebView 整体放大 → 布局溢出」。
- 通道最终顺序：GitHub Pages → Gitee 裸域名 → jsDelivr `@master` → Cloudflare Pages → 本地 assets。
- 签名 SHA-256 `f3e55c7b…bd5f` 与 1.1.6 一致，可直接覆盖安装。
- 产物：`../多巴胺脑力锻炼营.apk`、`../多巴胺脑力锻炼营-1.1.8.apk`。
- 本机无 adb 设备，**真机安装验证待做**。

### 注意
- `android-apk-build/` 不在任何 git 仓库里（工作区根目录无 `.git`），APK 壳源码只有本地一份，建议单独备份。

---

## 14. 2026-12-06 首页统计改双通道（commit `129334f`）

- 原实现：只走第三方 `abacus.jasoncameron.dev`（今日 23 / 累计 101 时可用，0.9s）。
- 现在：**① 优先 Supabase RPC `bt_track_visit` → ② 失败自动回退 abacus → ③ 都失败保留缓存值**。
- 建表脚本：`supabase/bt_visits.sql`（含表、索引、RLS、`security definer` 函数、权限收紧）。
  在 Supabase 控制台 SQL Editor 粘一次即可，**前端无需再改**。
- 已验证（RPC 尚未建表 → 404）：自动回退 abacus，首页正常显示 `今日 24 / 累计 102`，无 JS 报错，`bt_uid`/`bt_stats_cache` 均正常写入。
- 注意：`bt_uid` 是前端随机匿名串，不含个人信息；与 PK 的 `selfId` 是两套，互不影响。
- 建表后累计数会从 1 重新开始，SQL 末尾有可选的「把 abacus 历史数搬过来」的注释语句。
