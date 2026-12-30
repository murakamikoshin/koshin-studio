#!/usr/bin/env python3
"""見出し用の書体（M PLUS Rounded 1c ExtraBold・SIL OFL 1.1）から、見出しに出てくる字だけを抜く。
   MPLUS_TTF=<MPLUSRounded1c-ExtraBold.ttf の場所> python3 tools/headfont.py   （要 fonttools brotli）
   元の TTF は https://github.com/google/fonts の ofl/mplusrounded1c/ にある。
   順番：tools/biz-pages.py → node build.mjs → これ → node build.mjs（作品の名前は build.mjs が入れるので、その後で字を集める）。
   トップと Services・Contact の h1〜h3・金額、相談の帯、玉の旅の文、エンドロールの字を集める。見出しを変えたら走らせ直す。
   以前は自作の「恒紳ポップ」を見出しに使っていたが、字ごとの大きさと間がそろわず、読む文には合わなかった。
   恒紳ポップはロゴ（SVG と立体）にだけ残している"""
import os,re,glob,subprocess,hashlib
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.environ.get('MPLUS_TTF','/tmp/mplus/ExtraBold.ttf')
ch=set('0123456789,.万円〜ー /')|{chr(c) for c in range(0x20,0x7f)}|{chr(c) for c in range(0x3041,0x30ff)}|set('。、！？（）・：「」回目訪問')
for f in glob.glob(R+'/**/*.html',recursive=True):
    if '/play/' in f or '/vendor/' in f or '/node_modules/' in f:continue
    s=open(f,encoding='utf-8').read()
    if not re.search(r'<body class="[^"]*\b(home|biz)\b',s) and 'cta-band' not in s:continue
    for t in re.findall(r'<h[123][^>]*>([\s\S]*?)</h[123]>|<p class="amt">([\s\S]*?)</p>|<p class="run-coins[^>]*>([\s\S]*?)</p>|<dialog class="roll"[^>]*>([\s\S]*?)</dialog>',s):
        ch|=set(re.sub(r'<svg[\s\S]*?</svg>|<[^>]+>','',''.join(t)))
out=R+'/vendor/fonts/ks-head.woff2'
subprocess.run(['pyftsubset',SRC,'--text='+''.join(sorted(c for c in ch if ord(c)>31)),'--flavor=woff2','--output-file='+out,'--layout-features=kern,palt'],check=True)
# 中身が変わったら別の URL になるように、style.css の住所に印を付ける（/vendor/ は 30 日持たせているため）
v=hashlib.sha1(open(out,'rb').read()).hexdigest()[:8];c=open(R+'/style.css',encoding='utf-8').read()
c=re.sub(r'url\("/vendor/fonts/ks-head\.woff2[^"]*"\)',f'url("/vendor/fonts/ks-head.woff2?v={v}")',c);open(R+'/style.css','w',encoding='utf-8').write(c)
print(len(ch),'字',os.path.getsize(out)//1024,'KB')
