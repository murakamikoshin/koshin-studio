# 別のリポジトリのゲームを自分のドメインで中継するとき、無い meta タグだけ足す：Cloudflare Workers の HTMLRewriter で説明文・共有カード・構造化データを補う

> 別リポジトリから別の Pages に出したゲームを Worker で自分のドメインに中継し、作品の側に無い description・OGP・twitter:card・構造化データだけを HTMLRewriter で足す。meta を覚えて head の onEndTag で足すコード、組になる札は組で足す決まり、Miniflare で 2 種類の HTML に当てた結果（12 行足した／6 行だけ足した）、JPEG の SOF から幅と高さを読む関数、HEAD~1 ではなく github.event.before で worker/ の変更を見る判定。

- URL: https://koshinstudio.com/notes/worker-meta-fill/
- 公開: 2026-12-28
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  書いた人：Koshin (https://koshinstudio.com/about/#operator)（Web エンジニア・アプリエンジニア）　公開：2026-12-28
Koshin Studio 開発の記録 ／ 2026年12月

  このサイトのゲームは、それぞれ別のリポジトリから別の Cloudflare Pages（*.pages.dev）に出しています。koshinstudio.com/play/<作品>/ で遊べるのは、前に立てた Worker が中身を中継しているからです。住所が揃うので、ハイスコアや設定（localStorage）もサイトと同じ場所に残ります。

  困っていたのは、遊ぶ画面の <head> の中身が作品ごとにばらばらだったことです。中継のコードのコメントには「共有カードの絵が無い作品があり、どの作品にも構造化データが無かった」と書いてあります。2026 年 12 月 25 日に、中継が作品の側に無い札（meta タグや構造化データ）だけを足すようにしました。作品の側が自分で書いた説明文や画像は上書きしません。HTMLRewriter での書き方と、手元で動かして確かめた結果、表をビルドで書き出すところ、出し方で直したことを書きます。

  この記事は、このサイトのリポジトリの 2026 年 12 月 25 日のコミット cab14e9 のコード（worker/index.js・worker/meta.js・build.mjs・.github/workflows/deploy.yml）から書いています。「試した結果」の出力は、2026 年 12 月 28 日に Miniflare 3.20250718.3 で Worker を手元で動かし、作品の側の HTML を試しに作った 2 種類に差し替えて取ったものです。本番の遊ぶ画面の出力ではありません。

## なぜ中継で足すのか

  作品の側で 1 つずつ直す手もありますが、作品は別々のリポジトリにあり、増えるたびに同じことを書くことになります。中継はすべての遊ぶ画面の手前に立っているので、ここで一度書けば全部に効きます。

  もう 1 つ、検索に載せる場所の問題があります。作品の側（*.pages.dev）は noindex のままにしていて、同じものが 2 か所で検索に載らないようにしています。中継は前から、koshinstudio.com を通ったときだけ noindex を外し、canonical を自分の住所に向け直していました。今回の変更はその続きで、同じ HTMLRewriter の中に「無ければ足す」を加えたものです。

  足すものは次のとおりです。

- description

- og:title・og:description・og:image（幅と高さも）・og:type・og:url・og:site_name

- twitter:card（画像をこちらで足したときだけ）

- robots（大きい画像と長い抜粋を出してよい、という指定）

- 構造化データ（VideoGame か WebApplication と、パンくず）

## 仕組み：meta を読みながら覚え、head の閉じタグの手前で足す

  HTMLRewriter は HTML を頭から流しながら書き換えます。全体を読み込んでから DOM を組むわけではないので、「あるかどうか」を先に調べることはできません。そこで、<meta> を通るたびに名前を覚えておき、</head> が来たところで、覚えていない札だけを差し込みます。<head> の中の <meta> は、どれも閉じタグより前に流れてくるので、閉じタグの時点で覚えた一覧は揃っています。

  const seen = {};
res = new HTMLRewriter()
  .on('meta', { element(e) {
    const name = (e.getAttribute('name') || e.getAttribute('property') || '').toLowerCase();
    if (name === 'robots') {
      if (/noindex/i.test(e.getAttribute('content') || '')) e.remove(); else seen.robots = true;
    } else if (name && (e.getAttribute('content') || '').trim()) seen[name] = true;
  } })
  .on('script[type="application/ld+json" i]', { element() { seen.ld = true; } })
  .on('link[rel="canonical" i]', { element(e) { hasCanonical = true; e.setAttribute('href', self); } })
  .on('head', { element(e) { e.onEndTag((end) => {
    if (!hasCanonical) end.before(`<link rel="canonical" href="${self}">`, { html: true });
    let fill = '';
    /* 札を足すのに失敗しても、ゲームは返す */
    try { fill = metaFill(meta, self, seen); } catch (_) { fill = ''; }
    if (fill) end.before(fill + '\n', { html: true });
  }); } })
  .transform(res);
  ポイントは 3 つあります。name と property を同じ表で覚えるので、og:image も description も同じ書き方で済みます。content が空の札は「無い」と数えるので、空の description が置いてあるだけの作品にも説明文が入ります（空の札は消さないので、その場合は 2 つ並びます）。noindex の robots は消すだけで「見た」ことにはしないので、閉じタグの所で index の robots が代わりに入ります。

  足す札を作る関数はこうです。作品ごとの名前・説明・画像は、別のファイル（meta.js）の表から引きます。

  const escAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function metaFill(meta, self, seen) {
  if (!meta) return '';
  const out = [];
  if (!seen.description && meta.desc) out.push(`<meta name="description" content="${escAttr(meta.desc)}">`);
  if (!seen.robots) out.push('<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">');
  if (!seen['og:title'] && meta.name) out.push(`<meta property="og:title" content="${escAttr(meta.name)}">`);
  if (!seen['og:description'] && meta.desc) out.push(`<meta property="og:description" content="${escAttr(meta.desc)}">`);
  if (!seen['og:type']) out.push('<meta property="og:type" content="website">');
  if (!seen['og:url']) out.push(`<meta property="og:url" content="${escAttr(self)}">`);
  if (!seen['og:site_name']) out.push('<meta property="og:site_name" content="Koshin Studio">');
  if (!seen['og:image'] && meta.image) {
    out.push(`<meta property="og:image" content="${escAttr(meta.image)}">`);
    if (meta.imageW && meta.imageH) out.push(`<meta property="og:image:width" content="${meta.imageW}">`, `<meta property="og:image:height" content="${meta.imageH}">`);
    /* 絵をこちらで足したときだけ、大きいカードにする */
    if (!seen['twitter:card']) out.push('<meta name="twitter:card" content="summary_large_image">');
  }
  /* </script> を閉じさせない（JSON の中の < を逃がす） */
  if (!seen.ld && meta.ld) out.push(`<script type="application/ld+json">${meta.ld.replace(/</g, '\\u003c')}</script>`);
  return out.join('\n');
}

## 足さない所を決めておく

  「無ければ足す」は、足す範囲を狭くしておかないと、作品の側の意図を壊します。中継のコードで決めているのは次の 5 つです。

- 入口のページだけ。パスが / か /index.html で、応答が 200 のときだけ表を引きます。ゲームの中の別の HTML や、エラーのページには足しません

- 表に無い作品には何もしない。metaFill は表が無ければ空の文字列を返します

- twitter:card は画像とセット。作品の側が画像を持っていて、小さいカード（summary）を選んでいるなら、そのままにします。大きいカードにするのは、画像をこちらで足したときだけです

- 属性と JSON は逃がす。説明文に " や < が入っても属性が壊れないように escAttr を通し、構造化データの中の < は \u003c にして、文中の </script> で script が閉じないようにします

- 失敗してもゲームは返す。札を作る所は try で囲んであり、例外が出たら何も足さずに元の HTML を流します

  応答の頭（ヘッダー）でも同じ考え方をしています。X-Robots-Tag は消し、HSTS はいつも付けます。X-Content-Type-Options・Referrer-Policy・X-Permitted-Cross-Domain-Policies は、作品の側に無いときだけ足します。埋め込みの可否や CSP は作品ごとに事情が違うので、中継では足していません。

## 試した結果：何も無いページと、一部を自分で書いたページ

  本番に出す前に動きを見たいときは、Miniflare（Workers の実行環境を手元で動かすもの）で Worker を起動し、外へ出る fetch を差し替えると、作品の側の HTML を好きな形にできます。今回はこの 2 つを用意しました。

- A（/play/infinity-reflection/ に当てる）：charset と title と <meta name="robots" content="noindex"> だけ

- B（/play/sushitsumu/ に当てる）：自分で書いた description、og:image、twitter:card が summary、canonical が *.pages.dev を向いている

  // npm i miniflare@3 してから node run.mjs（worker/ の写しを w/ に置いた）
import { Miniflare } from 'miniflare';
const pages = {
  'infinity-reflection.pages.dev': `<!doctype html><html><head><meta charset="utf-8"><title>INFINITY REFLECTION</title><meta name="robots" content="noindex"></head><body></body></html>`,
  'sushitsumu.pages.dev': `<!doctype html><html><head><meta charset="utf-8"><title>すし積む</title><meta name="description" content="作品側が書いた説明"><meta property="og:image" content="https://sushitsumu.pages.dev/og.png"><meta name="twitter:card" content="summary"><link rel="canonical" href="https://sushitsumu.pages.dev/"></head><body></body></html>`,
};
const mf = new Miniflare({
  modules: true, scriptPath: 'w/index.js', modulesRoot: 'w',
  modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }],
  compatibilityDate: '2024-01-01',
  /* Worker の中の fetch は、全部ここに来る */
  outboundService: (req) => new Response(pages[new URL(req.url).host] ?? 'x', {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' } }),
});
for (const p of ['/play/infinity-reflection/', '/play/sushitsumu/']) {
  const r = await mf.dispatchFetch('https://koshinstudio.com' + p);
  console.log(p, r.status, r.headers.get('x-robots-tag'), (await r.text()).split('</head>')[0]);
}
await mf.dispose();
  scriptPath にリポジトリの外のフォルダを直接渡したところ、can't use ".." to break out of starting directory で起動しませんでした。worker/ を実行する場所の下に写し、modulesRoot をそこにしたら動きました。

  結果はこうでした。どちらも応答は 200 で、X-Robots-Tag は消えていました。

    札 | A（何も無い） | B（一部を自分で書いた）

      canonical | 足した | 住所を koshinstudio.com に書き換えた

      robots | noindex を消し、index を足した | 足した

      description | 足した | 作品側のまま

      og:title・og:description・og:type・og:url・og:site_name | 足した | 足した

      og:image（幅・高さ） | 足した（1600×900） | 作品側のまま（幅・高さも足さない）

      twitter:card | summary_large_image を足した | 作品側の summary のまま

      構造化データ | 足した | 足した

      足した行の数 | canonical 1 行、meta 12 行、script 1 つ | meta 6 行、script 1 つ

  B の og:image は作品側の画像のまま残り、幅と高さも足されていません。表の幅と高さは表の画像のものなので、作品側の画像に付けると数字が食い違います。足すときは画像と組で足し、足さないときは組ごと足さない形になっています。

## 表はビルドで書き出す：作品一覧から作り、JPEG の大きさも読む

  中継が引く表（worker/meta.js）は手で書いていません。サイトのビルド（build.mjs）が、作品の一覧（data/works.json）から、遊ぶ画面が /play/ か /app/ にある作品を拾って書き出します。いまは 9 作品ぶんです。説明文は紹介ページと同じ文を使うので、紹介ページと遊ぶ画面で書いてあることが食い違いません。

  og:image:width と og:image:height は、画像ファイルを開いて JPEG の SOF（フレームの始まり）の印から読んでいます。ライブラリは使っていません。

  const jpegSize = (file) => {
  try {
    const b = readFileSync(file);
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  } catch (e) { /* 無ければ書かない */ }
  return null;
};
  0xC4（ハフマン表）、0xC8（予約）、0xCC（算術符号の表）は同じ範囲にありますが SOF ではないので除きます。SOF の中は、印の 2 バイト・長さ 2 バイト・精度 1 バイトのあとに、高さ・幅の順で 2 バイトずつ並んでいます。だから i + 5 が高さ、i + 7 が幅です。読めなかったときは幅と高さを書かないだけで、ビルドは止めません。

  書き出しは、中身が前と同じならファイルに触らないようにしています。ビルドを回しただけで worker/meta.js が変わったことにならないので、次に書く「worker/ が変わったときだけ出す」判定とぶつかりません。

  const f = here + '/worker/meta.js';
if (!existsSync(f) || readFileSync(f, 'utf8') !== out) writeFileSync(f, out);
  中継のテスト（node worker/test.mjs）では、中継している作品が全部表にあること、説明文が 30 文字以上あること、構造化データが JSON として読めて、住所が https://koshinstudio.com/<play か app>/<作品>/ になっていて、パンくずが入っていることを確かめています。デプロイのワークフローでは、このテストが通ってから中継を出します。

## 出し方で直したこと：まとめて push すると worker/ の変更を見落とす

  中継は worker/ が変わったときだけ出すようにしています。同じコミットで、その判定も直しました。前は直前の 1 コミットとだけ比べていました。

  # 前
if git diff --name-only HEAD~1 HEAD 2>/dev/null | grep -q '^worker/' || ...; then
  何本かのコミットをまとめて push すると、HEAD~1 との差は最後の 1 本の分だけです。worker/ を変えたのが途中のコミットなら、判定は「変わっていない」になって中継が出ません。push の前の位置（github.event.before）から比べるように直しました。

  # 後
base="${{ github.event.before }}"
git cat-file -e "${base}^{commit}" 2>/dev/null || base=HEAD~1
if git diff --name-only "$base" HEAD 2>/dev/null | grep -q '^worker/' || [ "${{ github.event_name }}" = workflow_dispatch ]; then
  cd worker && npx -y wrangler@3 deploy
else echo "worker/ は変わっていないので飛ばす"; fi
  git cat-file -e は、その位置のコミットが手元にあるかを確かめています。新しいブランチを作ったときの before は 0 が並んだ値になり、手動で動かしたとき（workflow_dispatch）は空になるので、そのときは前と同じ HEAD~1 に戻します。このワークフローは sitemap の更新日のために actions/checkout を fetch-depth: 0（履歴を全部取る）にしているので、before のコミットは手元にあります。既定の浅い clone（depth 1）のままだと手元に無いので、HEAD~1 に戻ってしまい、直した意味が無くなります。

## 同じことをするときに確かめたい 5 つ

- 閉じタグの所で足す。HTMLRewriter は先を見られないので、meta を通るたびに覚え、head の onEndTag で足す

- name と property を同じ表で覚え、空の content は無いと数える。noindex の robots は消すだけにして、代わりを閉じタグで入れる

- 組になる札は組で足す。og:image と幅・高さ、画像と twitter:card の大きさ

- 失敗しても元の HTML は返す。中継が足すのは検索と共有のための札で、ゲームが開かなくなるほうがずっと困る

- 中継を出す判定は push 全体で見る。github.event.before から比べ、そのコミットが手元にあるだけの履歴を取っておく

  中継の住所まわりでは、ほかに Cloudflare Pages のプロジェクト名と *.pages.dev の住所が違った件 (https://koshinstudio.com/notes/pages-dev-name-taken/)も書いています。
