# -*- coding: utf-8 -*-
"""
「接受好友挑战」入口图标 · PK 语义方向 · 8 组候选（P1~P8）

用户反馈：剑太抽象、拳头难认。这批换思路——直接画 PK 的语义符号：
字母（VS / PK）、人物对峙、箭头对撞、对撞星、双旗、拳套。

无底板形态：入口按钮本身暖橙底，套白底板是框中框，留白还会把主体挤小。
对比页同时渲染 126 / 46 / 32 / 24px + 按钮内 28px 实景。

主体只取品牌四色：紫 #9B5DE5/#C9A3F3、粉 #FF6B9D/#FFC2DB、青 #4ECDC4/#A7F3E4、黄 #FF9F1C/#FFE08A
"""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pk-options')

PURPLE, PURPLE_L = '#9B5DE5', '#C9A3F3'
PINK, PINK_L = '#FF6B9D', '#FFC2DB'
TEAL, TEAL_L = '#4ECDC4', '#A7F3E4'
YELLOW, YELLOW_L = '#FF9F1C', '#FFE08A'
DEEP = '#5B3A8E'
DEEP_WARM = '#B4620A'

FONT = "font-family=\"'Arial Black','Helvetica Neue',Arial,'PingFang SC',system-ui,sans-serif\""

