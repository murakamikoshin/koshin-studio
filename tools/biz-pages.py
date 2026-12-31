"""表紙・Services・Contact（日本語と英語）を書き出す。

    python3 tools/biz-pages.py && node build.mjs

料金の目安・代表作・進め方・よくある質問は、このファイルの中の表を直す（表紙と Services で同じものを使う）。
head と脚は about のページから借りる。帯・構造化データ・canonical は build.mjs が入れる。
"""
import re,os,json
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 表紙の最初の画面に出す本数は、data/works.json から数える（作品が増えたら勝手に合う）
_w=json.load(open(R+'/data/works.json')); _w=_w if isinstance(_w,list) else _w['works']
N_APPS=sum(1 for w in _w if w.get('os')=='iOS' and w.get('status')=='公開中')
N_GAMES=sum(1 for w in _w if w.get('kind')=='game' and w.get('play'))
def pic(src,w,h,alt,eager=False):
    return f'<picture><source srcset="{src}.webp" type="image/webp"><img src="{src}.jpg" alt="{alt}" width="{w}" height="{h}"'+(' fetchpriority="high"' if eager else ' loading="lazy"')+' decoding="async"></picture>'
def ico(n): return f'<svg class="ico" data-ico="{n}"></svg>'
def reel(key,href,name,kind,alt):
    """表紙の最初の画面に並べる、プレイ映像 1 本。動かすのは motion.js（動きを減らす設定や通信の節約では止め絵のまま）"""
    return (f'<figure><a href="{href}" tabindex="-1" aria-hidden="true"><video muted loop playsinline preload="none" width="360" height="540" poster="/assets/hero/hero-{key}.jpg" aria-label="{alt}">'
            f'<source src="/assets/hero/hero-{key}.mp4" type="video/mp4"></video></a>'
            f'<figcaption><a href="{href}">{name}</a><span>{kind}</span></figcaption></figure>')
def shell(donor,title,desc,body_cls,main,en=False):
    s=open(R+donor).read()
    head=s[:s.index('<body')]
    head=re.sub(r'<title>[\s\S]*?</title>',f'<title>{title}</title>',head)
    for k in ['name="description"','property="og:title"','property="og:description"']:
        val=title if 'og:title' in k else desc
        head=re.sub(r'<meta '+re.escape(k)+r' content="[^"]*">',f'<meta {k} content="{val}">',head)
    head=re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>\n?','',head)
    head=re.sub(r'<link rel="alternate" hreflang[^>]*>\n?','',head)
    foot=s[s.index('<footer class="site">'):]
    home='/en/' if en else '/'
    return head+f'''<body class="{body_cls}">
<header class="site"><div class="wrap">
  <a class="logo" href="{home}"><img class="logo-mark" src="/favicon.svg" alt="" width="28" height="28">Koshin Studio</a>
  <nav></nav>
</div></header>

<main>
{main}
</main>

'''+foot
def write(path,html):
    os.makedirs(os.path.dirname(R+path),exist_ok=True); open(R+path,'w').write(html); print('wrote',path)

PRICE={'app':'30万円','web':'10万円','site':'5万円','auto':'5万円'}

# ---------- 共通の部品（日本語） ----------
# できること。分け方は「頼む人が何を作りたいか」。料金の表（price_list）と、くわしい内容（svc_rows）の両方がここから出る。
# rows は料金の表の 1 行：(名前, たとえば, 金額)。金額を変えるときはここだけ直す
SVC_JA=[
 dict(icon='device-mobile',h='iPhone アプリ',p='企画から設計、開発、App Store の審査対応、公開後の更新まで対応します。',
  li=['SwiftUI / SpriteKit での開発','アプリ内課金（買い切り・サブスク）と広告','ランキング、オンライン対戦、投稿機能','多言語対応と App Store の掲載情報づくり'],
  eg='実例：<a href="/works/danmaku-maker/">弾幕メーカー</a>、<a href="/works/nazotterun/">なぞってラン</a>、<a href="/works/zentei/">1+1=4 前提パズル</a>',
  rows=[('iPhone アプリ<wbr>（シンプル）','画面の数が少ないアプリ','5万円'),('iPhone アプリ<wbr>（機能つき）','アプリ内課金、ランキング、オンライン対戦、投稿機能など','18万円')]),
 dict(icon='game-controller',h='ブラウザゲーム・<wbr>Web アプリ',p='インストールなしで動くゲームや Web アプリを制作します。スマホでもそのまま遊べます。',
  li=['2D・3D のゲーム（Canvas / three.js）','オンライン対戦とマルチプレイ','不正を防ぐランキング（サーバー側で検算）'],
  eg='実例：<a href="/works/draft-party/">ドラフト会議ごっこ</a>、<a href="/works/negaeri-shogi/">寝返り将棋</a>、<a href="/works/shindananime/">ガチアニメ診断</a>',
  rows=[('ミニゲーム','ブラウザで遊べるひと画面のゲーム、診断など','1.2万円'),('対戦ゲーム・<wbr>Web アプリ','オンライン対戦、ランキング、3D など','10万円')]),
 dict(icon='wrench',h='小さなツール',p='計算機のように目的がひとつのツールを制作します。ブラウザで動くので、サイトに置いたりリンクで配ったりできます。',
  li=['計算機、シミュレーター','入力した数字をどこにも送らない作り','スマホでの使いやすさ'],
  eg='実例：<a href="/calc/">ガチャや抽選の計算機</a>',
  rows=[('小さなツール','計算機、シミュレーターなど','5,000円')]),
 dict(icon='browser',h='Web サイト',p='会社やお店、サービスの紹介サイトを制作します。検索で見つけてもらうための設定まで行います。',
  li=['デザインからコーディングまで','検索向けの設定（構造化データ、サイトマップ、多言語）','表示の速さと、スマホでの見やすさ','公開後の更新'],
  eg='実例：このサイト（日本語と英語、160 ページ以上）',
  rows=[('Web サイト','会社やお店、サービスの紹介サイトなど（1ページあたり）','3万円')]),
 dict(icon='arrows-clockwise',h='自動化・データ収集',p='手作業で繰り返されている調べものや集計、通知を、自動で動く仕組みにします。',
  li=['Web の情報の巡回と整理','条件に合ったときの通知','定期実行とエラーの監視','ビルドや公開作業の自動化（GitHub Actions）'],
  eg='実例：<a href="/works/torecadash/">トレカダッシュ</a>の情報収集と通知、<a href="/notes/asc-api-review-submit/">App Store への提出の自動化</a>',
  rows=[('自動化・<wbr>データ収集','情報の巡回と整理、通知、定期実行など','3万円')]),
]
def price_list(items,en=False):
    """料金の目安の表。1 行に 1 つ、右端に金額をそろえる"""
    out=[]
    for x in items:
        for name,eg,amt in x['rows']:
            price=f'<i>from</i><b>{amt}</b>' if en else f'<b>{amt}</b><i>から</i>'
            out.append(f'      <li><div><h3>{name}</h3><p>{eg}</p></div><p class="amt">{price}</p></li>')
    return '<ul class="price-list">\n'+'\n'.join(out)+'\n    </ul>'
def svc_rows(items):
    """くわしい内容。左に名前、右に説明・できること・実例"""
    out=[]
    for x in items:
        out.append(f'      <section class="svc-row"><h3>{ico(x["icon"])}{x["h"]}</h3><div><p>{x["p"]}</p><ul>'+''.join(f'<li>{l}</li>' for l in x['li'])+f'</ul><p class="eg">{x["eg"]}</p></div></section>')
    return '<div class="svc-rows">\n'+'\n'.join(out)+'\n    </div>'
FLOW_JA=[('ご相談','作りたいものとご希望の時期、ご予算を、フォームかメールでお知らせください。決まっていないことがあっても問題ありません。'),
 ('お見積もり','内容をうかがったうえで、制作の範囲と金額、進め方をご提案します。'),
 ('制作','途中で動くものをご確認いただきながら進めます。気になる点はその都度修正します。'),
 ('公開と運用','App Store やサーバーへの公開まで対応します。公開後の修正や機能の追加もご相談いただけます。')]
