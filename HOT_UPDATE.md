# 在线热更新说明（APK 1.2.1 起；1.1.4 为旧壳）

## 结论

从 **1.1.4** 开始 APK 是 WebView 壳；**1.1.6** 起主通道改为 GitHub Pages，解决 jsDelivr `@master` 分支缓存导致新网页不生效的问题；**1.1.8** 修了三处通道隐患（见下）；**1.2.0** 换整套图标并把内置页面升到四语言；**1.2.1** 让桌面应用名也跟着系统语言走。

- 启动时优先加载线上网页；
- 以后改网页只要推 GitHub（并同步 Gitee 备用分支），朋友**重开 App 就是新版**，不需要再发 APK；
- 只有改原生壳（`MainActivity.java`、权限、图标、应用名、包名、远程地址）才需要重新打 APK。

### 1.2.1 应用名多语言（2026-12-06）

| 系统语言 | 桌面显示名 |
|---|---|
| 简体中文（默认） | 多巴胺脑力锻炼营 |
| English | Dopamine Brain Gym |
| 日本語 | ドーパミン脳トレ道場 |
| 繁體中文（台湾 / 香港） | 多巴胺腦力鍛鍊營 |

- 资源目录：`res/values/`（默认简中）、`values-en/`、`values-ja/`、`values-zh-rTW/`、`values-zh-rHK/`。
- **顺手修掉一个坑**：`build_bt.sh` 原来会用 `$APP` 变量**重写** `res/values/strings.xml`，导致改了资源文件却不生效（源文件里长期留着旧名「数独小宇宙」）。现在删掉这段，资源文件即真理，改名只改 `res/values*/strings.xml`。
- 与网页一致：应用名和页面内语言都跟随系统语言，两者取的名字相同（对应 `manifest.{en,ja,zh-Hant}.webmanifest`）。

### 1.2.0 壳更新（2026-12-06）

| 项目 | 1.1.9 及以前 | 1.2.0 |
|---|---|---|
| 启动图标 | 旧的四宫格图（满版浅紫底，无自适应层） | P1「奶油底 + 粉脑」，并提供 adaptive 分层 |
| 内置兜底页 | 中文单语 | 简中 / 繁中 / 英 / 日，跟随系统语言 |
| 安装包体积 | 933 KB | 342 KB |

- 图标走 `mipmap-anydpi-v26/ic_launcher.xml`（纯色底 + 透明前景层）：Android 8+ 由系统套圆形/圆角遮罩，不会像带透明圆角的图那样「小方块套大遮罩」露白边；Android 7 及以下回退到 `mipmap-*/ic_launcher.png` 满版方形图。
- 内置页仍是**最后一道兜底**（前面依次是 GitHub Pages → Gitee → jsDelivr → Cloudflare），只有全挂或断网才会用到它，所以也一并升到四语言。
- 体积下降是因为 assets 只打包页面真正引用的图标：整份 `icons/` 里的 512/1024 大图 WebView 一个都用不到，之前白占约 1MB。
- **换过图标的版本必须重装，覆盖安装即可**（keystore 未变，`SHA-1 4A:3D:F4:2F…`，不会提示签名冲突）。

### 1.1.8 原生壳修复（2026-12-06）

| 问题 | 现象 | 修法 |
|---|---|---|
| Gitee 备用链失效 | `gitee.com/.../raw/...` 会 302 到带 signature 的地址，该链被内容审核拦成 **451**，国内备用等于没有 | 改用裸域名 `raw.giteeusercontent.com`（实测 200，1.0~1.3s） |
| jsDelivr 兜底是旧版 | 固定 `@125e172` commit，落到这一层拿到的是旧游戏界面 | 改成 `@master`，跟随最新 |
| githack 层有害 | `rawcdn.githack.com` 返回 **175KB 截断旧版**，但校验只查标题能通过，用户会进旧界面 | 整层移除 |
| 系统字体缩放 | 用户把 Android 系统字号调大时，WebView 整体放大导致布局溢出、键盘被裁 | `settings.setTextZoom(100)` 锁死 |

> **2026-12-06 网页更新**：手机横屏对局页改左右分栏（快闪/数独/迷宫不再被裁）、输入框 16px 防 iOS 聚焦放大、`touch-action:manipulation` 禁双击缩放、`text-size-adjust` 防安卓字体增强、空存档不再污染「继续上一局」、迷宫难度参数容错。网页改动已推三通道，**无需重发 APK**；但要让旧壳自动切到可用备用源，需装 **1.1.8**。

