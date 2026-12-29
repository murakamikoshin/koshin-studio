from playwright.sync_api import sync_playwright
from PIL import Image
import os
N=['logo','danmaku','nazotte','infinity','sushi','door','next'];o='/home/claude/koshin-studio/assets/world/still/';os.makedirs(o,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg=b.new_page(viewport={'width':1200,'height':750});pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print(m.text[:600]) if m.type=='error' and '404' not in m.text else None);pg.goto('http://localhost:8080/');pg.wait_for_selector('.is-ready',timeout=60000)
    pg.add_style_tag(content='.stops,.run-nav,header.site{visibility:hidden!important}.stops *{visibility:hidden!important}');pg.wait_for_timeout(5000)
    for i,n in enumerate(N):
        q=[0,1,2,3,4,5.22,6][i];pg.evaluate(f"()=>{{const r=document.getElementById('run');scrollTo({{top:(r.offsetHeight-innerHeight)*{q}/6+r.offsetTop,behavior:'instant'}})}}");pg.wait_for_timeout(8000);pg.screenshot(path='/tmp/s.png',timeout=100000);m=Image.open('/tmp/s.png').convert('RGB');m.save(o+n+'.jpg',quality=82,optimize=True);m.save(o+n+'.webp',quality=82)
    b.close()