def flow(items): return '<ol class="flow">\n'+'\n'.join(f'      <li><h3>{h}</h3><p>{p}</p></li>' for h,p in items)+'\n    </ol>'
def cta_band(h,p,label,href): return f'''<section class="cta-band">
      <div><h2>{h}</h2><p>{p}</p></div>
      <a class="btn" href="{href}">{label}</a>
    </section>'''
CASES_JA=f'''<div class="cases">
      <article class="case">
        <div class="case-media phones">{pic('/assets/shots/danmaku-ja-play_hell',560,1214,'色とりどりの弾の間を自機がすり抜けている弾幕メーカーのプレイ画面')}{pic('/assets/shots/danmaku-ja-play_boss',560,1214,'ボスが弾幕を撃っている弾幕メーカーのボス戦の画面')}{pic('/assets/shots/danmaku-ja-editor',560,1214,'発射台とパターンを選ぶ弾幕メーカーのエディタ画面')}</div>
        <div>
          <p class="case-kind">iPhone・iPad アプリ</p>
          <h3>弾幕メーカー</h3>
          <p>弾幕ステージを作って投稿し、世界中の人が作ったステージを遊べるゲームです。企画から開発、App Store での公開まで担当し、公開後も機能の追加を続けています。</p>
          <ul class="case-facts">
            <li><b>ダウンロード</b>2,000 以上</li>
            <li><b>対応言語</b>10 言語</li>
            <li><b>作った機能</b>ステージのエディタ、投稿とランキング、スワイプ弾幕、アプリ内課金</li>
            <li><b>技術</b>SwiftUI、SpriteKit、Firebase</li>
          </ul>
          <div class="lp-cta"><a class="btn ghost" href="/works/danmaku-maker/">弾幕メーカーを見る</a></div>
        </div>
      </article>
      <article class="case">
        <div class="case-media phones">{pic('/assets/shots/nazotterun-spikes',560,1213,'トゲの間に線を描いて棒人間を通しているなぞってランの画面')}{pic('/assets/shots/nazotterun-ice',560,1213,'氷の線の上を棒人間が滑っているなぞってランの画面')}{pic('/assets/shots/nazotterun-dark',560,1213,'暗闇のステージを走っているなぞってランの画面')}</div>
        <div>
          <p class="case-kind">iPhone・iPad アプリ</p>
          <h3>なぞってラン</h3>
          <p>止まらない棒人間の足元に、指で道を描き続けるランゲームです。ブラウザの試作で遊びを固めてから iPhone アプリにしました。</p>
          <ul class="case-facts">
            <li><b>ステージ</b>全 80 ステージ</li>
            <li><b>対応言語</b>49 言語</li>
            <li><b>作った機能</b>毎日変わるコースの世界ランキング、最大 4 人の同時プレイ、リプレイ動画の共有、アプリ内課金</li>
            <li><b>運用</b>ビルドから審査への提出までを GitHub Actions で自動化</li>
          </ul>
          <div class="lp-cta"><a class="btn ghost" href="/works/nazotterun/">なぞってランを見る</a></div>
        </div>
      </article>
    </div>'''

# ---------- 表紙 ----------
import hashlib,glob
WORLD_V=hashlib.sha1(b''.join(open(f,'rb').read() for f in sorted(glob.glob(R+'/assets/world/**',recursive=True)) if os.path.isfile(f))).hexdigest()[:8]
# 模型を読み込んでいる間も、スクロールに合わせて場面の絵と文字を替える。読み込めたら world.js が引き継ぐ
RUN_PRE=r'''<script>(function(){var r=document.getElementById("run");if(!/\bis-3d\b/.test(r.className))return;
var st=r.querySelectorAll(".stop"),nv=r.querySelectorAll(".run-nav a"),im=r.querySelector(".run-poster img"),sp=matchMedia("(max-aspect-ratio:95/100)"),cur=-1,tick=0,want="";
function S(k){return "/assets/world/still/p"+k+".webp?v=__V__"}
function up(){tick=0;if(r.classList.contains("is-ready"))return;var b=r.getBoundingClientRect(),v=Math.max(0,Math.min(1,-b.top/(b.height-innerHeight)/.86))*6,n=Math.round(v);
document.body.classList.toggle("on-blue",v<5.5&&b.bottom>60);r.classList.toggle("white",v>=5.5);if(n===cur)return;var first=cur<0;cur=n;
for(var i=0;i<st.length;i++)st[i].classList.toggle("on",i===n);for(i=0;i<nv.length;i++)nv[i].toggleAttribute("aria-current",+nv[i].dataset.to===n);
if(first&&n===0)return;var u=S(n+"-"+(sp.matches?"sp":"pc"));if(!u)return;want=u;var t=new Image();t.onload=function(){if(want!==u||r.classList.contains("is-ready"))return;var s=im.parentNode.querySelector("source");if(s)s.remove();im.src=u};t.src=u}
addEventListener("scroll",function(){if(!tick)tick=requestAnimationFrame(up)},{passive:true});
for(var i=0;i<nv.length;i++)nv[i].addEventListener("click",function(e){if(r.classList.contains("is-ready"))return;e.preventDefault();var b=r.getBoundingClientRect();scrollTo({top:b.top+scrollY+(b.height-innerHeight)*.86*this.dataset.to/6,behavior:"smooth"})});
up();import("/assets/world/world.js?v=__V__")})()</script>'''.replace('__V__',WORLD_V)
def stop(i,main,alt,tag='article'):
    """トップのジオラマの 1 場面。絵は、3D を出せないとき・動きを減らす設定のときだけ見える止め絵"""
    n=['logo','danmaku','nazotte','infinity','sushi','door','next'][i]
    return f'''<{tag} class="stop" data-stop="{i}">
          <picture><source srcset="/assets/world/still/{n}.webp" type="image/webp"><img src="/assets/world/still/{n}.jpg" alt="{alt}" width="1200" height="750" loading="lazy" decoding="async"></picture>
          <div class="stop-text">{main}</div>
        </{tag}>'''
def work_stop(i,name,p,made,btn,href,more,alt):
    ext=' rel="noopener"' if href.startswith('http') else ''
    return stop(i,f'''<h2>{name}</h2><p>{p}</p><p class="made"><b>作った機能</b>{made}</p><div class="run-actions"><a class="btn" href="{href}"{ext}>{btn}</a><a class="run-link" href="{more}">制作の内容を見る</a></div>''',alt)
_w2={w['slug']:w for w in _w}
FAQ_JA=[('相談だけでも大丈夫ですか','はい。作りたいものが固まっていない段階でもご相談いただけます。メールで内容をお知らせください。'),
 ('料金はどう決まりますか','このページの金額は目安です。機能や画面の数、公開後の運用をどこまで含めるかで変わるため、内容をうかがったうえでお見積もりします。'),
 ('どのくらいの期間でできますか','内容によって変わります。ご相談の際にご希望の時期をお知らせください。'),
 ('公開したあとの修正や運用もお願いできますか','はい、対応します。このサイトで公開しているアプリも、公開後に機能の追加と不具合の修正を続けています。'),
 ('返信はどのくらいで届きますか','通常 2 日以内にメールでお返事します。届かない場合は、迷惑メールのフォルダをご確認のうえ、もう一度お送りください。'),
 ('契約やお支払いはどうなりますか','お見積もりのメールに「この内容でお願いします」とご返信いただいた時点で、ご依頼の成立とします。お支払いは銀行振込です。10 万円未満のご依頼は納品後に一括で、10 万円以上のご依頼は着手時に半額、納品後に残りをお願いしています。契約書が必要な場合は、ご相談ください。'),
 ('打ち合わせや電話は必要ですか','必要ありません。ご相談から納品まで、やり取りはすべてメールで行います。お電話やビデオ会議での打ち合わせは行っていません。画面の確認が必要な所は、動くものや画像をお送りします。'),
 ('アカウントやパスワードを渡す必要はありますか','パスワードをうかがうことはありません。アプリの配信やサーバーはお客さまの名義でご用意いただき、作業が必要な所にメンバーとして招待していただきます。くわしくは<a href="/services/prepare/">ご用意いただくもの</a>にまとめています。'),
 ('Android アプリは作れますか','現在は iPhone・iPad 向けのアプリを制作しています。Android でも使いたい場合は、ブラウザで動く形での制作をご提案できます。')]
