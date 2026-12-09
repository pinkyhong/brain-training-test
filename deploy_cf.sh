#!/bin/bash
# 把当前网页发布到 Cloudflare Pages（项目默认 brain-training-cn）。
#
# 两种用法：
#   A) 没有 Token：./deploy_cf.sh
#      → 只生成 brain-training-cf-upload.zip，去 Dashboard 拖拽上传
#   B) 有 Token：  CLOUDFLARE_API_TOKEN=xxxx ./deploy_cf.sh
#      → 自动查 account id 并直接部署（wrangler，首次会下载）
#
# Token 怎么建：
#   Cloudflare Dashboard → 右上角头像 → My Profile → API Tokens → Create Token
#   选 "Edit Cloudflare Workers" 模板最简单；自定义则需要
#   Account → Cloudflare Pages → Edit
#
# 可选环境变量：CF_PROJECT（默认 brain-training-cn）、CF_BRANCH（默认 main）
set -euo pipefail
cd "$(dirname "$0")"

PROJECT="${CF_PROJECT:-brain-training-cn}"
BRANCH="${CF_BRANCH:-main}"
DIST="${TMPDIR:-/tmp}/cf_dist_$$"
ZIP="$(cd .. && pwd)/brain-training-cf-upload.zip"

# 0) 取凭据：环境变量 > 本地文件（权限 600，绝不能进 git）> wrangler OAuth
#    首选 `npx wrangler@4 login`（OAuth），详见 docs/开发经验.md 第 4 节
CRED_DIR="$HOME/.config/cloudflare"
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] && [ -f "$CRED_DIR/api_token" ]; then
  CLOUDFLARE_API_TOKEN="$(tr -d '[:space:]' < "$CRED_DIR/api_token")"
  echo "→ 已从 $CRED_DIR/api_token 读取令牌"
fi
if [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ] && [ -f "$CRED_DIR/account_id" ]; then
  CLOUDFLARE_ACCOUNT_ID="$(tr -d '[:space:]' < "$CRED_DIR/account_id")"
  echo "→ 已从 $CRED_DIR/account_id 读取账号 ID"
fi
export CLOUDFLARE_API_TOKEN="${CLOUDFLARE_API_TOKEN:-}"
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-}"

# 1) 组装静态文件：只发运行时需要的，不带开发文档 / 脚本
rm -rf "$DIST"
mkdir -p "$DIST"
for f in index.html supabase.js sw.js manifest.webmanifest CREDITS.md .nojekyll _headers; do
  [ -f "$f" ] && cp "$f" "$DIST/"
done
# 分语言 manifest（运行时按语言切换，缺了 CF 通道的桌面应用名不会跟着变）
for f in manifest.*.webmanifest; do
  [ -f "$f" ] && cp "$f" "$DIST/"
done
cp -R icons "$DIST/"
# 在线更新中转：APK + 版本清单（由 android-apk-build/build_bt.sh 生成）
CF_UP="$(cd .. && pwd)/android-apk-build/cf_update"
for f in version.json brain-training.apk brain-training-legacy.apk; do
  [ -f "$CF_UP/$f" ] && cp "$CF_UP/$f" "$DIST/"
done

COUNT=$(find "$DIST" -type f | wc -l | tr -d ' ')
if command -v md5 >/dev/null 2>&1; then MD5=$(md5 -q "$DIST/index.html"); else MD5=$(md5sum "$DIST/index.html" | cut -d' ' -f1); fi
echo "→ 待发布 $COUNT 个文件，index.html md5 $MD5"

# 2) 凭据判定：API Token 优先；没有就复用 wrangler 的 OAuth 登录态（`wrangler login` 一次即可）
HAS_CRED=0
if [ -n "${CLOUDFLARE_API_TOKEN:-}" ]; then
  HAS_CRED=1
elif npx -y wrangler@4 whoami >/dev/null 2>&1; then
  HAS_CRED=1
  echo "→ 未设 API Token，改用 wrangler OAuth 登录态"
fi

# 3) 两者都没有 → 打包 zip 走手动上传
if [ "$HAS_CRED" = 0 ]; then
  rm -f "$ZIP"
  ( cd "$DIST" && zip -qr "$ZIP" . )
  echo "✓ 已生成 ${ZIP}（$(du -h "$ZIP" | cut -f1)）"
  echo
  echo "手动上传：Dashboard → Workers & Pages → $PROJECT → Create deployment"
  echo "         → Upload assets → 拖入上面这个 zip → Deploy"
  echo
  echo "或者一次性打通自动部署：npx wrangler@4 login"
  rm -rf "$DIST"
  exit 0
fi

# 4) 只有 API Token 才需要自己解析 account id（OAuth 态由 wrangler 内部处理）
if [ -n "${CLOUDFLARE_API_TOKEN:-}" ] && [ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]; then
  echo "→ 查询 account id ..."
  CLOUDFLARE_ACCOUNT_ID=$(curl -s --max-time 20 \
    -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
    "https://api.cloudflare.com/client/v4/accounts" \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);const a=(j.result||[])[0];if(a)console.log(a.id);}catch(e){}})')
  [ -n "${CLOUDFLARE_ACCOUNT_ID:-}" ] || { echo "✗ Token 无效或该账号下没有可用账号"; rm -rf "$DIST"; exit 1; }
  export CLOUDFLARE_ACCOUNT_ID
fi
echo "→ account ${CLOUDFLARE_ACCOUNT_ID:-auto} / project $PROJECT / branch $BRANCH"

npx -y wrangler@4 pages deploy "$DIST" \
  --project-name="$PROJECT" --branch="$BRANCH" --commit-dirty=true

rm -rf "$DIST"
echo
echo "→ 校验线上版本（最多等 90s，Pages 边缘缓存有延迟）"
FOUND=0
# 注意：Pages 对 /index.html 返回 308 → /，所以必须查根路径并带 -L，
# 否则 curl 跟丢重定向会拿到 0 字节（md5 d41d8cd9…），误判成部署没生效。
for i in $(seq 1 18); do
  sleep 5
  curl -sL --max-time 20 "https://$PROJECT.pages.dev/?cb=$RANDOM$i" -o "$DIST.chk"
  if command -v md5 >/dev/null 2>&1; then GOT=$(md5 -q "$DIST.chk"); else GOT=$(md5sum "$DIST.chk" | cut -d' ' -f1); fi
  if [ "$GOT" = "$MD5" ]; then
    echo "✓ 已一致：${GOT}（用时 $((i*5))s）"; FOUND=1; break
  fi
  echo "   [$((i*5))s] ${GOT}"
done
rm -f "$DIST.chk"
if [ "$FOUND" != 1 ]; then
  echo "✗ 未收敛，过几分钟再 curl 一次核对（CDN 缓存）；部署本身可能已成功"
  exit 2
fi
