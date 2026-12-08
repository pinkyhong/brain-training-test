# -*- coding: utf-8 -*-
"""
「接受好友挑战」入口图标 —— 8 组候选（A~H）

外壳严格对齐 icons/proj-*.svg 的家族契约：
  viewBox 0 0 100 100 / 底板 rx=28 白→浅紫渐变 / 2.5px #E1CEF7 描边 /
  左上 cx=24 cy=22 r=15 淡黄高光 / feDropShadow dy=3 std=3 #4D2E72 .20
主体只用品牌四色：紫 #9B5DE5/#C9A3F3、粉 #FF6B9D/#FFC2DB、青 #4ECDC4/#A7F3E4、黄 #FF9F1C/#FFE08A

用法：
    python3 icon-styles/challenge_icons.py            # 生成 8 个 SVG + 对比页
"""
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'challenge-options')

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


# ---------------------------------------------------------------- A 双剑交叉
def a_swords():
    # 单把剑（竖直，剑尖朝上），中心 (50,50)，半长约 22 —— 短而粗，交叉后 X 才清楚
    blade = ('<path d="M50 28 L55.5 37 L44.5 37 Z" fill="{c}"/>'
             '<rect x="46" y="35" width="8" height="22" rx="4" fill="{c}"/>'
             '<rect x="38" y="56" width="24" height="7" rx="3.5" fill="{h}"/>'
             '<rect x="46" y="62" width="8" height="11" rx="4" fill="{h}"/>')
    back = ('<g transform="translate(0,-2) rotate(-45 50 50)">'
            + blade.format(c=PINK_L, h=PINK) + '</g>')
    front = ('<g transform="translate(0,-2) rotate(45 50 50)" '
             'stroke="#FFFFFF" stroke-width="4.5" paint-order="stroke" stroke-linejoin="round">'
             + blade.format(c=PURPLE, h=PURPLE_L) + '</g>')
    return wrap(back + front)


# ---------------------------------------------------------------- B 碰拳
def b_fist():
    # 两个粗箭头从左右指向中心 + 撞击白点：32px 下两个三角依然清楚
    left = '<path d="M13 31 L45 50 L13 69 Z" fill="%s"/>' % YELLOW
    right = '<path d="M87 31 L55 50 L87 69 Z" fill="%s"/>' % TEAL
    spark = ('<circle cx="50" cy="50" r="9" fill="#FFFFFF" opacity=".55"/>'
             '<circle cx="50" cy="50" r="4.6" fill="#FFFFFF"/>')
    return wrap(left + right + spark)


# ---------------------------------------------------------------- C 双气泡
def c_bubbles():
    return wrap(
        # 左气泡（粉）+ 两个白点
        '<rect x="11" y="22" width="43" height="34" rx="14" fill="%s" stroke="#FFFFFF" stroke-width="3" paint-order="stroke"/>'
        '<path d="M22 54 L22 68 L34 54 Z" fill="%s" stroke="#FFFFFF" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/>'
        '<circle cx="25" cy="39" r="3.6" fill="#FFFFFF"/><circle cx="36" cy="39" r="3.6" fill="#FFFFFF"/>'
        # 右气泡（紫）+ 白色感叹号
        '<rect x="46" y="42" width="43" height="34" rx="14" fill="%s" stroke="#FFFFFF" stroke-width="3" paint-order="stroke"/>'
        '<path d="M78 76 L78 88 L66 76 Z" fill="%s" stroke="#FFFFFF" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/>'
        '<rect x="64.2" y="49" width="6.2" height="15" rx="3.1" fill="#FFFFFF"/>'
        '<circle cx="67.3" cy="69" r="3.4" fill="#FFFFFF"/>'
        % (PINK_L, PINK_L, PURPLE, PURPLE)
    )


# ---------------------------------------------------------------- D 双旗
def d_flags():
    return wrap(
        # 左旗：青，旗帜向右、位于上方
        '<rect x="25" y="16" width="6.5" height="66" rx="3.2" fill="%s"/>'
        '<path d="M31.5 19 L61 28 L31.5 37 Z" fill="%s"/>'
        # 右旗：黄，旗帜向左、位于下方
        '<rect x="68.5" y="16" width="6.5" height="66" rx="3.2" fill="%s"/>'
        '<path d="M68.5 47 L39 56 L68.5 65 Z" fill="%s"/>'
        % (TEAL, TEAL, YELLOW, YELLOW_L)
    )


# ---------------------------------------------------------------- E 闪电
def e_bolt():
    big = ('<path d="M58 12 L30 54 L45 54 L40 88 L68 44 L53 44 Z" fill="%s"/>' % YELLOW)
    small = ('<path d="M82 20 L71 37 L76.5 37 L74.5 50 L85.5 32 L80 32 Z" fill="%s"/>' % YELLOW_L)
    return wrap(big + small)