def faq(items): return '<div class="faq">\n'+'\n'.join(f'      <details><summary>{q}{ico("plus")}</summary><div class="a"><p>{a}</p></div></details>' for q,a in items)+'\n    </div>'
home_main=f'''
  <section class="run" id="run" data-v="{WORLD_V}">
    <script>(function(){{var r=document.getElementById("run"),ok=false;try{{ok=!matchMedia("(prefers-reduced-motion:reduce)").matches&&!(navigator.connection&&navigator.connection.saveData)&&!!window.WebGL2RenderingContext}}catch(e){{}}if(ok){{r.className+=" is-3d";document.body.className+=" on-blue"}}}})()</script>
    <div class="run-stage">
      <picture class="run-poster"><source media="(max-aspect-ratio:95/100)" srcset="/assets/world/still/p0-sp.webp?v={WORLD_V}" type="image/webp"><img src="/assets/world/still/p0-pc.webp?v={WORLD_V}" alt="" width="1440" height="810" fetchpriority="high" decoding="async"></picture>
      <canvas aria-hidden="true"></canvas>
      <div class="stops">
        {stop(0,f'''<h1><span>アプリも</span><wbr><span>ゲームも</span><wbr><span>Web サイトも、</span><wbr><br class="pc"><span>企画から</span><wbr><span>公開まで</span><wbr><span>作ります。</span></h1>
            <div class="stop-side"><p>アプリ {N_APPS} 本とブラウザゲーム {N_GAMES} 本を公開しています。お見積もりは無料で、やり取りはメールだけで進みます。</p>
            <div class="lp-cta"><a class="btn" href="/contact/">相談する</a><a class="btn ghost" href="#services">料金の目安を見る</a></div></div>''','白い立体の文字で作った KOSHIN STUDIO のロゴと、黄色い玉','header')}
        {work_stop(1,'弾幕メーカー','弾幕ステージを作って投稿し合う iPhone アプリです。ダウンロードは 2,000 以上あります。','ステージのエディタ、投稿とランキング、アプリ内課金、10 言語対応','App Store で見る',_w2['danmaku-maker']['appStoreUrl'],'/works/danmaku-maker/','iPhone の画面からあふれた弾の間を、黄色い玉が転がっていく模型')}
        {work_stop(2,'なぞってラン','止まらない棒人間の足元に、指で道を描き続ける iPhone アプリです。','世界ランキング、最大 4 人の同時プレイ、リプレイ動画の共有、49 言語対応','App Store で見る',_w2['nazotterun']['appStoreUrl'],'/works/nazotterun/','方眼紙の前に描いた黒い線の上を、自転車の棒人間と黄色い玉が走る模型')}
        {work_stop(3,'INFINITY REFLECTION','ガラス玉を 1 発撃って、反射の回数を競うブラウザゲームです。','毎日変わる盤面、その日の世界ランキング、反射で進む曲','今日の盤面で遊ぶ','/play/infinity-reflection/','/works/infinity-reflection/','宙に並んだリングの中を、黄色い玉が飛び抜ける模型')}
        {work_stop(4,'すし積む','同じネタの寿司をぶつけて育てる落ち物パズルです。','オンラインの番付、14 言語対応、インストールなしで動く作り','今すぐ遊ぶ','/play/sushitsumu/','/works/sushitsumu/','大きなサーモン、玉子、いくらの寿司の上を、黄色い玉が跳ねていく模型')}
        {work_stop(5,'ドパガキ脱出！！','謎を解かずに、扉ごと壊して出る 3D の脱出ゲームです。','ブラウザで動く 3D、全 200 ステージ、9 種類の操作','今すぐ遊ぶ','/play/dopagaki/','/works/dopagaki/','EXIT の扉を、黄色い玉が突き破る模型')}
        {stop(6,'''<h2>次に作るものを<wbr>お聞かせください</h2><p>iPhone アプリもブラウザゲームも Web サイトも、まだ形になっていない段階からご相談いただけます。</p><div class="run-actions"><a class="btn" href="/contact/">相談する</a><a class="run-link" href="/about/">運営者について</a></div>''','まだ何も描かれていない、白い iPhone と Web サイトの模型','div')}
      </div>
      <nav class="run-nav" aria-label="作ったもの"><a href="#run" data-to="1">弾幕メーカー</a><a href="#run" data-to="2">なぞってラン</a><a href="#run" data-to="3">INFINITY REFLECTION</a><a href="#run" data-to="4">すし積む</a><a href="#run" data-to="5">ドパガキ脱出！！</a></nav>
      <a class="run-skip" href="#services">料金の目安</a>
      <p class="run-loading">3D を読み込んでいます</p>
      <p class="run-coins" aria-live="polite"><i></i><b>0</b> / 12<span>画面を押すと玉が跳ねます</span><span hidden>全部集めました。玉が虹色になります</span><button type="button" class="run-roll" hidden>エンドロールを見る</button></p>
    </div>
    {RUN_PRE}
    <dialog class="roll" id="roll" aria-labelledby="roll-h">
      <form method="dialog"><button class="roll-x" aria-label="閉じる">{ico("x")}</button></form>
      <div class="roll-in">
        <h2 id="roll-h">エンドロール</h2>
        <dl>
          <div><dt>企画・設計・実装</dt><dd>Koshin Studio</dd></div>
          <div><dt>立体の模型</dt><dd>Blender で作り、光を焼き込みました</dd></div>
          <div><dt>動き</dt><dd>three.js</dd></div>
          <div><dt>ロゴの書体</dt><dd>Koshin Pop（自作の書体）</dd></div>
          <div><dt>出演</dt><dd>弾幕メーカー<br>なぞってラン<br>INFINITY REFLECTION<br>すし積む<br>ドパガキ脱出！！</dd></div>
          <div><dt>コインを 12 枚集めた人</dt><dd>あなた</dd></div>
        </dl>
        <div class="roll-end">
          <p class="roll-thanks">最後まで遊んでくださって、<br>ありがとうございます。</p>
          <p>次は、あなたの企画を作らせてください。</p>
          <div class="link-row"><a class="btn" href="/contact/">相談する</a><a class="btn ghost" href="/services/">料金の目安を見る</a></div>
        </div>
      </div>
    </dialog>
  </section>

  <section class="block" id="featured"><div class="wide">
    <div class="sec-head"><div><h2>代表作で担当したこと</h2><p>企画から公開、公開後の運用まで担当したアプリです。</p></div></div>
    {CASES_JA}
  </div></section>

  <section class="block sun" id="services"><div class="wide">
    <div class="sec-head"><div><h2>できることと料金の目安</h2><p>金額は目安です。内容をうかがったうえでお見積もりします。ご相談とお見積もりは無料です。直接のご依頼なので、仲介サイトの手数料はかかりません。</p></div><a class="more-link" href="/services/">くわしく見る</a></div>
    {price_list(SVC_JA)}
  </div></section>

  <section class="block" id="works-teaser"><div class="wide">
    <div class="sec-head"><div><h2>ほかに作ったもの</h2><p>ブラウザですぐ遊べるゲームや診断です。計算機などのツールもあります。</p></div><a class="more-link" href="/works/">すべて見る</a></div>
    <ul class="works cols"><!--works:start-->
    <!--works:end--></ul>
  </div></section>

  <section class="block" id="flow"><div class="wide">
    <div class="sec-head"><div><h2>進め方</h2><p>やり取りはすべてメールで行います。打ち合わせの日程を合わせていただく必要はなく、決まったことが文面で残ります。</p></div></div>
    {flow(FLOW_JA)}
  </div></section>

  <section class="block" id="faq"><div class="wrap">
    <div class="sec-head"><div><h2>よくある質問</h2></div><a class="more-link" href="/services/#faq">すべて見る{ico("arrow-right")}</a></div>
    {faq(FAQ_JA[:5])}
  </div></section>

  <section class="block" id="notes-teaser"><div class="wide">
    <div class="sec-head"><div><h2>制作の過程を記事にしています</h2><p>不具合の原因や測った数字を、制作の記録として公開しています。</p></div><a class="more-link" href="/notes/">すべて読む</a></div>
    <ul class="notes"><!--notes:start-->
    <!--notes:end--></ul>
    <div class="link-row more"><a class="btn ghost" href="/calc/">計算機</a><a class="btn ghost" href="/picks/">比べたもの・買ったもの</a><a class="btn ghost" href="/anime/">アニメ診断ガイド</a></div>
  </div></section>

  <div class="goal">
    <div class="wide">{cta_band('作りたいものをお聞かせください','まだ形になっていない段階でも問題ありません。メールでご相談を受け付けています。','相談する','/contact/')}</div>
    <section class="wordmark" aria-label="Koshin Studio のロゴ">
      <div class="logo-xl"><span class="sr">Koshin Studio</span><!--logo:start-->
      <!--logo:end--></div>
    </section>
  </div>
'''
s=open(R+'/index.html').read()
head=s[:s.index('<body')]; foot=s[s.index('<footer class="site">'):]
T='Koshin Studio：iPhone アプリ・ブラウザゲーム・Web サイトの制作'
D='Koshin Studio は iPhone アプリ、ブラウザゲーム、Web サイトを企画から公開まで作っています。弾幕メーカー、なぞってランなどの制作実績と、料金の目安、制作の記録を載せています。'
head=re.sub(r'<title>[\s\S]*?</title>',f'<title>{T}</title>',head)
head=re.sub(r'<meta name="description" content="[^"]*">',f'<meta name="description" content="{D}">',head)
head=re.sub(r'<meta property="og:title" content="[^"]*">',f'<meta property="og:title" content="{T}">',head)
head=re.sub(r'<meta property="og:description" content="[^"]*">',f'<meta property="og:description" content="{D}">',head)
head=re.sub(r'<link rel="preload" as="image"[^>]*>\n?','',head)
head=re.sub(r'<meta name="theme-color" content="[^"]*">','<meta name="theme-color" content="#1f49c9">',head)   # 最初の画面の青に合わせる
write('/index.html',head+f'''<body class="home biz">
<header class="site"><div class="wrap">
  <a class="logo" href="/"><img class="logo-mark" src="/favicon.svg" alt="" width="28" height="28">Koshin Studio</a>
  <nav></nav>
</div></header>

<main>
{home_main}
</main>

'''+foot)

