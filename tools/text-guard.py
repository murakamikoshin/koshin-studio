#!/usr/bin/env python3
"""文章を直したあと、事実と形が変わっていないかを確かめる。

    python3 tools/text-guard.py notes/anago/index.html [他のファイル ...]
    python3 tools/text-guard.py --base <commit> <ファイル ...>

git の HEAD（--base で変えられる）の同じファイルと比べて、次が同じかを見る。
  - 本文の数字（並び順は問わない。数の集まりとして同じか）
  - href と src の集まり
  - <pre> <code> <script> <style> <svg> の中身
  - <h1> と <title> と <meta name="description">
  - 段落・見出し・リスト項目・表のセルの数
  - <!--...--> の印
同じなら OK、違えば何が違うかを出して、終了コード 1。
"""
import re, sys, subprocess, collections

args = sys.argv[1:]
base = 'HEAD'
if args[:1] == ['--base']:
    base, args = args[1], args[2:]
# --built: build.mjs が入れる部分（帯・脚・関連の読みもの・言語の切り替え・目次）を比べない
built = False
if args[:1] == ['--built']:
    built, args = True, args[1:]
STRIP = r'<!--(related|lang|toc)-->[\s\S]*?<!--/\1-->|<header class="site">[\s\S]*?</header>|<footer class="site">[\s\S]*?</footer>|<a class="skip"[^>]*>[^<]*</a>'

PROTECT = r'<(pre|code|script|style|svg)\b[\s\S]*?</\1>'

def facts(html):
    if built: html = re.sub(STRIP, '', html)
    i = html.find('<body')
    head, body = html[:i], html[i:]
    prot = [m.group(0) for m in re.finditer(PROTECT, body)]
    text = re.sub(PROTECT, ' ', body)
    vis = re.sub(r'<[^>]+>', ' ', re.sub(r'<!--[\s\S]*?-->', ' ', text))
    vis = vis.replace('&nbsp;', ' ')
    nums = collections.Counter(re.findall(r'\d+(?:[.,]\d+)*', vis.replace(',', '')))
    links = collections.Counter(re.findall(r'\b(?:href|src)="([^"]*)"', body))
    tags = collections.Counter(re.findall(r'<(p|h[1-6]|li|td|th|ul|ol|table|section|details|figure)\b', text))
    marks = re.findall(r'<!--[\s\S]*?-->', body)
    h1 = re.findall(r'<h1[^>]*>[\s\S]*?</h1>', body)
    title = re.findall(r'<title>[\s\S]*?</title>', head)
    desc = re.findall(r'<meta name="description"[^>]*>', head)
    return dict(nums=nums, links=links, prot=prot, tags=tags, marks=marks, h1=h1, title=title, desc=desc)

bad = 0
for f in args:
    try:
        old = subprocess.run(['git', 'show', f'{base}:{f}'], capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError:
        print(f'{f}: {base} に無いので飛ばす'); continue
    a, b = facts(old), facts(open(f, encoding='utf-8').read())
    probs = []
    if a['nums'] != b['nums']:
        lost = a['nums'] - b['nums']; added = b['nums'] - a['nums']
        probs.append(f'数字が違う 消えた={dict(lost)} 増えた={dict(added)}')
    if a['links'] != b['links']:
        probs.append(f'リンクが違う 消えた={list((a["links"]-b["links"]).elements())[:5]} 増えた={list((b["links"]-a["links"]).elements())[:5]}')
    if a['prot'] != b['prot']: probs.append('pre/code/script/style/svg の中身が違う')
    if a['tags'] != b['tags']:
        d = {k: (a['tags'][k], b['tags'][k]) for k in set(a['tags']) | set(b['tags']) if a['tags'][k] != b['tags'][k]}
        probs.append(f'要素の数が違う（前, 後）={d}')
    if a['marks'] != b['marks']: probs.append('<!-- --> の印が違う')
    for k in ('h1', 'title', 'desc'):
        if a[k] != b[k]: probs.append(f'{k} が違う')
    if probs:
        bad = 1
        print(f'{f}:'); [print('   ', p) for p in probs]
    else:
        print(f'{f}: OK')
sys.exit(bad)