> **2026-12-05 网页更新**：新增速算冲刺 / 迷宫逃脱 / 找规律 / 色词干扰 4 个游戏，并全部接入 PK / 在线 PK；速算与色词固定 20 题、找规律 12 题；题面改糖果数字格子，迷宫改用兔子/苹果图标；新增铁人八项，色词选项统一浅色底、无彩色点。1.1.4 及以前的 APK 需安装本次 **1.1.6**；之后网页更新会自动生效。

## 启动顺序

1. **主通道（GitHub Pages）**
   - document URL：`https://pinkyhong.github.io/brain-training/index.html`
   - HTML 内容：原生请求 Pages 首页（带 `?v=` 参数），推送后 10 分钟内自动更新
   - icons / `supabase.js` / manifest：同源走 GitHub Pages
2. **Gitee 国内备用**
   - document URL：`https://raw.giteeusercontent.com/pinkyhong/sudoku-pwa/raw/brain-training/index.html`
   - HTML 内容：原生请求 Gitee raw 裸域名（Gitee 返回 `text/plain`，壳强制按 `text/html` 渲染）
   - icons / `supabase.js` / manifest / sw.js：**由 APK 内置 assets 直接返回**，不依赖 Gitee 的 MIME
   - ⚠️ 不要用 `gitee.com/.../raw/...`：它会 302 到带 signature 的地址，那条链被内容审核拦成 451
3. **jsDelivr `@master` / Cloudflare Pages**：jsDelivr 跟随 master 第三，`brain-training-cn.pages.dev` 最后兜底
   （原第三层 `rawcdn.githack.com` 已移除：实测返回 175KB 截断旧版）
4. **本地兜底**：`file:///android_asset/index.html`（断网可用）

## 关于 Gitee

- **Gitee Pages 已于 2024 年 5 月下线**，官方暂无恢复计划，不能再用它做静态网站托管。
- 这里的 Gitee 备用**不是 Gitee Pages**，而是：
  - 把 `brain-training` 仓库的 `master` 推到你已有的 `pinkyhong/sudoku-pwa` 仓库的 `brain-training` 分支；
  - App 用原生请求读取该分支的 `index.html`（Gitee raw）；
  - 其余资源用 APK 本地包，规避 Gitee raw 把 JS/HTML 返回成 `text/plain` 的问题。
- 新提交首次访问偶尔会返回 `451 The content may contain violation information`（Gitee 内容扫描），壳会自动重试一次；仍失败则继续走 jsDelivr / Cloudflare Pages / 本地。
- **2026-12-06 实测**：`gitee.com/.../raw/` 入口对 `index.html` 已稳定返回「302 → 带 signature 地址 → 451」，不是首次扫描的偶发现象；而裸域名 `raw.giteeusercontent.com/pinkyhong/sudoku-pwa/raw/brain-training/index.html` 直接 200 且内容与本地 md5 一致。所以 1.1.8 起统一走裸域名。
- 若哪天裸域名也被拦，可在 Gitee 网页端把该分支改名为 `brain-training2` 重新推一份（同内容新仓库路径通常能绕过扫描缓存），再改壳里的常量。

## 以后怎么更新

```bash
cd <项目目录>/brain-training
# 改 index.html / 图标 / supabase.js ...

git add -A
git -c user.email=dev@local -c user.name=dev commit -m "feat: ..."

# 1) 推 GitHub 生产
git push origin master

# 2) 同步 Gitee 国内备用分支（必须做，否则备用源停留在旧版）
git push git@gitee.com:pinkyhong/sudoku-pwa.git master:brain-training

# 3) 如果改了 icons / supabase.js / manifest / sw.js，清一下 jsDelivr 缓存
../android-apk-build/purge_jsdelivr.sh
```

朋友端：**完全退出 App 再打开**即可；主通道走 GitHub Pages（带 `?v=` 时间桶，10 分钟内自动更新）。

## 什么时候还要发 APK

只有以下改动需要重新打包并让朋友覆盖安装：

- `android-apk-build/java/com/pinkyhong/brain/MainActivity.java`
- `AndroidManifest.xml` / 权限
- 应用图标、应用名、包名
- 远程地址常量
- APK 内置的 `assets/icons` / `assets/supabase.js`（如果 Gitee 备用源要用到新版资源）

网页、样式、游戏逻辑等都不需要。

## 如果希望更稳的国内托管

当前 Gitee raw 是零成本备用，但属于“借用 raw 文件”，不是正式静态托管。要更稳可以：

- 腾讯云 EdgeOne Pages / 腾讯云 COS / 阿里云 OSS / 华为云 OBS：开静态网站托管 + HTTPS，把 `PRIMARY` / `GITEE_HTML` 替换成桶域名；
- 这些需要你的云账号，配一次即可；之后仍然只更新网页，不用发 APK。