# ---------- Services ----------
svc_main=f'''  <div class="wide">
    <nav class="crumbs" aria-label="現在地"><a href="/">Koshin Studio</a><i aria-hidden="true">›</i><span aria-current="page">Services</span></nav>
    <header class="page-head">
      <h1>できること</h1>
      <p class="lead">iPhone アプリ、ブラウザゲーム、ツール、Web サイト、自動化の仕組みを制作します。</p>
    </header>
    <section id="price">
      <div class="sec-head"><div><h2>料金の目安</h2><p>金額は目安です。内容をうかがったうえでお見積もりします。ご相談とお見積もりは無料です。直接のご依頼なので、仲介サイトの手数料はかかりません。</p></div></div>
      {price_list(SVC_JA)}
    </section>
  </div>

  <section class="block" id="detail"><div class="wide">
    <div class="sec-head"><div><h2>くわしい内容</h2><p>アカウントやお知らせいただく情報は、<a href="/services/prepare/">ご用意いただくもの</a>にまとめています。</p></div></div>
    {svc_rows(SVC_JA)}
  </div></section>

  <section class="block tint" id="flow"><div class="wide">
    <div class="sec-head"><div><h2>進め方</h2><p>やり取りはすべてメールで行います。打ち合わせの日程を合わせていただく必要はなく、決まったことが文面で残ります。</p></div></div>
    {flow(FLOW_JA)}
  </div></section>

  <section class="block" id="featured"><div class="wide">
    <div class="sec-head"><div><h2>代表作</h2><p>企画から公開、公開後の運用まで担当したアプリです。</p></div><a class="more-link" href="/works/">作ったものをすべて見る</a></div>
    {CASES_JA}
  </div></section>

  <section class="block" id="faq"><div class="wrap">
    <div class="sec-head"><div><h2>よくある質問</h2></div></div>
    {faq(FAQ_JA)}
  </div></section>

  <div class="wide">
    {cta_band('作りたいものをお聞かせください','まだ形になっていない段階でも問題ありません。メールでご相談を受け付けています。','相談する','/contact/')}
  </div>'''
write('/services/index.html',shell('/about/index.html','Services：アプリ・ゲーム・Web サイトの制作と料金の目安 — Koshin Studio','Koshin Studio ができること。料金の目安：iPhone アプリ 5万円から、ブラウザゲーム 1.2万円から、計算機などの小さなツール 5,000円から、Web サイト 1ページ3万円から、自動化・データ収集 3万円から。直接のご依頼なので仲介サイトの手数料はかかりません。進め方とよくある質問。','biz',svc_main))


# ---------- ご相談フォーム ----------
# このページから送る（worker/contact.js の POST /api/contact。Koshin Studio のメールに届き、返信はふつうのメールで返す）。
# 送れなかったときのために、メールアプリの下書きを開く道（mailto）とコピーも残してある
MAIL='koshinstudio88@gmail.com'
ASK_JA=dict(h='ご相談フォーム',p='選んで入力して送ると、Koshin Studio にメールで届きます。決まっていない所は空欄のままで問題ありません。通常 2 日以内に、メールでお返事します。',
 subject='制作のご相談',
 what=('作りたいもの',['iPhone アプリ','ブラウザゲーム・Web アプリ','小さなツール','Web サイト','自動化・データ収集','まだ決まっていない']),
 when=('ご希望の時期',['決まっていない','1か月以内','2〜3か月以内','半年以内']),
 budget=('ご予算の目安',['相談して決めたい','3万円まで','3万〜10万円','10万〜30万円','30万円以上']),
 body=('内容','作りたいものの内容や、参考にされているアプリやサイトなど'),name=('お名前',''),email=('メールアドレス','お返事の宛先です'),
 send='送信する',copy='内容をコピーする',mailapp='メールアプリで送る',lang='ja',
 note='入力した内容は Koshin Studio のメールに届き、お返事のためだけに使います。このサイトには保存しません。',
 sending='送信しています…',done_h='送信しました',done_p='ご相談ありがとうございます。通常 2 日以内に、ご入力のメールアドレスへお返事します。届かない場合は、迷惑メールのフォルダもご確認ください。',done_copy='送った内容',
 e_email='メールアドレスをご確認ください。',e_body='内容をご記入ください。',e_soon='続けての送信はできません。30 秒ほど待ってから、もう一度お試しください。',e_send='送信できませんでした。お手数ですが、下の「メールアプリで送る」か「内容をコピーする」をお使いください。',
 copied='コピーしました。メールに貼り付けて '+MAIL+' までお送りください。',sep='：')
ASK_EN=dict(h='Inquiry form',p='Pick the options, fill in what you can, and send. It reaches Koshin Studio by email. Leave blank anything that is undecided. You will usually get a reply by email within 2 days.',
 subject='Work inquiry',
 what=('What you want to build',['iPhone app','Browser game or web app','Small tool','Website','Automation or data collection','Not decided yet']),
 when=('When you need it',['Not decided','Within 1 month','Within 2 to 3 months','Within 6 months']),
 budget=('Budget range',['Decide after talking','Up to ¥30,000','¥30,000 to ¥100,000','¥100,000 to ¥300,000','Over ¥300,000']),
 body=('Details','What you want to build, and any apps or sites you have in mind as references'),name=('Your name',''),email=('Email address','Where the reply should go'),
 send='Send',copy='Copy the text',mailapp='Send from your mail app',lang='en',
 note='What you enter is delivered to Koshin Studio by email and used only to reply to you. It is not stored on this site.',
 sending='Sending…',done_h='Sent',done_p='Thank you for getting in touch. You will usually get a reply at the address you entered within 2 days. If nothing arrives, please check your spam folder.',done_copy='What you sent',
 e_email='Please check the email address.',e_body='Please fill in the details.',e_soon='Please wait about 30 seconds before sending again.',e_send='It could not be sent. Please use “Send from your mail app” or “Copy the text” below.',
 copied='Copied. Paste it into an email to '+MAIL+'.',sep=': ')
