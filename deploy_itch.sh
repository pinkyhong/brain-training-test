#!/bin/bash
# 打 itch.io 上架包：单机模式（不连 Supabase）、ZIP 根目录直接是 index.html。
#
# 为什么单独出一个包而不是复用网页：
#   1. itch 用 iframe 托管，第三方 localStorage / WebSocket 可能被拦，
#      在线入口露出来就是"假在线"，必须整块隐藏（ITCH=true 写死，不靠 URL 参数）。
#   2. itch 包里没有 APK 壳，App 版本行/更新按钮没有意义。
#   3. ZIP 必须是"根目录就有 index.html"，不能多一层文件夹。
#
# 用法：
#   ./deploy_itch.sh            # 打包到 ~/Downloads/brain-training-itch.zip
#   ./deploy_itch.sh --keep     # 额外保留 dist_itch/ 便于本地起服务预览
set -e
cd "$(dirname "$0")"

SRC="$(pwd)"
OUT_DIR="$SRC/dist_itch"
ZIP_OUT="$HOME/Downloads/brain-training-itch.zip"
KEEP=0
[ "$1" = "--keep" ] && KEEP=1

echo "→ 清理旧产物"
rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR/icons"

echo "→ 拷贝网页与资源"
cp "$SRC/index.html" "$OUT_DIR/index.html"
# supabase.js（222KB）不拷：itch 包 ITCH=true，BT_RT.init() 第一行就 return，
# 统计与版本清单两段也都提前 return，SDK 永远不会被用到。留着纯属白等首屏。

# 图标只带 index.html 里真正引用到的（27 个 SVG + 8 个 PNG 里有 66 个是给
# PWA / 各尺寸 favicon / 历史方案留的，itch 包里全是死重）
grep -o 'icons/[A-Za-z0-9._-]*\.\(svg\|png\)' "$SRC/index.html" | sort -u > /tmp/_itch_refs.txt
MISS=0
while read -r rel; do
  if [ -f "$SRC/$rel" ]; then
    cp "$SRC/$rel" "$OUT_DIR/$rel"
  else
    echo "  ⚠ 引用了但文件不存在：$rel"; MISS=$((MISS+1))
  fi
done < /tmp/_itch_refs.txt
echo "   图标引用 $(wc -l < /tmp/_itch_refs.txt | tr -d ' ') 个，缺失 $MISS 个"

echo "→ 写入 itch 单机模式标记"
python3 - "$OUT_DIR/index.html" << 'PY'
import re, sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
pat = re.compile(r"var ITCH=/\^\(\?:\^\|\[\?&\]\)itch=1.*?\.test\(location\.search\);")
m = pat.search(s)
if not m:
    # 兜底：直接按变量名定位到行尾
    m = re.search(r"var ITCH=.*?;", s)
if not m:
    print("✗ 找不到 ITCH 开关，index.html 结构变了？"); sys.exit(1)
s = s[:m.start()] + "var ITCH=true; /* itch build: 单机模式，在线功能全部关闭 */" + s[m.end():]
# itch 是 iframe 托管，PWA manifest 无意义且会 404 它的图标，直接摘掉
s = re.sub(r"\s*<link[^>]*rel=\"manifest\"[^>]*>", "", s)
# Supabase SDK 摘掉（见上方不拷贝的说明）。configured() 已判 window.supabase 存在，
# init() 又在 ITCH 时提前 return，摘掉不会抛错。
# 标签属性会变（比如加了 defer），别按字面串匹配
s2 = re.sub(r"<script[^>]*src=\"supabase\.js\"[^>]*></script>",
            "<!-- supabase.js removed in itch build -->", s)
if s2 == s:
    print("✗ 没找到 supabase.js 的 script 标签，index.html 结构变了？"); sys.exit(1)
s = s2
open(p, 'w', encoding='utf-8').write(s)
print("   ITCH=true 已写入，manifest 与 supabase.js 已移除")
PY

echo "→ 校验产物"
grep -q "var ITCH=true" "$OUT_DIR/index.html" || { echo "✗ ITCH 未生效"; exit 1; }
[ -f "$OUT_DIR/index.html" ] || { echo "✗ 缺 index.html"; exit 1; }
SVG_N=$(ls "$OUT_DIR"/icons/*.svg 2>/dev/null | wc -l | tr -d ' ')
PNG_N=$(ls "$OUT_DIR"/icons/*.png 2>/dev/null | wc -l | tr -d ' ')
SIZE=$(du -sh "$OUT_DIR" | cut -f1)
echo "   index.html $(wc -c < "$OUT_DIR/index.html" | tr -d ' ') 字节 · ${SVG_N} SVG + ${PNG_N} PNG · 共 ${SIZE}"

echo "→ 打包 ZIP（根目录即 index.html）"
rm -f "$ZIP_OUT"
cd "$OUT_DIR" && zip -qr "$ZIP_OUT" . -x ".*" -x "__MACOSX/*"
cd "$SRC"
echo "✓ $ZIP_OUT ($(du -h "$ZIP_OUT" | cut -f1))"
echo "  上传：itch.io → Edit game → Uploads → HTML → 勾选「This file will be played in the browser」+「Mobile friendly」"

if [ "$KEEP" = "1" ]; then
  echo "→ 预览：cd $OUT_DIR && python3 -m http.server 8099"
else
  rm -rf "$OUT_DIR"
fi