## Cloudflare Pages 怎么更新

项目 `brain-training-cn`（域名 `brain-training-cn.pages.dev`）本机**没有凭据**，两条路：

**A. 手动上传（不需要 Token，最省事）**

```bash
./deploy_cf.sh        # 只生成 ../brain-training-cf-upload.zip，index.html 在 zip 根目录
```

然后 Dashboard → Workers & Pages → `brain-training-cn` → Create deployment → Upload assets → 拖入 zip → Deploy。

**B. 脚本自动（配一次 Token，以后一条命令）**

1. Dashboard → 右上角头像 → My Profile → API Tokens → Create Token，
   用 "Edit Cloudflare Workers" 模板最省事；自定义则需要 `Account → Cloudflare Pages → Edit`；
2. 之后：

```bash
CLOUDFLARE_API_TOKEN=xxxxx ./deploy_cf.sh
```

脚本会自动查 account id、调 wrangler 上传，最后打印 md5 供核对（`md5 -q index.html` 对比）。

> **先看一眼有没有 Git 集成**：Dashboard → 项目 → Settings → Build。如果当初绑了 GitHub 仓库，
> 直接点 "Retry deployment" 拉最新 commit 就行，上面两条都不需要。
> 限制：免费版单次上传 25MB / 20000 文件；本站 49 文件 1.3MB（zip 860KB），远低于上限。

## 打包命令

```bash
cd <项目目录>/android-apk-build
./build_bt.sh
# 输出：dist_bt/多巴胺脑力锻炼营.apk
```

当前交付：

- `多巴胺脑力锻炼营.apk`（**1.2.1**，versionCode 13，主通道 GitHub Pages，Gitee 裸域名 / jsDelivr `@master` / Cloudflare Pages 备用，已锁 `setTextZoom(100)`）
- 以下为历史版本，仅作回滚参考（1.1.6 及以前的备用通道有缺陷，不要用）：
- `多巴胺脑力锻炼营-1.1.8.apk`（同名版本副本）
- `多巴胺脑力锻炼营-1.1.6.apk` / `多巴胺脑力锻炼营-1.1.5.apk`（旧版，备用通道有缺陷）
- `多巴胺脑力锻炼营-1.1.4.apk`（旧版）
- `多巴胺脑力锻炼营-1.1.3.apk` / `多巴胺脑力锻炼营-1.1.2.apk` / `多巴胺脑力锻炼营-1.1.1.apk` / `多巴胺脑力锻炼营-1.1.0.apk`（旧版）
- `多巴胺脑力锻炼营.1.0.0.apk`（旧版备份）

> 签名证书 SHA-256 全程一致（`f3e55c7b…bd5f`），可直接覆盖安装，无需卸载。

## 验证

```bash
adb install -r 多巴胺脑力锻炼营.apk
adb shell am start -n com.pinkyhong.brain/.MainActivity
adb logcat -s BrainTraining:I
```

正常主通道日志：

```text
html source=pages
intercept ok, html bytes=262190
dom {"t":"多巴胺脑力锻炼营","bt":"object","sup":"object","ico":192,"keys":4,...}
```

强制 Gitee 备用（调试）：

```bash
adb shell am start -n com.pinkyhong.brain/.MainActivity --ez force_gitee true
```

应看到：

```text
debug force gitee
gitee html ok, bytes=262190
page finished: https://raw.giteeusercontent.com/pinkyhong/sudoku-pwa/raw/brain-training/index.html
dom {"t":"多巴胺脑力锻炼营","bt":"object","sup":"object","ico":192,"keys":4,...}
```

断网：`primary html failed` → `gitee html failed` → `fallback to local`，最终仍能打开本地页面。

## 风险说明

- jsDelivr / Gitee raw / Cloudflare Pages 都是第三方通道，可能限流或临时不可达；代码里已有 GitHub Pages / 本地兜底。
- jsDelivr 对 `@master` 有约 12 小时分支缓存，发版后立即落到这一层可能仍拿到上一版；它只是第三优先，可接受。
- Gitee 内容扫描可能对新提交短暂返回 451；`gitee.com/.../raw/` 入口已被稳定拦截，**1.1.8 起改用裸域名** `raw.giteeusercontent.com`。
- 远程页面来自你自己的仓库；请保护好 GitHub / Gitee 账号，避免仓库被改。
- 第三方 CDN 只拿到公开网页文件，不接触用户数据；在线功能仍走 Supabase。