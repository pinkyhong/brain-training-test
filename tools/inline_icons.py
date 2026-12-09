#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把 index.html 引用的 icons/*.svg 内联成 data URI 兜底，保证「只有 index.html 一个文件」时图标也能显示。

背景：
  index.html 是刻意设计的单文件应用，但图标仍是 icons/*.svg 外链文件。
  在只加载 HTML、不挂同目录静态资源的环境（桌面预览面板、单文件分发、以及
  APK 只热更 index.html 的场景）里，这些 <img src="icons/..."> 会 404 成碎图。

做法：
  在 </head> 前插一段生成代码，内联 window.BT_ICO = { 文件名: data URI }，
  并挂一个捕获阶段的 error 监听：任何 <img> 加载 icons/*.svg 失败就换成内联副本。
  图标文件正常存在时（线上站 / APK 内）完全不触发，行为不变。

用法：
  python3 tools/inline_icons.py          # 重新生成
  python3 tools/inline_icons.py --check  # 只检查是否与 icons/*.svg 同步（CI/测试用）
"""
import re
import sys
import os
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'index.html')
BEGIN = '<!-- BT_ICONS:BEGIN 由 tools/inline_icons.py 生成，勿手改；改图标后重跑该脚本 -->'
END = '<!-- BT_ICONS:END -->'

TEMPLATE = '''{begin}
<script>
window.BT_ICO={map};
(function(){{
  var M=window.BT_ICO;
  function fix(el){{
    if(!el||el.tagName!=='IMG'||el.__icoFixed) return;
    var s=el.getAttribute('src')||'';
    var m=/^icons\\/([a-z0-9-]+)\\.svg$/.exec(s);
    if(!m||!M[m[1]]) return;
    el.__icoFixed=1;
    el.src=M[m[1]];
  }}
  /* 资源 error 不冒泡，但捕获阶段能拿到；只处理 icons/*.svg，避免干扰别的图 */
  window.addEventListener('error',function(e){{ fix(e.target); }},true);
}})();
</script>
{end}'''


def collect(index_html):
    names = sorted(set(re.findall(r'"icons/([a-z0-9-]+\.svg)"', index_html)))
    return names


def build_map(names):
    items = []
    missing = []
    for n in names:
        p = os.path.join(ROOT, 'icons', n)
        if not os.path.exists(p):
            missing.append(n)
            continue
        svg = open(p, encoding='utf-8').read().strip()
        uri = 'data:image/svg+xml;charset=utf-8,' + urllib.parse.quote(svg, safe='')
        items.append('"%s":"%s"' % (n[:-4], uri))
    return '{' + ','.join(items) + '}', missing


def main():
    html = open(INDEX, encoding='utf-8').read()
    body = re.sub(BEGIN + r'.*?' + END, '', html, flags=re.S)

    names = collect(body)
    if not names:
        print('没找到任何 icons/*.svg 引用，什么都没有做')
        return 1

    mapping, missing = build_map(names)
    if missing:
        print('缺少图标文件: ' + ', '.join(missing))
        return 1

    block = TEMPLATE.format(begin=BEGIN, map=mapping, end=END)
    if BEGIN in html:
        out = re.sub(BEGIN + r'.*?' + END, lambda _m: block, html, flags=re.S)
    else:
        out = body.replace('</head>', block + '\n</head>', 1)
    if out == html:
        print('已是最新（%d 个图标，%d 字节内联）' % (len(names), len(mapping)))
        return 0

    if '--check' in sys.argv:
        print('⚠️  内联图标与 icons/*.svg 不同步，请运行: python3 tools/inline_icons.py')
        return 2

    open(INDEX, 'w', encoding='utf-8').write(out)
    print('已内联 %d 个图标，写入 index.html（数据块 %d 字节）' % (len(names), len(mapping)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
