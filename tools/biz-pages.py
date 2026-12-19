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
FLOW_JA=[('ご相談','作りたいものとご希望の時期、ご予算をメールでお知らせください。決まっていないことがあっても問題ありません。'),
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
home_main=f'''
  <div class="wide">
    <section class="home-hero" id="hero">
      <h1><span>アプリも</span><span>ゲームも</span><span>Web サイトも、</span><br class="pc"><span>企画から</span><span>公開まで</span><span>作ります。</span></h1>
      <div class="hero-text">
        <p class="lead">Koshin Studio は iPhone アプリ、ブラウザゲーム、Web サイトを制作しています。このサイトで公開しているアプリやゲームが、そのまま制作実績です。</p>
        <div class="lp-cta"><a class="btn" href="/contact/">相談する</a><a class="btn ghost" href="/works/">作ったものを見る</a></div>
        <p class="lp-proof">{ico('seal-check')}アプリ {N_APPS} 本、ブラウザゲーム {N_GAMES} 本を公開中</p>
      </div>
      <figure class="hero-fig">
        <div class="hero-shots">
          <div class="wide-shot">{pic('/assets/nazotterun-wide',1200,675,'鉛筆で描いた線の上を棒人間が走る、なぞってランのキービジュアル',True)}</div>
          <div class="phone-shot">{pic('/assets/shots/danmaku-ja-play_hell',560,1214,'弾幕メーカーのプレイ画面')}</div>
        </div>
        <figcaption>制作したアプリ：<a href="/works/nazotterun/">なぞってラン</a>（左）、<a href="/works/danmaku-maker/">弾幕メーカー</a>（右）</figcaption>
      </figure>
    </section>
  </div>

  <section class="block tint" id="featured"><div class="wide">
    <div class="sec-head"><div><h2>代表作</h2><p>企画から公開、公開後の運用まで担当したアプリです。</p></div></div>
    {CASES_JA}
  </div></section>

  <section class="block" id="services"><div class="wide">
    <div class="sec-head"><div><h2>できることと料金の目安</h2><p>金額は目安です。内容をうかがったうえでお見積もりします。ご相談とお見積もりは無料です。直接のご依頼なので、仲介サイトの手数料はかかりません。</p></div><a class="more-link" href="/services/">くわしく見る</a></div>
    {price_list(SVC_JA)}
  </div></section>

  <section class="block tint" id="works-teaser"><div class="wide">
    <div class="sec-head"><div><h2>ほかに作ったもの</h2><p>ブラウザですぐ遊べるゲームや診断です。計算機などのツールもあります。</p></div><a class="more-link" href="/works/">すべて見る</a></div>
    <ul class="works cols"><!--works:start-->
    <!--works:end--></ul>
  </div></section>

  <section class="block" id="flow"><div class="wide">
    <div class="sec-head"><div><h2>進め方</h2></div></div>
    {flow(FLOW_JA)}
  </div></section>

  <section class="block tint" id="notes-teaser"><div class="wrap">
    <div class="sec-head"><div><h2>制作の過程を記事にしています</h2><p>不具合の原因や測った数字を、制作の記録として公開しています。</p></div><a class="more-link" href="/notes/">すべて読む</a></div>
    <ul class="notes"><!--notes:start-->
    <!--notes:end--></ul>
    <div class="link-row more"><a class="btn ghost" href="/calc/">計算機</a><a class="btn ghost" href="/picks/">比べたもの・買ったもの</a><a class="btn ghost" href="/anime/">アニメ診断ガイド</a></div>
  </div></section>

  <div class="wide block">
    {cta_band('作りたいものをお聞かせください','まだ形になっていない段階でも問題ありません。メールでご相談を受け付けています。','相談する','/contact/')}
  </div>

  <section class="wordmark" aria-label="Koshin Studio のロゴ">
    <div class="logo-xl"><span class="sr">Koshin Studio</span><!--logo:start-->
    <!--logo:end--></div>
  </section>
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
head=head.replace('</head>','<link rel="preload" as="image" href="/assets/nazotterun-wide.webp" type="image/webp">\n</head>')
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
FAQ_JA=[('相談だけでも大丈夫ですか','はい。作りたいものが固まっていない段階でもご相談いただけます。メールで内容をお知らせください。'),
 ('料金はどう決まりますか','このページの金額は目安です。機能や画面の数、公開後の運用をどこまで含めるかで変わるため、内容をうかがったうえでお見積もりします。'),
 ('どのくらいの期間でできますか','内容によって変わります。ご相談の際にご希望の時期をお知らせください。'),
 ('公開したあとの修正や運用もお願いできますか','はい、対応します。このサイトで公開しているアプリも、公開後に機能の追加と不具合の修正を続けています。'),
 ('Android アプリは作れますか','現在は iPhone・iPad 向けのアプリを制作しています。Android でも使いたい場合は、ブラウザで動く形での制作をご提案できます。')]
def faq(items): return '<div class="faq">\n'+'\n'.join(f'      <details><summary>{q}{ico("plus")}</summary><div class="a"><p>{a}</p></div></details>' for q,a in items)+'\n    </div>'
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
    <div class="sec-head"><div><h2>くわしい内容</h2></div></div>
    {svc_rows(SVC_JA)}
  </div></section>

  <section class="block tint" id="flow"><div class="wide">
    <div class="sec-head"><div><h2>進め方</h2></div></div>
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

# ---------- Contact ----------
contact_main=f'''  <div class="wide">
    <nav class="crumbs" aria-label="現在地"><a href="/">Koshin Studio</a><i aria-hidden="true">›</i><span aria-current="page">Contact</span></nav>
    <header class="page-head">
      <h1>お問い合わせ</h1>
      <p class="lead">制作のご相談、記事の誤りのご指摘、ご質問はメールで受け付けています。</p>
    </header>
    <div class="contact-grid">
      <div>
        <div class="contact-box"><!--contact:start--><!--contact:end--></div>
        <p class="note">アプリについてのお問い合わせは、アプリごとのページからもお送りいただけます：<a href="/nazotterun/contact/">なぞってラン</a>、<a href="/zentei/contact/">1+1=4 前提パズル</a>。個人情報の取り扱いは<a href="/privacy/">プライバシーポリシー</a>に記載しています。</p>
      </div>
      <div>
        <h2>ご相談の際に教えていただきたいこと</h2>
        <ul>
          <li>作りたいもの（アプリ、ゲーム、Web サイト、自動化など）</li>
          <li>ご希望の時期</li>
          <li>ご予算の目安</li>
          <li>参考にされているアプリやサイトがあれば、その名前</li>
        </ul>
        <p>すべてが決まっていなくても問題ありません。料金の目安は <a href="/services/">Services</a> に掲載しています。</p>
      </div>
    </div>
  </div>'''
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
FLOW_EN=[('Tell me what you need','Email what you want to build, when you need it and your budget. It is fine if some of it is undecided.'),
 ('Estimate','After hearing the details I send the scope, the price and how the work will go.'),
 ('Build','You see working versions along the way, and I fix what you point out.'),
 ('Launch and after','I handle the release to the App Store or the server. Fixes and new features after launch can be arranged.')]
FAQ_EN=[('Can I just ask a question first?','Yes. Email me even if the idea is not settled yet.'),
 ('How is the price decided?','The prices on this page are starting points. The number of features and screens, and how much work after launch is included, change the total, so I send an estimate after hearing the details.'),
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
    <div class="sec-head"><div><h2>What is included</h2></div></div>
    {svc_rows(SVC_EN)}
  </div></section>

  <section class="block tint" id="flow"><div class="wide">
    <div class="sec-head"><div><h2>How it works</h2></div></div>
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
      <p class="lead">Email me about work, corrections to an article, or questions.</p>
    </header>
    <div class="contact-grid">
      <div>
        <div class="contact-box"><a class="ct-main" href="mailto:koshinstudio88@gmail.com?subject=Inquiry">koshinstudio88@gmail.com<span>Send an email</span></a></div>
        <p class="note">How personal information is handled is on the <a href="/en/privacy/">privacy page</a>.</p>
      </div>
      <div>
        <h2>For work inquiries, please include</h2>
        <ul>
          <li>What you want to build (app, game, website, automation)</li>
          <li>When you need it</li>
          <li>Your budget range</li>
          <li>Apps or sites you have in mind as references</li>
        </ul>
        <p>It is fine if not everything is decided. Starting prices are on the <a href="/en/services/">Services</a> page.</p>
      </div>
    </div>
  </div>'''
write('/en/contact/index.html',shell('/en/about/index.html','Contact | Koshin Studio','Contact Koshin Studio by email about app, game and website work, corrections to an article, or questions.','biz',en_contact,en=True))
