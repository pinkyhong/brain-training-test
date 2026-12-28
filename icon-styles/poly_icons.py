# -*- coding: utf-8 -*-
"""三角拼图（poly）游戏图标 —— 4 组候选（A~D）

外壳严格对齐 icons/proj-*.svg 的家族契约：
  viewBox 0 0 100 100 / 底板 rx=28 白→浅紫渐变 / 2.5px #E1CEF7 描边 /
  左上 cx=24 cy=22 r=15 淡黄高光 / feDropShadow dy=3 std=3 #4D2E72 .20
主体只用品牌四色：紫 #9B5DE5/#C9A3F3、粉 #FF6B9D/#FFC2DB、青 #4ECDC4/#A7F3E4、黄 #FF9F1C/#FFE08A

用法：
    python3 icon-styles/poly_icons.py            # 生成 4 个 SVG + 对比页
"""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'poly-options')

PURPLE, PURPLE_L = '#9B5DE5', '#C9A3F3'
PINK, PINK_L = '#FF6B9D', '#FFC2DB'
TEAL, TEAL_L = '#4ECDC4', '#A7F3E4'
YELLOW, YELLOW_L = '#FF9F1C', '#FFE08A'

HEAD = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<linearGradient id="gA0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F5EEFC"/></linearGradient>
<filter id="fA0" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#4D2E72" flood-opacity=".20"/></filter>
</defs>
<rect x="2" y="2" width="96" height="96" rx="28" fill="url(#gA0)"/>
<rect x="2" y="2" width="96" height="96" rx="28" fill="none" stroke="#E1CEF7" stroke-width="2.5"/>
<circle cx="24" cy="22" r="15" fill="#FFC93C" opacity=".15"/>
<g filter="url(#fA0)">
'''

TAIL = '''</g>
</svg>
'''


def wrap(body):
    return HEAD + body + TAIL


def tri(p1, p2, p3, fill, sw=4.5):
    pts = '%s %s %s' % (
        '%.1f,%.1f' % p1, '%.1f,%.1f' % p2, '%.1f,%.1f' % p3)
    return ('<polygon points="%s" fill="%s" stroke="#FFFFFF" stroke-width="%s" '
            'paint-order="stroke" stroke-linejoin="round"/>' % (pts, fill, sw))


# ---------------------------------------------------------------- A 三色大三角
def a_big_tri():
    top = (50, 16); left = (16, 78); right = (84, 78)
    ml = (33, 47); mr = (67, 47); mb = (50, 78)
    return wrap(
        tri(top, ml, mr, PURPLE) +
        tri(ml, left, mb, PINK) +
        tri(mr, mb, right, TEAL) +
        tri(ml, mr, mb, YELLOW, 4.2)
    )


# ---------------------------------------------------------------- B 六边形拼盘
def b_hex():
    import math
    cx, cy, r = 50, 51, 31
    verts = []
    for k in range(6):
        a = math.radians(60 * k - 90)
        verts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    cols = [PURPLE, PINK, TEAL, YELLOW, PINK_L, TEAL_L]
    body = ''
    for k in range(6):
        body += tri((cx, cy), verts[k], verts[(k + 1) % 6], cols[k], 4.2)
    return wrap(body)


# ---------------------------------------------------------------- C 拼块 + 旋转箭头
def c_rotate():
    # 一块紫色拼块（两个小三角拼成菱形）+ 旋转圆弧箭头
    body = (
        tri((44, 30), (26, 62), (62, 62), PURPLE, 4.5) +
        tri((44, 30), (62, 62), (44, 74), PURPLE_L, 4.5) +
        # 旋转圆弧（青）
        '<path d="M30,26 A30,30 0 0 1 76,36" fill="none" stroke="%s" stroke-width="6" stroke-linecap="round"/>' % TEAL +
        '<path d="M78,22 L79,40 L62,35 Z" fill="%s" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke"/>' % TEAL +
        # 黄色小三角点缀
        tri((70, 66), (82, 66), (76, 56), YELLOW, 3.4)
    )
    return wrap(body)


# ---------------------------------------------------------------- D 错位拼块
def d_pieces():
    # 三块三角形错位叠放：粉（左下）、青（右下）、黄（上），白描边分隔
    body = (
        tri((26, 72), (54, 72), (40, 48), PINK, 4.5) +
        tri((46, 72), (74, 72), (60, 48), TEAL, 4.5) +
        tri((38, 46), (64, 46), (51, 22), YELLOW, 4.5) +
        tri((44, 60), (58, 60), (51, 70), PURPLE, 3.6)
    )
    return wrap(body)


ITEMS = [
    ('a', 'A · 三色大三角', '四个小三角拼成一个大三角，最直白地表达「三角拼图」；中心黄块做视觉锚点', a_big_tri),
    ('b', 'B · 六边形拼盘', '六个彩色三角围成一圈，对应简单/困难关的六边形盘面，缩到 32px 仍像一朵彩色花', b_hex),
    ('c', 'C · 拼块 + 旋转箭头', '一块拼图加青色旋转箭头，直接说明「拼块可以转」，动感最强', c_rotate),
    ('d', 'D · 错位拼块', '三块三角错位堆叠成塔，像散落在托盘里的拼块，层次感更强', d_pieces),
]

PICK_HTML = '''<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>三角拼图 · 图标 4 组候选</title>
<style>
  *{box-sizing:border-box;}
  body{margin:0;padding:26px 20px 60px;background:#F7F4FD;
    font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#2E2049;}
  h1{font-size:19px;margin:0 0 4px;letter-spacing:.3px;}
  .sub{font-size:12.5px;color:#7A6C93;margin:0 0 22px;line-height:1.6;}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(268px,1fr));gap:16px;}
  .card{background:#fff;border-radius:20px;padding:18px 16px 14px;
    box-shadow:0 8px 22px rgba(90,70,140,.09);display:flex;flex-direction:column;align-items:center;}
  .big{width:126px;height:126px;}
  .row{display:flex;align-items:flex-end;gap:22px;margin-top:14px;}
  .sz{display:flex;flex-direction:column;align-items:center;gap:5px;}
  .sz img{display:block;}
  .sz i{font-style:normal;font-size:10.5px;color:#9A8DB3;letter-spacing:.4px;}
  .name{font-size:13.5px;font-weight:800;margin:15px 0 5px;color:#4B3A70;}
  .desc{font-size:11.5px;line-height:1.55;color:#7A6C93;text-align:center;min-height:52px;}
  .key{font-size:10.5px;font-weight:800;color:#B9A9D6;letter-spacing:1px;margin-top:2px;}
  .scene{margin-top:30px;background:#fff;border-radius:20px;padding:20px 18px;
    box-shadow:0 8px 22px rgba(90,70,140,.09);}
  .scene h2{font-size:13.5px;margin:0 0 3px;color:#4B3A70;}
  .scene p{font-size:11.5px;color:#7A6C93;margin:0 0 16px;}
  .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;max-width:560px;}
  .pcard{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:16px;
    background:linear-gradient(160deg,#FFFAFD,#F3EDFF);box-shadow:0 6px 14px rgba(90,70,140,.10);}
  .pcard img{width:46px;height:46px;flex:0 0 auto;}
  .pcard b{display:block;font-size:12.5px;color:#4B3A70;}
  .pcard span{font-size:10.5px;color:#7A6C93;}
</style>
</head>
<body>
  <h1>「三角拼图」游戏图标 · 4 组候选</h1>
  <p class="sub">
    外壳与首页游戏图标同族（rx=28 底板 / 白→浅紫渐变 / 2.5px 描边 / 左上淡黄高光 / 同款投影），
    主体只用品牌四色。<b>46px 与 32px 才是实际使用尺寸，先看这两个糊不糊。</b>
  </p>
  <div class="grid" id="grid"></div>
  <div class="scene">
    <h2>实际场景：放进首页游戏卡片</h2>
    <p>卡片里图标显示为 46px，下面是四组候选并排的效果。</p>
    <div class="cards" id="cards"></div>
  </div>
<script>
const ITEMS = __ITEMS__;
const grid = document.getElementById('grid');
ITEMS.forEach(([k, name, desc]) => {
  const d = document.createElement('div');
  d.className = 'card';
  d.innerHTML =
    `<img class="big" src="${k}.svg" alt="">` +
    `<div class="row">
       <div class="sz"><img src="${k}.svg" width="46" height="46" alt=""><i>46px</i></div>
       <div class="sz"><img src="${k}.svg" width="32" height="32" alt=""><i>32px</i></div>
       <div class="sz"><img src="${k}.svg" width="24" height="24" alt=""><i>24px</i></div>
     </div>` +
    `<div class="name">${name}</div><div class="desc">${desc}</div>` +
    `<div class="key">候选 ${k.toUpperCase()}</div>`;
  grid.appendChild(d);
});
const cards = document.getElementById('cards');
ITEMS.forEach(([k, name]) => {
  const d = document.createElement('div');
  d.className = 'pcard';
  d.innerHTML = `<img src="${k}.svg" alt=""><div><b>${name.split(' · ')[1]}</b><span>候选 ${k.toUpperCase()}</span></div>`;
  cards.appendChild(d);
});
</script>
</body>
</html>
'''


def main():
    os.makedirs(OUT, exist_ok=True)
    for key, name, desc, fn in ITEMS:
        svg = fn()
        open(os.path.join(OUT, key + '.svg'), 'w', encoding='utf-8').write(svg)
    import json
    items = [[k, n, d] for k, n, d, _ in ITEMS]
    html = PICK_HTML.replace('__ITEMS__', json.dumps(items, ensure_ascii=False))
    open(os.path.join(OUT, 'pick.html'), 'w', encoding='utf-8').write(html)
    print('已生成', len(ITEMS), '个候选 →', OUT)


if __name__ == '__main__':
    main()