# ---------------------------------------------------------------- F 邀请卡
def f_card():
    return wrap(
        # 卡片
        '<rect x="16" y="24" width="68" height="50" rx="12" fill="%s"/>'
        # 信封折线
        '<path d="M22 32 L50 53 L78 32" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
        # 右下角感叹号徽章
        '<circle cx="76" cy="70" r="15" fill="#FFFFFF"/>'
        '<circle cx="76" cy="70" r="12.5" fill="%s"/>'
        '<rect x="73.4" y="63" width="5.2" height="10.5" rx="2.6" fill="#FFFFFF"/>'
        '<circle cx="76" cy="77" r="2.9" fill="#FFFFFF"/>'
        % (PURPLE_L, PINK)
    )


# ---------------------------------------------------------------- G 靶心箭
def g_target():
    return wrap(
        '<circle cx="46" cy="55" r="26" fill="none" stroke="%s" stroke-width="9"/>'
        '<circle cx="46" cy="55" r="8.5" fill="%s"/>'
        # 箭
        '<line x1="80" y1="18" x2="53" y2="47" stroke="%s" stroke-width="6.5" stroke-linecap="round"/>'
        '<path d="M52 48 L63 45 L55 37 Z" fill="%s"/>'
        % (PINK, PINK, PURPLE, PURPLE)
    )


# ---------------------------------------------------------------- H 双人对峙
def h_people():
    return wrap(
        # 左人：紫
        '<circle cx="31" cy="36" r="10.5" fill="%s"/>'
        '<path d="M15 80 L15 69 Q15 53 31 53 Q47 53 47 69 L47 80 Z" fill="%s"/>'
        # 右人：粉
        '<circle cx="69" cy="36" r="10.5" fill="%s"/>'
        '<path d="M53 80 L53 69 Q53 53 69 53 Q85 53 85 69 L85 80 Z" fill="%s"/>'
        # 中间对抗闪电
        '<path d="M53 50 L45 66 L51 66 L48 78 L58 62 L52 62 Z" fill="%s"/>'
        % (PURPLE, PURPLE_L, PINK, PINK_L, YELLOW)
    )


NOPLATE_HEAD = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>'
                '<filter id="fA0" x="-30%" y="-30%" width="170%" height="180%">'
                '<feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#4D2E72" flood-opacity=".20"/>'
                '</filter></defs>\n<g filter="url(#fA0)">\n')


def final_swords(plate=True):
    """A 方案定稿。plate=False 用于按钮内：按钮本身已有底色，再套白板就是框中框，
    且底板留白会把剑挤到只剩 13px。无底板时剑画满画布（长 66、宽 18）。"""
    if plate:
        body = '<polygon points="50,23 58,37 58,69 42,69 42,37" fill="{c}"/>'
    else:
        body = '<polygon points="50,15 57,34 57,84 43,84 43,34" fill="{c}"/>'
    back = ('<g transform="rotate(-45 50 50)"' + ('' if plate else ' ') +
            '>' + body.format(c=PINK) + '</g>')
    front = ('<g transform="rotate(45 50 50)">' + body.format(c=PURPLE) + '</g>')
    inner = back + front
    if plate:
        return wrap(inner)
    return NOPLATE_HEAD + inner + '\n</g>\n</svg>\n'


ITEMS = [
    ('a', 'A · 双剑交叉', '经典对战符号，两把剑一深一亮叠成 X，前后用白描边分离', a_swords()),
    ('b', 'B · 双箭头对撞', '最抽象也最抗缩：两个粗箭头对顶，中间一点白色撞击光', b_fist()),
    ('c', 'C · 双气泡对峙', '聊天喊话感，左粉右紫错位气泡，紫气泡内一个感叹号', c_bubbles()),
    ('d', 'D · 双旗对阵', '阵营对抗，青黄两面旗上下错开，谁也不压谁', d_flags()),
    ('e', 'E · 闪电', '速度与紧张感，一大一小双闪电错位叠加', e_bolt()),
    ('f', 'F · 邀请卡', '语义最直白：一张卡 + 信封折线 + 粉色感叹号徽章', f_card()),
    ('g', 'G · 靶心箭', '「来打这个目标」，粉靶心 + 紫箭斜插', g_target()),
    ('h', 'H · 双人对峙', '人物符号最易读，两个人形中间夹一道黄色闪电', h_people()),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    for key, _, _, svg in ITEMS:
        with open(os.path.join(OUT, key + '.svg'), 'w', encoding='utf-8') as f:
            f.write(svg)
    print('生成 %d 个 SVG → %s' % (len(ITEMS), OUT))


if __name__ == '__main__':
    main()