def ask_form(a):
    chips=''.join(f'<label><input type="radio" name="what" value="{v}"><span>{v}</span></label>' for v in a['what'][1])
    opt=lambda xs:''.join(f'<option>{v}</option>' for v in xs)
    msg=' '.join(f'data-{k.replace("_","-")}="{a[k]}"' for k in ('sending','done_h','done_p','done_copy','e_email','e_body','e_soon','e_send'))
    return f'''<form class="ask" id="ask" data-mail="{MAIL}" data-subject="{a['subject']}" data-sep="{a['sep']}" data-copied="{a['copied']}" data-lang="{a['lang']}" {msg} novalidate>
        <h2>{a['h']}</h2>
        <p>{a['p']}</p>
        <fieldset><legend>{a['what'][0]}</legend><div class="chips">{chips}</div></fieldset>
        <div class="ask-two">
          <label><span>{a['when'][0]}</span><select name="when" data-label="{a['when'][0]}">{opt(a['when'][1])}</select></label>
          <label><span>{a['budget'][0]}</span><select name="budget" data-label="{a['budget'][0]}">{opt(a['budget'][1])}</select></label>
        </div>
        <label><span>{a['body'][0]}</span><textarea name="body" rows="5" data-label="{a['body'][0]}" placeholder="{a['body'][1]}"></textarea></label>
        <div class="ask-two">
          <label><span>{a['name'][0]}</span><input type="text" name="name" data-label="{a['name'][0]}" autocomplete="name"></label>
          <label><span>{a['email'][0]}</span><input type="email" name="email" data-label="{a['email'][0]}" autocomplete="email" inputmode="email" placeholder="{a['email'][1]}" required></label>
        </div>
        <label class="ask-hp" aria-hidden="true"><span>Website</span><input type="text" name="website" tabindex="-1" autocomplete="off"></label>
        <div class="link-row"><button class="btn" type="submit">{a['send']}</button><button class="btn ghost" type="button" data-mailapp>{a['mailapp']}</button><button class="btn ghost" type="button" data-copy>{a['copy']}</button></div>
        <p class="note" data-status role="status" aria-live="polite">{a['note']}</p>
      </form>'''
ASK_JS='''<script>
(function(){var f=document.getElementById('ask');if(!f)return;
var D=f.dataset,sep=D.sep,st=f.querySelector('[data-status]'),btn=f.querySelector('button[type=submit]');
function val(n){return f.elements[n].value.trim()}
function what(){var w=f.querySelector('input[name=what]:checked');return w?w.value:''}
function text(){var L=[];
  L.push(f.querySelector('legend').textContent+sep+what());
  ['name','email','when','budget'].forEach(function(n){var e=f.elements[n];L.push(e.dataset.label+sep+e.value)});
  L.push('');L.push(f.elements.body.dataset.label+sep);L.push(f.elements.body.value);return L.join('\\n')}
function subject(){var w=what();return D.subject+(w?' ('+w+')':'')}
function say(t,bad){st.textContent=t;st.classList.toggle('bad',!!bad)}
function mailapp(){location.href='mailto:'+D.mail+'?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(text())}
f.querySelector('[data-mailapp]').addEventListener('click',mailapp);
f.addEventListener('submit',function(e){e.preventDefault();
  if(!/^[^\\s@]+@[^\\s@]+\\.[A-Za-z]{2,}$/.test(val('email'))){say(D.eEmail,1);f.elements.email.focus();return}
  if(val('body').length<5){say(D.eBody,1);f.elements.body.focus();return}
  btn.disabled=true;say(D.sending);
  fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang:D.lang,what:what(),when:val('when'),budget:val('budget'),name:val('name'),email:val('email'),body:f.elements.body.value,website:f.elements.website.value})})
  .then(function(r){return r.json().catch(function(){return {}}).then(function(j){return {s:r.status,j:j}})})
  .then(function(x){btn.disabled=false;
    if(x.s===200&&x.j.ok){var sent=text(),box=document.createElement('div');box.className='ask ask-done';box.setAttribute('role','status');box.tabIndex=-1;
      var h=document.createElement('h2');h.textContent=D.doneH;var p=document.createElement('p');p.textContent=D.doneP;
      var d=document.createElement('details'),sm=document.createElement('summary');sm.textContent=D.doneCopy;var pre=document.createElement('pre');pre.textContent=sent;d.appendChild(sm);d.appendChild(pre);
      box.appendChild(h);box.appendChild(p);box.appendChild(d);f.replaceWith(box);box.focus();return}
    say(x.s===429?D.eSoon:x.j.error==='email'?D.eEmail:x.j.error==='body'?D.eBody:D.eSend,1)})
  .catch(function(){btn.disabled=false;say(D.eSend,1)})});
f.querySelector('[data-copy]').addEventListener('click',function(){var t=text();
  function done(){say(D.copied)}
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,fallback)}else fallback();
  function fallback(){var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(_){}document.body.removeChild(a)}})})();
</script>'''

# ---------- Contact ----------
contact_main=f'''  <div class="wide">
    <nav class="crumbs" aria-label="現在地"><a href="/">Koshin Studio</a><i aria-hidden="true">›</i><span aria-current="page">Contact</span></nav>
    <header class="page-head">
      <h1>お問い合わせ</h1>
      <p class="lead">制作のご相談、記事の誤りのご指摘、ご質問を受け付けています。やり取りはすべてメールで行います。</p>
    </header>
    <div class="contact-grid">
      {ask_form(ASK_JA)}
      <div>
        <h2>メールで直接送る</h2>
        <div class="contact-box"><!--contact:start--><!--contact:end--></div>
        <p class="note">料金の目安は <a href="/services/">Services</a> に、必要になるアカウントや情報は<a href="/services/prepare/">ご用意いただくもの</a>に掲載しています。</p>
        <p class="note">アプリについてのお問い合わせは、アプリごとのページからもお送りいただけます：<a href="/nazotterun/contact/">なぞってラン</a>、<a href="/zentei/contact/">1+1=4 前提パズル</a>。個人情報の取り扱いは<a href="/privacy/">プライバシーポリシー</a>に記載しています。</p>
      </div>
    </div>
  </div>
  {ASK_JS}'''
write('/contact/index.html',shell('/about/index.html','お問い合わせ — Koshin Studio','Koshin Studio へのお問い合わせ。アプリ・ゲーム・Web サイト制作のご相談、記事の誤りのご指摘、ご質問をメールで受け付けています。','biz',contact_main))

