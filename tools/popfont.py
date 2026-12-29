#!/usr/bin/env python3
"""見出し用の「恒紳ポップ Black」から、見出しに出てくる字だけを抜く。
   KOSHIN_FONT=<Koshin-Font の置き場> python3 tools/popfont.py   （要 fonttools brotli）
   トップと Services・Contact の h1〜h3・金額と、相談の帯の文字を集める。見出しを変えたら走らせ直す"""
import os,re,glob,subprocess
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.environ.get('KOSHIN_FONT',os.path.join(os.path.dirname(R),'Koshin-Font'))+'/build/KoshinPop-Black.ttf'
ch=set('0123456789,.万円〜ー ')|{chr(c) for c in range(0x20,0x7f)}|{chr(c) for c in range(0x3041,0x30ff)}|set('。、！？（）・：「」')
for f in glob.glob(R+'/**/*.html',recursive=True):
    if '/play/' in f or '/vendor/' in f:continue
    s=open(f,encoding='utf-8').read()
    if not re.search(r'<body class="[^"]*\b(home|biz)\b',s) and 'cta-band' not in s:continue
    for t in re.findall(r'<h[123][^>]*>([\s\S]*?)</h[123]>|<p class="amt">([\s\S]*?)</p>',s):ch|=set(re.sub(r'<[^>]+>','',''.join(t)))
out=R+'/vendor/fonts/koshin-pop.woff2'
subprocess.run(['pyftsubset',SRC,'--text='+''.join(sorted(c for c in ch if ord(c)>31)),'--flavor=woff2','--output-file='+out,'--layout-features=kern,palt'],check=True)
# 中身が変わったら別の URL になるように、style.css の住所に印を付ける（/vendor/ は 30 日持たせているため）
import hashlib
v=hashlib.sha1(open(out,'rb').read()).hexdigest()[:8];c=open(R+'/style.css').read()
c=re.sub(r'url\("/vendor/fonts/koshin-pop\.woff2[^"]*"\)',f'url("/vendor/fonts/koshin-pop.woff2?v={v}")',c);open(R+'/style.css','w').write(c)
print(len(ch),'字',os.path.getsize(out)//1024,'KB')
