# -*- coding: utf-8 -*-
"""叠叠消（stack）游戏图标 —— 4 组候选（A~D）

外壳严格对齐 icons/proj-*.svg 的家族契约：
  viewBox 0 0 100 100 / 底板 rx=28 白→浅紫渐变 / 2.5px #E1CEF7 描边 /
  左上 cx=24 cy=22 r=15 淡黄高光 / feDropShadow dy=3 std=3 #4D2E72 .20
主体只用品牌四色：紫 #9B5DE5/#C9A3F3、粉 #FF6B9D/#FFC2DB、青 #4ECDC4/#A7F3E4、黄 #FF9F1C/#FFE08A

用法：
    python3 icon-styles/stack_icons.py            # 生成 4 个 SVG + 对比页
"""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stack-options')

PURPLE, PURPLE_L = '#9B5DE5', '#C9A3F3'
PINK, PINK_L = '#FF6B9D', '#FFC2DB'
TEAL, TEAL_L = '#4ECDC4', '#A7F3E4'
YELLOW, YELLOW_L = '#FF9F1C', '#FFE08A'

HEAD = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<linearGradient id="gS0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F5EEFC"/></linearGradient>
<filter id="fS0" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#4D2E72" flood-opacity=".20"/></filter>
</defs>
<rect x="2" y="2" width="96" height="96" rx="28" fill="url(#gS0)"/>
<rect x="2" y="2" width="96" height="96" rx="28" fill="none" stroke="#E1CEF7" stroke-width="2.5"/>
<circle cx="24" cy="22" r="15" fill="#FFC93C" opacity=".15"/>
<g filter="url(#fS0)">
'''

TAIL = '''</g>
</svg>
'''


def wrap(body):
    return HEAD + body + TAIL


def tile(x, y, s, fill, rx=10, symbol=None, opacity=None, stroke='#FFFFFF', sw=4.0):
    op = '' if opacity is None else ' opacity="%s"' % opacity
    body = ('<rect x="%s" y="%s" width="%s" height="%s" rx="%s" fill="%s" stroke="%s" '
            'stroke-width="%s" paint-order="stroke"%s/>' % (x, y, s, s, rx, fill, stroke, sw, op))
    if symbol == 'star':
        cx, cy, r = x + s / 2.0, y + s / 2.0, s * 0.27
        pts = []
        import math
        for k in range(10):
            a = math.radians(-90 + 36 * k)
            rr = r if k % 2 == 0 else r * 0.45
            pts.append('%.1f,%.1f' % (cx + rr * math.cos(a), cy + rr * math.sin(a)))
        body += '<polygon points="%s" fill="#FFFFFF"/>' % ' '.join(pts)
    elif symbol == 'circle':
        cx, cy, r = x + s / 2.0, y + s / 2.0, s * 0.24
        body += '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#FFFFFF"/>' % (cx, cy, r)
    elif symbol == 'triangle':
        cx, cy, r = x + s / 2.0, y + s / 2.0, s * 0.27
        body += ('<polygon points="%.1f,%.1f %.1f,%.1f %.1f,%.1f" fill="#FFFFFF"/>' %
                 (cx, cy - r, cx + r, cy + r * 0.85, cx - r, cy + r * 0.85))
    elif symbol == 'diamond':
        cx, cy, r = x + s / 2.0, y + s / 2.0, s * 0.27
        body += ('<polygon points="%.1f,%.1f %.1f,%.1f %.1f,%.1f %.1f,%.1f" fill="#FFFFFF"/>' %
                 (cx, cy - r, cx + r, cy, cx, cy + r, cx - r, cy))
    return body


# ---------------------------------------------------------------- A 三块叠塔
def a_stack():
    return wrap(
        tile(16, 46, 40, PURPLE, 11) +
        tile(30, 32, 40, PINK, 11) +
        tile(44, 18, 40, YELLOW, 11, 'star')
    )


# ---------------------------------------------------------------- B 卡槽七格
def b_tray():
    body = (
        # 托盘
        '<rect x="11" y="56" width="78" height="27" rx="10" fill="#EFE7FB" stroke="#D9C6FA" stroke-width="2.5"/>'
    )
    # 5 个槽位，前 3 个已放入同款粉块
    xs = [17, 32, 47, 62, 77]
    for i, x in enumerate(xs):
        if i < 3:
            body += ('<rect x="%d" y="63" width="12" height="13" rx="4" fill="%s"/>'
                     '<circle cx="%d" cy="69.5" r="2.6" fill="#FFFFFF"/>' % (x, PINK, x + 6))
        else:
            body += '<rect x="%d" y="63" width="12" height="13" rx="4" fill="#DED2F2"/>' % x
    # 上方一块待落下的黄块
    body += tile(35, 15, 30, YELLOW, 9, 'star')
    return wrap(body)


# ---------------------------------------------------------------- C 三连消除
def c_match():
    body = (
        tile(13, 38, 25, PINK, 8, 'circle') +
        tile(37.5, 38, 25, PINK, 8, 'circle') +
        tile(62, 38, 25, PINK, 8, 'circle') +
        # 黄色对勾徽章
        '<circle cx="74" cy="27" r="13" fill="%s" stroke="#FFFFFF" stroke-width="3.5" paint-order="stroke"/>' % YELLOW +
        '<path d="M67.5,27.5 L72,32 L80.5,22.5" fill="none" stroke="#FFFFFF" stroke-width="4.2" '
        'stroke-linecap="round" stroke-linejoin="round"/>'
    )
    return wrap(body)


# ---------------------------------------------------------------- D 层叠棋盘
def d_layers():
    body = (
        # 底层（暗一档）
        tile(12, 52, 25, PURPLE_L, 8, 'diamond') +
        tile(37, 52, 25, TEAL_L, 8, 'circle') +
        tile(62, 52, 25, PINK_L, 8, 'triangle') +
        # 顶层错位（亮色）
        tile(24, 31, 25, PINK, 8, 'circle') +
        tile(49, 31, 25, YELLOW, 8, 'star')
    )
    return wrap(body)


ITEMS = [
    ('a', 'A · 三块叠塔', '紫粉黄三块圆角方块斜向叠放，顶层黄块带白色星星，最直观表达「层层叠叠」', a_stack),
    ('b', 'B · 卡槽七格', '下方卡槽里已排进三块同款，上方一块黄块正待落下，一眼看懂「卡槽三消」', b_tray),
    ('c', 'C · 三连消除', '三块相同粉块并排 + 黄色对勾徽章，突出「三个一样就消除」', c_match),
    ('d', 'D · 层叠棋盘', '上下两层错位叠放的彩色方块，浅色底层 + 亮色顶层，还原盘面遮挡关系', d_layers),
]

PICK_HTML = '''<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>叠叠消 · 图标 4 组候选</title>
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
  <h1>「叠叠消」游戏图标 · 4 组候选</h1>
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