# ---------- 英語 ----------
SVC_EN=[
 dict(icon='device-mobile',h='iPhone apps',p='From the idea to App Store review and updates after launch.',
  li=['SwiftUI and SpriteKit','Purchases and ads inside the app','Leaderboards, online play, user posts','Localization and App Store listings'],
  eg='Examples: <a href="/en/works/danmaku-maker/">Danmaku Maker</a>, <a href="/en/works/nazotterun/">Nazotte Run</a>, <a href="/en/works/zentei/">1+1=4: Make the Rule</a>',
  rows=[('iPhone app, simple','Apps with only a few screens','¥50,000'),('iPhone app with more features','Purchases in the app, leaderboards, online play, user posts','¥180,000')]),
 dict(icon='game-controller',h='Browser games and web apps',p='Games and web apps that run without an install, on phones too.',
  li=['2D and 3D games (Canvas, three.js)','Online matches and multiplayer','Leaderboards checked on the server'],
  eg='Examples: <a href="/en/works/draft-party/">Draft Party</a>, <a href="/en/works/negaeri-shogi/">Negaeri Shogi</a>, <a href="/en/works/shindananime/">Anime Type Quiz</a>',
  rows=[('Mini game','One-screen browser games, quizzes','¥12,000'),('Online game or web app','Online matches, leaderboards, 3D','¥100,000')]),
 dict(icon='wrench',h='Small tools',p='Tools that do one job, like a calculator. They run in the browser, so you can put them on a site or share a link.',
  li=['Calculators and simulators','Built so the numbers you enter are not sent anywhere','Easy to use on a phone'],
  eg='Examples: <a href="/en/calc/">gacha and lottery calculators</a>',
  rows=[('Small tool','Calculators, simulators','¥5,000')]),
 dict(icon='browser',h='Websites',p='Sites for a company, a shop or a product, including the setup that helps search engines find them.',
  li=['Design through code','Structured data, sitemaps, multiple languages','Fast pages that read well on phones','Updates after launch'],
  eg='Example: this site, in Japanese and English, over 160 pages',
  rows=[('Website','Sites for a company, a shop or a product (price per page)','¥30,000')]),
 dict(icon='arrows-clockwise',h='Automation and data collection',p='Turning repeated lookups, reports and alerts into something that runs by itself.',
  li=['Crawling and organizing web data','Alerts when a condition is met','Scheduled jobs and error monitoring','Automated builds and releases (GitHub Actions)'],
  eg='Examples: data collection and alerts for <a href="/en/works/torecadash/">Toreca Dash</a>',
  rows=[('Automation and data collection','Crawling, alerts, scheduled jobs','¥30,000')]),
]
FLOW_EN=[('Tell me what you need','Use the form or email to say what you want to build, when you need it and your budget. It is fine if some of it is undecided.'),
 ('Estimate','After hearing the details I send the scope, the price and how the work will go.'),
 ('Build','You see working versions along the way, and I fix what you point out.'),
 ('Launch and after','I handle the release to the App Store or the server. Fixes and new features after launch can be arranged.')]
FAQ_EN=[('Can I just ask a question first?','Yes. Email me even if the idea is not settled yet.'),
 ('How is the price decided?','The prices on this page are starting points. The number of features and screens, and how much work after launch is included, change the total, so I send an estimate after hearing the details.'),
 ('How soon will I get a reply?','Usually within 2 days, by email. If nothing arrives, please check your spam folder and send it again.'),
 ('How do the agreement and payment work?','The order is confirmed when you reply to the estimate email with “Please go ahead with this.” Payment is by bank transfer. For orders under ¥100,000, payment is due in full after delivery. For orders of ¥100,000 or more, half is due at the start and the rest after delivery. If you need a written contract, please ask.'),
 ('Do we need a call or a meeting?','No. Everything from the first inquiry to delivery happens by email. I do not do phone calls or video meetings. Where something needs to be seen, I send a working version or images.'),
 ('Do I have to hand over an account or a password?','No. I never ask for a password. The developer account and servers stay in your name, and you invite me as a member where the work needs it. The details are on <a href="/en/services/prepare/">What to prepare</a>.'),
 ('Do you build Android apps?','Right now I build for iPhone and iPad. If you also need Android, I can suggest building it to run in the browser.')]
CASES_EN=CASES_JA
for a,b in [('iPhone・iPad アプリ','iPhone and iPad app'),('<h3>弾幕メーカー</h3>','<h3>Danmaku Maker</h3>'),('<h3>なぞってラン</h3>','<h3>Nazotte Run</h3>'),
 ('弾幕ステージを作って投稿し、世界中の人が作ったステージを遊べるゲームです。企画から開発、App Store での公開まで担当し、公開後も機能の追加を続けています。','A bullet hell game where players build stages, publish them and play stages made around the world. I took it from the idea to the App Store and keep adding features.'),
 ('<b>ダウンロード</b>2,000 以上','<b>Downloads</b>Over 2,000'),('<b>対応言語</b>10 言語','<b>Languages</b>10'),('<b>対応言語</b>49 言語','<b>Languages</b>49'),
 ('<b>作った機能</b>ステージのエディタ、投稿とランキング、スワイプ弾幕、アプリ内課金','<b>Built</b>Stage editor, publishing and rankings, swipe mode, purchases in the app'),
 ('<b>技術</b>SwiftUI、SpriteKit、Firebase','<b>Stack</b>SwiftUI, SpriteKit, Firebase'),('弾幕メーカーを見る','See Danmaku Maker'),('なぞってランを見る','See Nazotte Run'),
 ('/works/danmaku-maker/','/en/works/danmaku-maker/'),('/works/nazotterun/','/en/works/nazotterun/'),
 ('止まらない棒人間の足元に、指で道を描き続けるランゲームです。ブラウザの試作で遊びを固めてから iPhone アプリにしました。','A runner where the stick figure never stops and you keep drawing the road under its feet. I settled the gameplay in a browser prototype, then built the iPhone app.'),
 ('<b>ステージ</b>全 80 ステージ','<b>Stages</b>80'),
 ('<b>作った機能</b>毎日変わるコースの世界ランキング、最大 4 人の同時プレイ、リプレイ動画の共有、アプリ内課金','<b>Built</b>World rankings on a daily course, races with up to 4 players, replay video sharing, purchases in the app'),
 ('<b>運用</b>ビルドから審査への提出までを GitHub Actions で自動化','<b>Operations</b>Builds and review submissions automated with GitHub Actions'),
 ('danmaku-ja-','danmaku-en-'),
 ('色とりどりの弾の間を自機がすり抜けている弾幕メーカーのプレイ画面','Danmaku Maker gameplay with the ship slipping between colorful bullets'),('ボスが弾幕を撃っている弾幕メーカーのボス戦の画面','A boss fight in Danmaku Maker'),('発射台とパターンを選ぶ弾幕メーカーのエディタ画面','The Danmaku Maker stage editor'),
 ('トゲの間に線を描いて棒人間を通しているなぞってランの画面','Nazotte Run: a line drawn between spikes'),('氷の線の上を棒人間が滑っているなぞってランの画面','Nazotte Run: the runner sliding on an icy line'),('暗闇のステージを走っているなぞってランの画面','Nazotte Run: a dark stage')]:
    assert a in CASES_EN, a[:30]; CASES_EN=CASES_EN.replace(a,b)
en_svc=f'''  <div class="wide">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/en/">Koshin Studio</a><i aria-hidden="true">›</i><span aria-current="page">Services</span></nav>
    <header class="page-head">
      <h1>Services</h1>
      <p class="lead">I build iPhone apps, browser games, tools, websites and automation.</p>
    </header>
    <section id="price">
      <div class="sec-head"><div><h2>Starting prices</h2><p>Prices are starting points in Japanese yen. I send an estimate after hearing the details. Estimates are free. You hire Koshin Studio directly, so there are no marketplace fees.</p></div></div>
      {price_list(SVC_EN,en=True)}
    </section>
  </div>

  <section class="block" id="detail"><div class="wide">
    <div class="sec-head"><div><h2>What is included</h2><p>The accounts and information each kind of work needs are listed on <a href="/en/services/prepare/">What to prepare</a>.</p></div></div>
    {svc_rows(SVC_EN)}
  </div></section>

  <section class="block tint" id="flow"><div class="wide">
    <div class="sec-head"><div><h2>How it works</h2><p>Everything happens by email. There is nothing to schedule, and what we agree on stays in writing.</p></div></div>
    {flow(FLOW_EN)}
  </div></section>

  <section class="block" id="featured"><div class="wide">
    <div class="sec-head"><div><h2>Selected work</h2><p>Apps taken from the idea through launch and the updates after it.</p></div><a class="more-link" href="/en/works/">See all works</a></div>
    {CASES_EN}
  </div></section>

  <section class="block" id="faq"><div class="wrap">
    <div class="sec-head"><div><h2>FAQ</h2></div></div>
    {faq(FAQ_EN)}
  </div></section>

  <div class="wide">
    {cta_band('Tell me what you want to build','It is fine if the idea is still rough. I take inquiries by email.','Get in touch','/en/contact/')}
  </div>'''