HEAD = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>
<filter id="fP0" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#4D2E72" flood-opacity=".20"/></filter>
<clipPath id="cP1"><rect x="11" y="11" width="78" height="78" rx="24"/></clipPath>
</defs>
<g filter="url(#fP0)">
'''
TAIL = '''</g>
</svg>
'''


def wrap(body):
    return HEAD + body + TAIL


# ---------------------------------------------------------------- P1 VS 徽章
def p1_vs():
    """圆角方块左粉右紫斜切，白色 VS 压在正中。小尺寸下只剩「白字母 + 双色」，最抗糊。"""
    return wrap(
        '<g clip-path="url(#cP1)">'
        '<rect x="11" y="11" width="78" height="78" fill="%s"/>' % PINK
        + '<polygon points="56,11 89,11 89,89 34,89" fill="%s"/>' % PURPLE
        + '</g>'
        + '<text x="50" y="61" text-anchor="middle" %s font-size="33" font-weight="900" '
        'fill="#FFFFFF" letter-spacing="0.5">VS</text>' % FONT
    )


# ---------------------------------------------------------------- P2 PK 圆章
def p2_pk():
    """紫色圆章 + 白色 PK + 一道粉色斜劈线。比 VS 更贴近中文语境的「PK」。"""
    return wrap(
        '<circle cx="50" cy="50" r="38" fill="%s"/>' % PURPLE
        + '<path d="M74 16 A38 38 0 0 1 84 50 L50 50 Z" fill="%s" opacity=".55"/>' % PURPLE_L
        + '<path d="M18 74 L82 26" stroke="%s" stroke-width="7" stroke-linecap="round" opacity=".9"/>' % PINK
        + '<circle cx="50" cy="50" r="31" fill="none" stroke="#FFFFFF" stroke-width="3" opacity=".55"/>'
        + '<text x="50" y="61" text-anchor="middle" %s font-size="31" font-weight="900" '
        'fill="#FFFFFF" letter-spacing="0.5">PK</text>' % FONT
    )


# ---------------------------------------------------------------- P3 双人对峙
def p3_duel():
    """两个人形左右对峙，中间一道黄闪电。人物符号最容易一眼读懂。"""
    def person(cx, col):
        return ('<circle cx="%s" cy="34" r="10" fill="%s"/>' % (cx, col)
                + '<path d="M%s 76 L%s 66 Q%s 52 %s 52 Q%s 52 %s 66 L%s 76 Z" fill="%s"/>'
                % (cx - 13, cx - 13, cx - 13, cx, cx, cx + 13, cx + 13, col))
    bolt = ('<path d="M55 30 L43 52 L50 52 L46 72 L58 49 L51 49 Z" fill="%s"/>' % YELLOW)
    return wrap(person(26, PINK) + person(74, PURPLE) + bolt)


# ---------------------------------------------------------------- P4 双箭头对撞
def p4_arrows():
    """两个带尾杆的粗箭头对顶，中心四角白星。三角加尾巴才读成箭头，光三角像蝴蝶结。"""
    left = ('<path d="M9 43 H40 V33 L58 50 L40 67 V57 H9 Z" fill="%s"/>' % PINK)
    right = ('<path d="M91 43 H60 V33 L42 50 L60 67 V57 H91 Z" fill="%s"/>' % PURPLE)
    star = '<path d="M50 31 L54 46 L69 50 L54 54 L50 69 L46 54 L31 50 L46 46 Z" fill="#FFFFFF"/>'
    return wrap(left + right + star)


# ---------------------------------------------------------------- P5 交叉双剑
def p5_rings():
    """两个实心圆交叠 + 中心白闪电。两个大色块相遇，28px 下仍然一眼分得开。"""
    return wrap(
        '<circle cx="36" cy="50" r="27" fill="%s"/>' % PINK
        + '<circle cx="64" cy="50" r="27" fill="%s" opacity=".93"/>' % PURPLE
        + '<path d="M54 34 L43 52 L49 52 L46 68 L57 49 L51 49 Z" fill="#FFFFFF"/>'
    )


# ---------------------------------------------------------------- P6 对撞星
def p6_burst():
    """八角爆炸星，左粉右紫，中心白色菱形。动感最强，像「开战」那一瞬。"""
    import math
    pts = []
    for i in range(16):
        r = 44 if i % 2 == 0 else 21
        a = math.pi * 2 * i / 16 - math.pi / 2
        pts.append('%.1f,%.1f' % (50 + r * math.cos(a), 50 + r * math.sin(a)))
    star = ' '.join(pts)
    return wrap(
        '<clipPath id="cP6"><polygon points="%s"/></clipPath>' % star
        + '<g clip-path="url(#cP6)"><rect x="6" y="6" width="50" height="88" fill="%s"/>'
        '<rect x="56" y="6" width="44" height="88" fill="%s"/></g>' % (PINK, PURPLE)
        + '<circle cx="50" cy="50" r="13" fill="#FFFFFF"/>'
        + '<path d="M50 42 L57 50 L50 58 L43 50 Z" fill="%s"/>' % PINK
    )


# ---------------------------------------------------------------- P7 双旗对阵
def p7_flags():
    """青黄两面旗上下错开、朝向相反。阵营感最强，且两块大色块在 24px 都还分得开。"""
    teal = ('<rect x="24" y="16" width="6" height="50" rx="3" fill="%s"/>' % '#2E9B93'
            + '<path d="M30 16 L64 27 L30 38 Z" fill="%s"/>' % TEAL)
    yellow = ('<rect x="70" y="44" width="6" height="46" rx="3" fill="%s"/>' % DEEP_WARM
              + '<path d="M70 44 L36 55 L70 66 Z" fill="%s"/>' % YELLOW)
    return wrap(teal + yellow)


# ---------------------------------------------------------------- P8 拳套对撞
def p8_shield():
    """左粉右紫的双色盾牌 + 白闪电。盾形轮廓在 24px 下依然是个可辨的独立形状。"""
    shape = 'M50 9 L85 22 V49 Q85 74 50 89 Q15 74 15 49 V22 Z'
    return wrap(
        '<clipPath id="cP8"><path d="%s"/></clipPath>' % shape
        + '<g clip-path="url(#cP8)"><rect x="10" y="6" width="40" height="88" fill="%s"/>'
        '<rect x="50" y="6" width="42" height="88" fill="%s"/></g>' % (PINK, PURPLE)
        + '<path d="M53 30 L41 52 L48 52 L45 72 L58 47 L51 47 Z" fill="#FFFFFF"/>'
    )


# ---------------------------------------------------------------- 定稿 4 变体
def final_pk(style):
    """P2 定稿的 4 个精修变体。P2 原版在 28px 下有三个噪点：
    白色内环（0.84px 描边糊成灰边）、粉色斜劈线（压字，且斜杠本身有「禁止」语义）、
    右上角浅紫楔形（小尺寸看不出来，只是脏）。这里逐个去掉/替换后对比。"""
    txt = ('<text x="50" y="64" text-anchor="middle" %s font-size="40" font-weight="900" '
           'fill="#FFFFFF">PK</text>' % FONT)
    base = '<circle cx="50" cy="50" r="40" fill="%s"/>' % PURPLE
    if style == 1:      # 只留纯色圆 + 大字
        body = base + txt
    elif style == 2:    # 加粉斜杠（放在字后）
        body = (base + '<path d="M20 82 L80 18" stroke="%s" stroke-width="8" '
                'stroke-linecap="round"/>' % PINK + txt)
    elif style == 3:    # 加底部粉色弧线（像加速弧）
        body = (base + '<path d="M18 64 A34 34 0 0 0 82 64" fill="none" stroke="%s" '
                'stroke-width="7" stroke-linecap="round"/>' % PINK + txt)
    else:               # 左粉右紫双色圆
        body = ('<g clip-path="url(#cP1)"><circle cx="50" cy="50" r="40" fill="%s"/>'
                '<rect x="50" y="8" width="46" height="84" fill="%s"/></g>' % (PINK, PURPLE) + txt)
    return wrap(body)


ITEMS = [
    ('p1', 'P1 · VS 徽章', '斜切粉紫方块 + 白色 VS，语义最直白', p1_vs()),
    ('p2', 'P2 · PK 圆章', '紫圆章 + 白色 PK + 粉色斜劈线', p2_pk()),
    ('p3', 'P3 · 双人对峙', '两个人形中间一道黄闪电，人物最易读', p3_duel()),
    ('p4', 'P4 · 双箭头对撞', '两个粗箭头对顶 + 撞击白点，最抗缩', p4_arrows()),
    ('p5', 'P5 · 交叠双环', '粉紫两个实心圆交叠 + 中心白闪电，两人相遇', p5_rings()),
    ('p6', 'P6 · 对撞星', '八角爆炸星左粉右紫，开战那一瞬', p6_burst()),
    ('p7', 'P7 · 双旗对阵', '青黄两面旗错开，阵营感最强', p7_flags()),
    ('p8', 'P8 · 双色盾牌', '左粉右紫盾形 + 白闪电，轮廓最完整', p8_shield()),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    for k, name, desc, svg in ITEMS:
        with open(os.path.join(OUT, k + '.svg'), 'w', encoding='utf-8') as f:
            f.write(svg)
    print('写出 %d 个到 %s' % (len(ITEMS), OUT))


if __name__ == '__main__':
    main()
