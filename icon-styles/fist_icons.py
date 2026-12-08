# -*- coding: utf-8 -*-
"""
「接受好友挑战」入口图标 · 拳头方向 · 8 组候选（F1~F8）

刻意做成「无底板」形态：入口按钮本身已有暖橙底色，套白底板是框中框。
对比页每套同时渲染 126 / 46 / 32 / 24px + 按钮内 28px 实景，小尺寸糊的直接淘汰。

主体只取品牌四色：紫 #9B5DE5/#C9A3F3、粉 #FF6B9D/#FFC2DB、青 #4ECDC4/#A7F3E4、黄 #FF9F1C/#FFE08A
"""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fist-options')

PURPLE, PURPLE_L = '#9B5DE5', '#C9A3F3'
PINK, PINK_L = '#FF6B9D', '#FFC2DB'
TEAL, TEAL_L = '#4ECDC4', '#A7F3E4'
YELLOW, YELLOW_L = '#FF9F1C', '#FFE08A'
DEEP = '#5B3A8E'          # 指缝/阴影用的深紫
DEEP_WARM = '#B4620A'     # 暖色系的深色版

HEAD = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>
<filter id="fF0" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#4D2E72" flood-opacity=".20"/></filter>
</defs>
<g filter="url(#fF0)">
'''
TAIL = '''</g>
</svg>
'''


def wrap(body):
    return HEAD + body + TAIL


# ---------------------------------------------------------------- 拳头基座
def fist_base(c_body, c_light, c_cuff, thumb=True, cuff=True, scale=1.0):
    """拳头 = 拳体 + 袖口 + 指关节隆起。
    关键在**袖口**：它提供「这是手臂末端」的上下文，没有袖口的色块
    在 28px 下发怎么看都是寿司卷 / 百叶窗 / 方块。"""
    out = ''
    if thumb:
        out += '<circle cx="26" cy="49" r="12" fill="%s"/>' % c_body
    out += '<rect x="27" y="20" width="50" height="46" rx="16" fill="%s"/>' % c_body
    # 三个指关节只露上半，形成拳头上缘的凸起
    for cx in (39, 52, 65):
        out += '<circle cx="%d" cy="21" r="8" fill="%s"/>' % (cx, c_light)
    if cuff:
        out += '<rect x="34" y="62" width="36" height="18" rx="7" fill="%s"/>' % c_cuff
    if scale != 1.0:
        out = '<g transform="translate(50,50) scale(%s) translate(-50,-50)">%s</g>' % (scale, out)
    return out


def f1_upright():
    """正面握拳：拳体 + 三个指关节隆起 + 底部袖口。"""
    return wrap(fist_base(PURPLE, PURPLE_L, '#6B35B8'))


def f2_impact():
    """同一造型 + 左侧三道放射线（画在拇指外侧）。"""
    return wrap(
        '<g stroke="%s" stroke-width="5.5" stroke-linecap="round" opacity=".95">' % PURPLE_L
        + '<line x1="3" y1="31" x2="12" y2="36"/>'
        + '<line x1="1" y1="50" x2="10" y2="50"/>'
        + '<line x1="3" y1="69" x2="12" y2="64"/></g>'
        + fist_base(PURPLE, PURPLE_L, '#6B35B8', scale=.9)
    )


def f3_minimal():
    """去掉拇指，只留拳体 + 指关节 + 袖口。最抗缩。"""
    return wrap(fist_base(PURPLE, PURPLE_L, '#6B35B8', thumb=False))


# ---------------------------------------------------------------- F4 碰拳（两拳对顶）
def f4_bump():
    """两个带袖口的拳头斜向对顶 + 中间撞击星芒。"""
    def one(c, cl, cf, rot, ox):
        inner = ('<rect x="30" y="26" width="40" height="38" rx="14" fill="%s"/>' % c
                 + ''.join('<circle cx="%d" cy="27" r="6.5" fill="%s"/>' % (cx, cl) for cx in (40, 50, 60))
                 + '<rect x="36" y="60" width="28" height="14" rx="6" fill="%s"/>' % cf)
        return '<g transform="rotate(%d 50 50) translate(%d,0)">%s</g>' % (rot, ox, inner)
    spark = '<path d="M50 40 L55 51 L50 58 L45 51 Z" fill="#FFFFFF"/>'
    return wrap(one(TEAL, TEAL_L, '#1F8C84', -14, -14) + one(YELLOW, YELLOW_L, '#C96F06', 14, 14) + spark)


# ---------------------------------------------------------------- F5 砸拳 + 冲击波纹
def f5_slam():
    """拳体在上、下方两道弧线波纹，像一拳砸下去。"""
    return wrap(
        '<g fill="none" stroke="%s" stroke-width="6" stroke-linecap="round">' % PINK
        + '<path d="M16 82 Q50 92 84 82"/>'
        + '<path d="M30 93 Q50 98 70 93" opacity=".55"/></g>'
        + '<rect x="24" y="16" width="52" height="48" rx="17" fill="%s"/>' % PINK
        + '<g stroke="%s" stroke-width="3.2" stroke-linecap="round">' % '#B3305C'
        + '<line x1="40" y1="20" x2="40" y2="42"/>'
        + '<line x1="50" y1="19" x2="50" y2="42"/>'
        + '<line x1="60" y1="20" x2="60" y2="42"/></g>'
        + '<rect x="26" y="45" width="40" height="16" rx="8" fill="%s"/>' % PINK_L
    )


# ---------------------------------------------------------------- F6 举拳（向上）
def f6_raise():
    """拳头 + 下方手腕，整体朝上，有「加油 / 我来」的意味。"""
    return wrap(
        '<rect x="37" y="56" width="26" height="28" rx="12" fill="%s"/>' % TEAL
        + '<rect x="25" y="22" width="50" height="46" rx="17" fill="%s"/>' % TEAL
        + '<g stroke="#1F7A73" stroke-width="3.2" stroke-linecap="round">'
        + '<line x1="39" y1="26" x2="39" y2="46"/>'
        + '<line x1="50" y1="25" x2="50" y2="46"/>'
        + '<line x1="61" y1="26" x2="61" y2="46"/></g>'
        + '<rect x="27" y="46" width="38" height="16" rx="8" fill="%s"/>' % TEAL_L
    )


# ---------------------------------------------------------------- F7 拳 + 靶
def f7_target():
    """拳头叠在靶环上，「来打这个目标」。元素多，小尺寸风险最高。"""
    return wrap(
        '<circle cx="50" cy="50" r="37" fill="none" stroke="%s" stroke-width="5.5"/>' % YELLOW_L
        + '<rect x="26" y="30" width="48" height="42" rx="15" fill="%s"/>' % YELLOW
        + '<g stroke="%s" stroke-width="2.8" stroke-linecap="round">' % DEEP_WARM
        + '<line x1="42" y1="36" x2="42" y2="52"/>'
        + '<line x1="51" y1="36" x2="51" y2="52"/>'
        + '<line x1="60" y1="36" x2="60" y2="52"/></g>'
        + '<rect x="31" y="55" width="34" height="14" rx="7" fill="%s"/>' % YELLOW_L
    )


# ---------------------------------------------------------------- F8 拳 + 闪电
def f8_bolt():
    """拳体加一道擦身而过的闪电，速度感最强，但闪电和拳挤在一起容易变杂点。"""
    return wrap(
        '<rect x="12" y="26" width="50" height="48" rx="16" fill="%s"/>' % PURPLE
        + '<g stroke="%s" stroke-width="3.2" stroke-linecap="round">' % DEEP
        + '<line x1="34" y1="30" x2="34" y2="50"/>'
        + '<line x1="45" y1="29" x2="45" y2="50"/>'
        + '<line x1="56" y1="30" x2="56" y2="50"/></g>'
        + '<rect x="14" y="53" width="38" height="17" rx="8.5" fill="%s"/>' % PURPLE_L
        + '<path d="M80 14 L66 45 L74 45 L68 76 L88 40 L79 40 Z" fill="%s"/>' % YELLOW_L
    )


ITEMS = [
    ('f1', 'F1 · 侧面握拳', '四个指关节做成轮廓隆起 + 深色拇指横压，形状本身就能读', f1_upright()),
    ('f2', 'F2 · 握拳 + 冲击线', '同一造型 + 左侧三道放射线，出拳动感更强', f2_impact()),
    ('f3', 'F3 · 纯轮廓', '连拇指带都去掉，只留隆起轮廓，最抗缩也最抽象', f3_minimal()),
    ('f4', 'F4 · 碰拳', '两拳斜向对顶 + 撞击星芒，友好对战语义', f4_bump()),
    ('f5', 'F5 · 砸拳波纹', '拳头压下 + 底部两道波纹，力量感', f5_slam()),
    ('f6', 'F6 · 举拳', '拳头朝上 + 手腕，有「我来 / 加油」的意思', f6_raise()),
    ('f7', 'F7 · 拳打靶', '拳头叠在靶环上，目标感最强，元素也最多', f7_target()),
    ('f8', 'F8 · 拳 + 闪电', '拳头配一道闪电，速度感；两者挤在一起容易变杂点', f8_bolt()),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    for key, _, _, svg in ITEMS:
        with open(os.path.join(OUT, key + '.svg'), 'w', encoding='utf-8') as f:
            f.write(svg)
    print('生成 %d 个拳头候选 → %s' % (len(ITEMS), OUT))


if __name__ == '__main__':
    main()