write('/en/services/index.html',shell('/en/about/index.html','Services: apps, games and websites, with prices | Koshin Studio','What Koshin Studio builds: iPhone apps (from ¥50,000), browser games (from ¥12,000), small tools (from ¥5,000), websites (from ¥30,000 per page) and automation (from ¥30,000). No marketplace fees. How the work goes, selected work and FAQ.','biz',en_svc,en=True))
en_contact=f'''  <div class="wide">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/en/">Koshin Studio</a><i aria-hidden="true">›</i><span aria-current="page">Contact</span></nav>
    <header class="page-head">
      <h1>Contact</h1>
      <p class="lead">Get in touch about work, corrections to an article, or questions. Everything happens by email.</p>
    </header>
    <div class="contact-grid">
      {ask_form(ASK_EN)}
      <div>
        <h2>Or email directly</h2>
        <div class="contact-box"><a class="ct-main" href="mailto:koshinstudio88@gmail.com?subject=Inquiry">koshinstudio88@gmail.com<span>Send an email</span></a></div>
        <p class="note">Starting prices are on the <a href="/en/services/">Services</a> page, and the accounts and information you will need are on <a href="/en/services/prepare/">What to prepare</a>.</p>
        <p class="note">How personal information is handled is on the <a href="/en/privacy/">privacy page</a>.</p>
      </div>
    </div>
  </div>
  {ASK_JS}'''
write('/en/contact/index.html',shell('/en/about/index.html','Contact | Koshin Studio','Contact Koshin Studio by email about app, game and website work, corrections to an article, or questions.','biz',en_contact,en=True))

# ---------- ご用意いただくもの（アカウントと情報） ----------
# 1 行：dict(icon, h, p, groups=[(見出し, [項目…], 'no' ならうかがわないもの)], note)
APPLE_ENROLL='https://developer.apple.com/jp/programs/enroll/'
APPLE_FEES='https://developer.apple.com/programs/whats-included/jp'
def ext(href,label): return f'<a href="{href}" rel="noopener">{label}</a>'
def points(items): return '<ul class="points">\n'+'\n'.join(f'      <li>{ico(i)}<h3>{h}</h3><p>{p}</p></li>' for i,h,p in items)+'\n    </ul>'
def prep_rows(items):
    out=[]
    for x in items:
        g=''.join(f'<h4>{h}</h4><ul class="one{" no" if kind=="no" else ""}">'+''.join(f'<li>{l}</li>' for l in li)+'</ul>' for h,li,kind in x['groups'])
        note=f'<p class="eg">{x["note"]}</p>' if x.get('note') else ''
        out.append(f'      <section class="svc-row prep" id="{x["id"]}"><h3>{ico(x["icon"])}{x["h"]}</h3><div><p>{x["p"]}</p>{g}{note}</div></section>')
    return '<div class="svc-rows">\n'+'\n'.join(out)+'\n    </div>'
POINTS_JA=[('users','アカウントはお客さまの名義で','アプリの配信、サーバー、ドメインの契約は、お客さまご自身の名義でご用意いただきます。制作が終わったあとも、アプリと売上とデータはお客さまのものとして残ります。'),
 ('lock-key','パスワードはうかがいません','Apple や Google のアカウントのパスワードをうかがうことはありません。作業が必要な所には、メンバーとして招待していただく形で入ります。'),
 ('shield-check','権限はいつでも外せます','招待はお客さまの側でいつでも取り消せます。制作が終わったら外していただいて問題ありません。公開後の運用もご依頼いただく場合は、そのまま残していただきます。')]
PREP_JA=[
 dict(id='app',icon='device-mobile',h='iPhone アプリ',p='App Store での公開には、Apple Developer Program への登録が必要です。登録は Apple のサイトからお客さまご自身で行っていただきます。手順はご案内します。',
  groups=[('必要なアカウント',['Apple Developer Program：年間の登録料は 99 米ドル相当です。金額は'+ext(APPLE_FEES,'Apple のページ')+'でご確認ください','個人で登録すると、App Store の販売元にご本人のお名前が表示されます','法人で登録すると法人名が表示されます。登録には D-U-N-S 番号が必要です（'+ext(APPLE_ENROLL,'登録に必要なもの')+'）'],''),
   ('お願いすること',['App Store Connect の「ユーザとアクセス」から、こちらのメールアドレスを招待していただきます。役割は「App Manager」をお願いしています','アプリの名前、説明文のもとになる情報、アイコンや画像の素材','アプリのサポート先として載せる連絡先'],''),
   ('うかがわないもの',['Apple のアカウントのパスワードと確認コード','クレジットカードの情報'],'no')],
  note='ビルドを送るために、API キーの発行など追加の設定をお願いする場合があります。その際は手順をご案内します。'),
 dict(id='iap',icon='coins',h='アプリ内課金・<wbr>有料アプリ・広告',p='売上を受け取るための契約は、Apple の決まりでアカウントの持ち主ご本人しか同意できません。口座と納税の情報もお客さまの画面で入力していただくので、こちらにお知らせいただく必要はありません。',
  groups=[('お客さまに行っていただくこと',['App Store Connect の「ビジネス」で、有料アプリの契約に同意する','売上を受け取る銀行口座を登録する','納税フォームを提出する'],''),
   ('こちらで行うこと',['課金アイテムやサブスクリプションの登録と価格の設定','アプリ側の購入の処理と、購入の復元','審査に出すための説明と画面写真の用意'],''),
   ('うかがわないもの',['銀行口座の番号','納税に関する情報'],'no')],
  note='売上からは Apple の手数料（30%。条件を満たす場合は 15%）が引かれます。くわしくは'+ext(APPLE_FEES,'Apple のページ')+'をご覧ください。広告を入れる場合は、広告の収益を受け取るアカウント（AdMob など）もお客さまの名義で作成していただきます。'),
 dict(id='server',icon='ranking',h='ランキング・<wbr>オンライン対戦・<wbr>投稿機能',p='データを保存するサーバーが必要です。Firebase や Cloudflare などのサービスを、お客さまの名義でご用意いただきます。どれを使うかは内容に合わせてご提案します。',
  groups=[('必要なアカウント',['Firebase を使う場合は Google アカウント','Cloudflare を使う場合は Cloudflare のアカウント'],''),
   ('お願いすること',['プロジェクトに、こちらのメールアドレスをメンバーとして追加していただきます','利用が増えると料金がかかるサービスでは、お支払い方法をお客さまの画面で登録していただきます'],''),
   ('うかがわないもの',['アカウントのパスワード','お支払いの情報'],'no')]),
 dict(id='game',icon='game-controller',h='ブラウザゲーム・<wbr>小さなツール',p='アカウントのご用意は、ほとんどの場合必要ありません。完成したものはファイル一式でお渡しするか、公開まで対応します。',
  groups=[('お願いすること',['ゲームやツールの内容（ルール、計算の式、参考にされているもの）','ロゴやキャラクターなどの素材があれば、そのデータ','お客さまのサイトに置く場合は、そのページの URL'],''),
   ('必要なアカウント',['こちらで公開まで行う場合のみ、公開先のサービス（Cloudflare Pages など）のアカウント'],'')]),
 dict(id='site',icon='browser',h='Web サイト',p='ドメインとサーバーは、お客さまの名義で契約していただきます。まだお持ちでない場合は、取得の手順をご案内します。',
  groups=[('必要なアカウント',['ドメイン：すでにお持ちの場合は、管理しているサービスの名前をお知らせください','サーバー、または公開先のサービス','検索での表示を確認する Google Search Console（任意）'],''),
   ('お願いすること',['載せる文章、写真、ロゴ','会社やお店の情報（名前、所在地、連絡先、営業時間など）','公開先のサービスに、こちらをメンバーとして追加していただきます。招待の仕組みがないサービスでは、作業用のアカウントを作っていただきます'],''),
   ('うかがわないもの',['ふだんお使いのパスワード','お支払いの情報'],'no')]),
 dict(id='auto',icon='arrows-clockwise',h='自動化・<wbr>データ収集',p='対象のサイトやサービスと、結果の届け先をうかがいます。対象のサイトの利用規約を確認し、収集が認められていない場合はお受けできません。',
  groups=[('お願いすること',['対象のサイトやサービスの URL と、集めたい項目','結果の届け先（メール、Slack、スプレッドシートなど）','ログインが必要なサービスでは、作業用のアカウントか、お客さまの側で発行した API キー'],''),
   ('うかがわないもの',['ふだんお使いのアカウントのパスワード'],'no')],
  note='API キーは、作業が終わったあとにお客さまの側で作り直していただけます。'),
]
prep_main=f"""  <div class="wide">
    <nav class="crumbs" aria-label="現在地"><a href="/">Koshin Studio</a><i aria-hidden="true">›</i><a href="/services/">Services</a><i aria-hidden="true">›</i><span aria-current="page">ご用意いただくもの</span></nav>
    <header class="page-head">
      <h1>ご用意いただくもの</h1>
      <p class="lead">ご依頼の内容ごとに、必要になるアカウントと、お知らせいただく情報をまとめました。</p>
    </header>
    <section id="policy">
      {points(POINTS_JA)}
    </section>
  </div>

  <section class="block" id="detail"><div class="wide">
    <div class="sec-head"><div><h2>作るものごとの内容</h2><p>ここにないサービスを使う場合も、同じ考え方で進めます。</p></div></div>
    {prep_rows(PREP_JA)}
    <p class="note">お知らせいただいた個人情報の取り扱いは<a href="/privacy/">プライバシーポリシー</a>に記載しています。</p>
  </div></section>

  <div class="wide">
    {cta_band('わからない所はご相談ください','アカウントの作り方や登録の手順も、ご相談の際にご案内します。','相談する','/contact/')}
  </div>"""
write('/services/prepare/index.html',shell('/about/index.html','ご用意いただくもの：必要なアカウントと情報 — Koshin Studio','Koshin Studio にアプリやゲーム、Web サイトの制作をご依頼いただく際に、必要になるアカウントとお知らせいただく情報のまとめ。アカウントはお客さまの名義でご用意いただき、パスワードはうかがいません。','biz',prep_main))

POINTS_EN=[('users','Accounts stay in your name','The developer account, servers and domain are set up in your own name. After the work is done, the app, the revenue and the data remain yours.'),
 ('lock-key','No passwords','I never ask for the password of your Apple or Google account. Where the work needs access, you invite me as a member.'),
 ('shield-check','You can remove access any time','You can cancel the invitation whenever you like. Remove it once the work is done, or leave it in place if you also want updates after launch.')]
PREP_EN=[
 dict(id='app',icon='device-mobile',h='iPhone apps',p='Releasing on the App Store requires enrollment in the Apple Developer Program. You enroll on Apple’s site yourself, and I walk you through the steps.',
  groups=[('Accounts you need',['Apple Developer Program: the annual fee is 99 US dollars or the local equivalent. See '+ext('https://developer.apple.com/programs/whats-included/','Apple’s page')+' for the current price','Enrolling as an individual shows your legal name as the seller on the App Store','Enrolling as an organization shows the legal entity name and requires a D-U-N-S number'],''),
   ('What I ask you to do',['Invite my email address from Users and Access in App Store Connect, with the App Manager role','Send the app name, the information for the description, and icon or image assets','Give a support contact to show on the App Store'],''),
   ('What I never ask for',['Your Apple account password or verification codes','Credit card details'],'no')],
  note='To upload builds I may ask for one more setting, such as creating an API key. I send the steps when that is needed.'),
 dict(id='iap',icon='coins',h='In-app purchases, paid apps and ads',p='Apple only lets the account holder accept the agreement needed to receive sales. You also enter the bank and tax details on your own screen, so you do not need to send them to me.',
  groups=[('What you do',['Accept the Paid Apps Agreement under Business in App Store Connect','Add the bank account that receives the proceeds','Submit the tax forms'],''),
   ('What I do',['Set up the purchase items or subscriptions and their prices','Build the purchase flow in the app, including restoring purchases','Prepare the notes and screenshots for review'],''),
   ('What I never ask for',['Bank account numbers','Tax information'],'no')],
  note='Apple takes a commission from sales (30%, or 15% when you qualify). See '+ext('https://developer.apple.com/programs/whats-included/','Apple’s page')+' for details. If the app shows ads, the account that receives ad revenue, such as AdMob, is also created in your name.'),
 dict(id='server',icon='ranking',h='Leaderboards, online play and user posts',p='These features need a server to store data. A service such as Firebase or Cloudflare is set up in your name, and I suggest which one fits the project.',
  groups=[('Accounts you need',['A Google account if the project uses Firebase','A Cloudflare account if it uses Cloudflare'],''),
   ('What I ask you to do',['Add my email address to the project as a member','Where a service charges as usage grows, register the payment method on your own screen'],''),
   ('What I never ask for',['Account passwords','Payment details'],'no')]),
 dict(id='game',icon='game-controller',h='Browser games and small tools',p='In most cases you do not need any account. You receive the finished files, or I handle the release as well.',
  groups=[('What I ask you to do',['Describe the game or tool: the rules, the formulas, anything you have in mind as a reference','Send a logo or character art if you have it','Give the URL of the page if it will sit on your own site'],''),
   ('Accounts you need',['Only if I handle the release: an account on the hosting service, such as Cloudflare Pages'],'')]),
 dict(id='site',icon='browser',h='Websites',p='The domain and the hosting are contracted in your name. If you do not have them yet, I send the steps for getting them.',
  groups=[('Accounts you need',['A domain. If you already have one, tell me which service manages it','Hosting, or the service the site is published on','Google Search Console, to check how the site shows in search (optional)'],''),
   ('What I ask you to do',['Send the text, photos and logo','Send the company or shop details: name, address, contact, opening hours','Add me as a member on the hosting service. If it has no invitations, create a separate account for the work'],''),
   ('What I never ask for',['Passwords you use every day','Payment details'],'no')]),
 dict(id='auto',icon='arrows-clockwise',h='Automation and data collection',p='I ask which sites or services are involved and where the results should go. I check the terms of the target site and cannot take the work if collecting the data is not allowed.',
  groups=[('What I ask you to do',['Give the URLs of the sites or services and the fields you want collected','Say where the results should go: email, Slack, a spreadsheet','For services that need a login, provide a separate account for the work or an API key you issue yourself'],''),
   ('What I never ask for',['The password of an account you use every day'],'no')],
  note='You can replace the API key yourself once the work is done.'),
]
en_prep=f"""  <div class="wide">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/en/">Koshin Studio</a><i aria-hidden="true">›</i><a href="/en/services/">Services</a><i aria-hidden="true">›</i><span aria-current="page">What to prepare</span></nav>
    <header class="page-head">
      <h1>What to prepare</h1>
      <p class="lead">The accounts each kind of work needs, and the information I ask you for.</p>
    </header>
    <section id="policy">
      {points(POINTS_EN)}
    </section>
  </div>

  <section class="block" id="detail"><div class="wide">
    <div class="sec-head"><div><h2>By kind of work</h2><p>Services not listed here are handled the same way.</p></div></div>
    {prep_rows(PREP_EN)}
    <p class="note">How personal information is handled is on the <a href="/en/privacy/">privacy page</a>.</p>
  </div></section>

  <div class="wide">
    {cta_band('Ask about anything that is unclear','I also explain how to create the accounts and enroll when you get in touch.','Get in touch','/en/contact/')}
  </div>"""
write('/en/services/prepare/index.html',shell('/en/about/index.html','What to prepare: accounts and information | Koshin Studio','The accounts and information needed when you hire Koshin Studio for an app, a game or a website. Accounts stay in your name, and you are never asked for a password.','biz',en_prep,en=True))
