/* ============================================================
   サイトの組み立て
     ・ゲーム本体と絵を、配る形に並べる
     ・data/*.json から、一覧のページを書き出す
   作品が増えたら data/works.json に一行足して、これを走らせるだけ。
       node site/build.mjs
   ============================================================ */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const here = import.meta.dirname;
import { strip as bxStrip, apply as bxApply } from './tools/phrase.mjs';
/* 文節の切れ目（<wbr class="bx">）は、いったん全部はがしてから組み立てる。最後に入れ直す（このファイルの末尾） */
for (const f of walk(here)) { const s0 = readFileSync(f, 'utf8'); const s1 = bxStrip(s0); if (s1 !== s0) writeFileSync(f, s1); }
const ICONS = JSON.parse(readFileSync(here + '/data/icons.json', 'utf8'));

/* 公開先。独自ドメインを繋いだら data/site.json の url を書き換える。
   canonical・og・sitemap・feed・構造化データが全部ここを見ているので、
   直すのはその一箇所でよい。一度だけ試したい時は SITE_URL= で上書きできる */
const SITE = (process.env.SITE_URL
  || (existsSync(here + '/data/site.json')
      ? (JSON.parse(readFileSync(here + '/data/site.json', 'utf8')).url || '')
      : '')
  || 'https://koshin-studio.pages.dev').replace(/\/+$/, '');

/* ゲーム本体はこのリポジトリには無い。
   作品は、それぞれ自分の場所から配信している（sushitsumu なら
   sushitsumu.koshinstudio.com）。ここが持つのは紹介と行き先だけ。
   遊ぶ先は data/works.json の play に書く。

   絵（表紙・画面写真）は出来上がったものを assets/ に置いてある。
   撮り直したいときだけ、ゲームのリポジトリを隣に置いて
   tools/shots.mjs と tools/images.py を走らせる。 */

/* ---- 部品 ---- */
const read = (p) => JSON.parse(readFileSync(here + p, 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const works = read('/data/works.json');
const notes = read('/data/notes.json');
/* Notes は制作の記録。比べたもの・買ったものは Picks に分ける（記事の置き場は同じ notes/） */
const PICK_WORKS = new Set(['比べたもの', '買ったもの']);
const isPick = (n) => PICK_WORKS.has(n.work);
const records = notes.filter((n) => !isPick(n));
const picks = notes.filter(isPick);
/* 記事の Markdown 版（AI が本文だけを取りやすいように）を置く頁 */
const mdPaths = new Set(notes.map((n) => n.url));
/* 作品の紹介ページにも Markdown 版を置く（仕組み・遊び方・保存するデータを、本文だけで取れるように） */
for (const w of works) if (existsSync(here + w.url + 'index.html')) mdPaths.add(w.url);
/* 英語の記事にも Markdown 版を置く（海外の AI の検索・回答が、本文を取りやすいように） */
for (const p of (existsSync(here + '/data/en.json') ? read('/data/en.json') : []))
  if (/^\/en\/(notes|works)\/[^/]+\/$/.test(p.en)) mdPaths.add(p.en);
const pickById = Object.fromEntries((read('/data/picks.json').items || []).map((x) => [x.id, x]));
/* 楽天の商品API（tools/rakuten-picks.mjs）で選んだ「画像つきの1点」。無ければ文字のリンクだけ */
const pickRk = existsSync(here + '/data/picks-rakuten.json') ? read('/data/picks-rakuten.json') : {};
const kinds = read('/data/kinds.json');
const conf  = existsSync(here + '/data/site.json') ? read('/data/site.json') : { social: [], ads: {} };
const stack = existsSync(here + '/data/stack.json') ? read('/data/stack.json') : { groups: [] };

/* ---- 中身が変わったら、名前も変える ----
   style.css と motion.js は名前が変わらないので、一度読ませると
   ブラウザがしばらく持ち続ける（_headers で一日）。直して配っても
   古いものが動き続けてしまうので、中身の印を尻に付けて別物にする。
   書体も同じ。字を足して作り直したのに古いものを掴むと、豆腐になる。 */
const stamp = (rel) => {
  const f = here + rel;
  if (!existsSync(f)) return '';
  return createHash('sha1').update(readFileSync(f)).digest('hex').slice(0, 8);
};
const stamped = (rel) => { const v = stamp(rel); return v ? rel + '?v=' + v : rel; };

/* 絵の在り処は拡張子なしで持つ決まり。古い書き方（.png 付き）も受ける */
const base = (p) => String(p || '').replace(/\.(png|jpe?g|webp|avif|gif)$/i, '');

const head = (title, desc, extra = '') => `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#ffffff">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="website">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script>document.documentElement.className+=" js"</script>
<link rel="stylesheet" href="/style.css">${extra}
</head>
<body>
<canvas id="motes"></canvas>

<header class="site"><div class="wrap">
  <a class="logo" href="/"><img class="logo-mark" src="/favicon.svg" alt="" width="28" height="28">Koshin Studio</a>
  <nav><a href="/works/">Works</a><a href="/works/#game">Games</a><a href="/notes/">Notes</a><a href="/picks/">Picks</a><a href="/calc/">Tools</a><a href="/about/">About</a></nav>
</div></header>
`;
const socialHtml = (conf.social || []).map((x) =>
  `<a class="sns" href="${x.url}" rel="me noopener" target="_blank">${esc(x.label)}<i>${esc(x.handle || '')}</i></a>`
).join('');

const foot = `
<footer class="site"><div class="wrap">
  <span>© 2026 Koshin Studio</span>
  <div class="sns-row">${socialHtml}</div>
  <nav><a href="/about/">運営者情報</a><a href="/about/#contact">お問い合わせ</a><a href="/privacy/">プライバシーポリシー</a><a href="/en/" hreflang="en" lang="en">English</a></nav>
</div></footer>
<script src="/motion.js" defer></script>
</body>
</html>
`;

/* 絵は拡張子を付けずに持つ。webp を先に出し、読めない相手には jpg を渡す。
   元の PNG は重すぎるので配らない */
const workCard = (w, i) => `      <li class="rv" data-kind="${w.kind}" data-delay="${i * 70}"><a class="work" href="${w.url}">
        <picture>
          <source srcset="${base(w.cover)}.webp 360w, ${base(w.cover)}@2x.webp 720w" sizes="132px" type="image/webp">
          <img src="${base(w.cover)}.jpg" srcset="${base(w.cover)}.jpg 360w, ${base(w.cover)}@2x.jpg 720w" sizes="132px"
               alt="${esc(w.title)}の表紙" width="${w.coverW || 720}" height="${w.coverH || 720}" loading="lazy" decoding="async">
        </picture>
        <div>
          <h3>${esc(w.title)}</h3>
          <p>${esc(w.blurb)}</p>
          <div class="tags"><span class="tag tag-kind">${kinds[w.kind].ja}</span>${
            w.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')
          }<span class="tag">${esc(w.year)}</span></div>
        </div>
      </a></li>`;

/* ---- /works/ ---- */
const chips = ['<button class="chip on" data-f="all">All<i>すべて</i></button>']
  .concat(Object.keys(kinds).map((k) =>
    `<button class="chip" data-f="${k}">${kinds[k].label}<i>${kinds[k].ja}</i></button>`)).join('');

const tools = [
  { url: '/calc/gacha/', icon: 'coins', title: 'ガチャのコンプリート計算機', blurb: '全種類をそろえるまでに何回・何円かかるかを出します。平均、9割の人がそろう回数、コンプリートセットとどちらが得かまで分かります。' },
  { url: '/calc/gacha-rate/', icon: 'target', title: 'ガチャの当たり確率・天井計算機', blurb: '排出率から何回で当たるかを出します。欲しい個数と天井（○回で確定）にも対応しています。' },
  { url: '/calc/box-price/', icon: 'cards', title: 'トレカの BOX・パックの単価換算計算機', blurb: 'BOX やセットの値段を 1 パックあたりに直して定価と比べます。ジャンルごとの 1 BOX のパック数（179 件の出品から数えた実測）つき。' },
  { url: '/calc/lottery/', icon: 'ticket', title: '抽選の当選確率計算機', blurb: '倍率と応募の回数から、ひとつ以上当たる確率を出します。応募先ごとに確率が違っても使えます。' },
];
/* 計算機も「作ったもの」のツールとして Works に並べる */
const toolCard = (t, i) => `      <li class="rv" data-kind="tool" data-delay="${i * 70}"><a class="work work-tool" href="${t.url}">
        <span class="work-ico"><svg class="ico" data-ico="${t.icon}"></svg></span>
        <div>
          <h3>${esc(t.title)}</h3>
          <p>${esc(t.blurb)}</p>
          <div class="tags"><span class="tag tag-kind">ツール</span><span class="tag">ブラウザ</span><span class="tag">無料</span></div>
        </div>
      </a></li>`;

writeFileSync(here + '/works/index.html',
  head('Works：ゲーム・アプリ・ツールの制作一覧 — Koshin Studio', 'Koshin Studio が作ったものの一覧。iPhone アプリ、無料のブラウザゲーム（落ち物パズル・将棋風ボードゲーム・ドラフトゲームなど）、アニメ診断、ガチャや抽選の計算機。種類で絞り込めます。') +
`<main><div class="wrap">
  <h1>Works</h1>
  <div class="rule"></div>
  <p class="lead">作ったものの一覧です。</p>
  <p class="rv">iPhone のアプリが ${works.filter((w) => !w.play && w.status === '公開中' && w.os === 'iOS').length} 本、ブラウザで遊べるゲームが ${works.filter((w) => w.kind === 'game' && w.play).length} 本、診断が ${works.filter((w) => w.kind === 'app' && w.play).length} 本、計算機などのツールが ${tools.length} 本あります。ブラウザのものは登録なしですぐ使えます。それぞれのページに遊び方と仕組み、保存するデータを書いています。同じようなものの制作をご検討の場合は <a href="/services/">Services</a> をご覧ください。</p>

  <h2 class="sr">作品の一覧</h2>
  <div class="chips rv">${chips}</div>
  <ul class="works" id="worklist">
${works.map(workCard).join('\n')}
${tools.map(toolCard).join('\n')}
  </ul>
  <p class="soon rv" id="empty" hidden>この種類はまだありません</p>
  <p class="rv more">作り方や測ったことの記録は <a href="/notes/">Notes</a> にあります。</p>
</div></main>` + foot);


/* ---- 使っている道具 ---- */
if (existsSync(here + '/about/index.html')) {
  const html = (stack.groups || []).map((g, gi) => `  <section class="stack-g">
    <h2 class="rv">${esc(g.name)}</h2>
    <div class="stack">
${g.items.map((it, i) => `      <div class="si rv" data-delay="${i * 40}">
        <b>${esc(it.n)}</b><span class="lv" data-l="${esc(it.level)}">${esc(it.level)}</span>
        <p>${esc(it.d)}</p>
      </div>`).join('\n')}
    </div>
  </section>`).join('\n');
  const f = here + '/about/index.html';
  writeFileSync(f, readFileSync(f, 'utf8').replace(
    /<!--stack:start-->[\s\S]*?<!--stack:end-->/,
    '<!--stack:start-->\n' + html + '\n  <!--stack:end-->'));
}

/* ---- /anime/ ガチアニメ診断ガイド ----
   診断そのものは別リポジトリ（/app/shindananime/）。ここは、その 6 軸と
   64 タイプを読ませるページ。材料は data/anime-axes.json（手書き）と
   data/anime-types.json（tools/anime-types.mjs が診断本体から書き出す）。 */
const animeAxes = read('/data/anime-axes.json').axes;
const animeData = read('/data/anime-types.json');
const animeTypes = animeData.types;
const typeByCode = Object.fromEntries(animeTypes.map((t) => [t.code, t]));
/* 2026-12-07: 64 タイプを 1 頁ずつ出すのをやめ、世界観×後味の 4 頁（rd・rh・fd・fh）にまとめた。
   同じ型の頁が 64 枚並ぶと、量産した頁に見えるため（AdSense「有用性の低いコンテンツ」対策）。
   旧 URL は _redirects で、そのタイプが入った頁へ 301 で送る */
const typeGroup = (code) => code.slice(0, 2).toLowerCase();
const groupUrl = (g) => `/anime/types/${g}/`;
const typeUrl = (code) => `${groupUrl(typeGroup(code))}#${code.toLowerCase()}`;
const APP = (works.find((w) => w.slug === 'shindananime') || {}).play || '/app/shindananime/';
const sideOf = (t, i) => (t.letters[i] === animeAxes[i].pos.l ? animeAxes[i].pos : animeAxes[i].neg);
const codeOf = (letters) => letters.slice(0, 4).join('') + '-' + letters.slice(4).join('');
const flip = (t, i) => {
  const l = t.letters.slice();
  l[i] = l[i] === animeAxes[i].pos.l ? animeAxes[i].neg.l : animeAxes[i].pos.l;
  return typeByCode[codeOf(l)];
};
const opposite = (t) => typeByCode[codeOf(t.letters.map((x, i) =>
  (x === animeAxes[i].pos.l ? animeAxes[i].neg.l : animeAxes[i].pos.l)))];
const ctaBtn = (label) => `<p class="rv" style="margin-top:var(--s-400)"><a class="btn" data-play="shindananime" href="${APP}">${label}</a><a class="btn ghost" href="/works/shindananime/">この診断について</a></p>`;
const typeChip = (t) => `<a class="type-chip" href="${typeUrl(t.code)}"><b>${t.code}</b><span>${esc(t.nickname)}${typeof t.count === 'number' ? `・${t.count.toLocaleString('ja-JP')}作` : ''}</span></a>`;

/* タイプ別ページも検索に載せる（以前は note が入るまで noindex にしていたが、やめた） */
const writeAnime = (rel, html) => {
  const f = here + rel;
  mkdirSync(f.slice(0, f.lastIndexOf('/')), { recursive: true });
  writeFileSync(f, html);
};

/* 入口 */
const featured = ['RDCP-VM', 'FHSA-TL', 'FDCA-VM', 'RHSP-TL'].map((c) => typeByCode[c]);
writeAnime('/anime/index.html',
  head('アニメ診断ガイド：ガチアニメ診断の6つの軸と64タイプ — Koshin Studio',
       'アニメ診断「ガチアニメ診断」の解説。6つの軸の意味、64タイプの二つ名と特徴、タイプごとに近いアニメ作品をまとめています。') +
`<main><div class="wrap">
  <h1>ガチアニメ診断ガイド</h1>
  <div class="rule"></div>
  <p class="lead">ガチアニメ診断ガイド。<br>6つの軸と64タイプが何を表しているかをまとめました。</p>

  <p class="rv"><strong>はじめての方へ：</strong><a href="/anime/guide/">アニメ診断の選び方</a>（診断の見分け方、答え方のコツ、結果の読み方）</p>

  <h2 class="rv">診断のしくみ</h2>
  <p class="rv">ガチアニメ診断は、12〜50問の選択式の質問でアニメの好みを<strong>6つの軸</strong>で測ります。軸ごとにどちらへ寄ったかを1文字で表して並べたものがタイプコード（例: <code>RDCP-VM</code>）です。6軸それぞれが2択なので、組み合わせは2の6乗で<strong>64タイプ</strong>になります。</p>
  <p class="rv" data-delay="60">作品の側にも同じ6軸の値が付いています。診断では、あなたの6軸と作品の6軸をベクトルにして、近さ（コサイン類似度）で作品を選びます。タイプのページに並ぶ作品も、同じ計算でそのタイプに近いものを選んでいます。</p>
  ${ctaBtn('診断をはじめる（無料・1分）')}

  <h2 class="rv">6つの軸</h2>
  <div class="kinds">
${animeAxes.map((a, i) => `    <div class="kind rv" data-delay="${i * 60}"><h3>${esc(a.label)}<i>${a.pos.l} / ${a.neg.l}</i></h3>
      <p>${esc(a.ask)}。${esc(a.pos.name)}か、${esc(a.neg.name)}か。</p></div>`).join('\n')}
  </div>
  <p class="rv"><a href="/anime/axes/">6つの軸を詳しく読む →</a></p>

  <h2 class="rv">64タイプ</h2>
  <p class="rv">二つ名は、世界観×後味、構成×テイスト、視覚×視聴スタイルの組み合わせで決まります。よくあるタイプを4つ載せておきます。</p>
  <div class="type-list rv">${featured.map(typeChip).join('')}</div>
  <p class="rv"><a href="/anime/types/">64タイプの一覧を見る →</a></p>
</div></main>` + foot);

/* アニメ診断の選び方に付ける「よくある質問」。画面に出す文と、構造化データ
   （FAQPage）に出す文を、同じ配列から作る（食い違うと検索エンジンの指針に反する） */
const guideFaq = [
  { q: 'アニメ診断は無料ですか？何問ありますか？',
    a: '無料です。まず12問（約30秒）でタイプと運命の1作が出て、続けて答えると最大50問まで増やせます。全部選択式です。' },
  { q: 'アニメ診断は当たりますか？',
    a: '何をもって当たりとするかによります。タイプは12問でもだいたい合います（作り物の回答者で測ると、6文字を1文字ずつ見て9割以上が同じ側になりました）。運命の1作のほうは質問を足すたびに変わります（12問で出た1作が50問でも1作目に来るのは5〜8人に1人）。診断で分かるのは好みと作品の「近さ」で、面白いと感じるかどうかまでは保証できません。' },
  { q: '回答や結果は、どこかに保存されますか？',
    a: 'いいえ。回答はこの端末の中だけで計算していて、サーバーには送っていません。' },
  { q: '何度やっても、同じ結果になりますか？',
    a: 'タイプはあまり変わりませんが、運命の1作は答え方や放送年の切り替え、好きなジャンルの選び方で変わります。見たことがある作品は「見た」を押すと次点の作品に変わります。' },
  { q: '古いアニメも選ばれますか？',
    a: '出にくいです。作品のデータベースは2000年以降の作品が90.5%で、新しい作品やよく話題になる作品に偏っています。放送年は結果の画面で「こだわらない」「2010年以降」「2018年以降」から選べます。' },
];

/* アニメ診断の選び方（「おすすめのアニメ診断」を探す人に向けた解説。
   診断の仕様と、このサイトで実測した数字だけで書く。他の診断への評価は書かない） */
writeAnime('/anime/guide/index.html',
  head('アニメ診断の選び方：自分に合う作品が見つかる診断の見分け方 — Koshin Studio',
       'おすすめのアニメ診断を選ぶときに見る四つのこと、答え方のコツ、結果の読み方。ガチアニメ診断が何を測って、どう作品を選んでいるかを、実測の数字つきで書きました。') +
`<main><div class="wrap">
  <h1>アニメ診断の選び方</h1>
  <div class="rule"></div>
  <p class="lead">診断の結果が「当たる」かどうかは、<br>何を測っているかで決まります。</p>

  <p class="rv">アニメの診断はたくさんありますが、名前が似ていても中身はけっこう違います。このページでは、診断を選ぶときに見るところ、答え方、結果の読み方を<a href="/works/shindananime/">ガチアニメ診断</a>を例に書きます。数字はこのサイトで実際に測ったものです。</p>

  <h2 class="rv">アニメ診断には、二つの種類がある</h2>
  <ul class="rv">
    <li><strong>タイプを当てる診断。</strong>質問に答えると「アニメの好みのタイプ」やキャラクターが出ます。結果はたいてい「分類」です。</li>
    <li><strong>作品をすすめる診断。</strong>好みに合いそうな作品を挙げます。結果は「作品の名前」です。</li>
  </ul>
  <p class="rv">ガチアニメ診断はこの<strong>両方を一度に</strong>出します。6つの軸でタイプ（例：<code>RDCP-VM</code>）を出したうえで、データベースから運命の1作と次点の2作を選びます。</p>

  <h2 class="rv">おすすめのアニメ診断を選ぶときに、見る四つのこと</h2>
  <h3>1. 何を測っているか、書いてあるか</h3>
  <p class="rv">「あなたはこのタイプ」と言われても、何を基準にしたのか分からないと納得しにくいです。ガチアニメ診断は<strong>世界観・後味・構成・サブテイスト・視覚・視聴スタイル</strong>の6つの軸で測っていて、軸ごとの意味は<a href="/anime/axes/">6つの軸</a>に書いています。</p>
  <h3>2. 結果の理由が、分かるか</h3>
  <p class="rv">タイプコードの1文字ずつが、どの軸のどちらに寄ったかを表しています。結果の画面には軸ごとの寄り方と作品の適合度（%）が出ます。この数字は並び順と同じ物差しで出しています（<a href="/notes/match-percent/">「82%より80%が選ばれる」</a>に経緯を書きました）。</p>
  <h3>3. 何作の中から選んでいるか</h3>
  <p class="rv">診断で使っている作品は<strong>6,074 作</strong>です。もとは 16,177 件ありましたが、レビューの言葉が少なくて軸を決められない作品は外しました。外した基準と残った作品の偏り（2000 年以降が 90.5%）は<a href="/notes/anime-db/">データベースの記事</a>に書いています。</p>
  <h3>4. 回答は、どこへ行くか</h3>
  <p class="rv">回答はこの端末の中だけで計算していて、サーバーには送りません。データの扱いは<a href="/privacy/">プライバシーポリシー</a>に書いています。</p>

  <h2 class="rv">答え方のコツ</h2>
  <ul class="rv">
    <li><strong>直感で答える。</strong>迷ったら「どちらかといえば」で大丈夫です。</li>
    <li><strong>「どちらでもない」を続けない。</strong>真ん中ばかりだと軸の向きが決まらず、結果がぼやけます。</li>
    <li><strong>まず 12 問、続きは気が向いたら。</strong>12 問（約 30 秒）でタイプと運命の1作が出ます。続けると最大 50 問まで増えて、画質・年代や恋愛・ホラー・異世界転生などの好みも入れて選び直します。</li>
    <li><strong>見た作品は「見た」を押す。</strong>次点の作品に変わります。</li>
    <li><strong>放送年は、結果の画面で切り替えられる。</strong>「こだわらない」「2010 年以降」「2018 年以降」から選べます。</li>
  </ul>

  <h2 class="rv">結果の読み方：タイプは安定、1作は揺れる</h2>
  <p class="rv">12 問と 50 問で結果がどれくらい変わるかを、作り物の回答者 1,000 人で測りました（<a href="/notes/shindan12/">診断を12問にしたら、結果はどこまで変わるのか</a>）。</p>
  <ul class="rv">
    <li><strong>タイプは短くてもだいたい合う。</strong>6 文字を 1 文字ずつ見ると、回答のブレが中くらいでも 9 割以上が同じ側になります。</li>
    <li><strong>運命の1作は質問を足すたびに変わる。</strong>12 問で出た 1 作が 50 問でも 1 作目に来るのは 5〜8 人に 1 人です。6,000 作から 1 つを選ぶので、ちょっとした答えの違いで順位が入れ替わります。</li>
  </ul>
  <p class="rv">タイプを知りたいだけなら 12 問で足ります。1 作の精度を上げたいなら続きも答えてみてください。50 問のほうが「本当の好み」に約 1.7〜1.9 倍近づきます。</p>

  <h2 class="rv">診断で分かること、分からないこと</h2>
  <ul class="rv">
    <li><strong>分かる：</strong>あなたの好みの<strong>傾向</strong>と、その傾向に近い作品。</li>
    <li><strong>分からない：</strong>その作品を、あなたが<strong>面白いと感じるか</strong>。診断が測っているのは、好みと作品の「近さ」です。</li>
    <li><strong>偏りがある：</strong>データベースは新しい作品やよく話題になる作品に寄っていて、古い作品やあまり話題にならない作品は出にくいです。</li>
    <li><strong>好みは変わる：</strong>今日の結果が、来年も同じとは限りません。</li>
  </ul>
  <h2 class="rv">よくある質問</h2>
${guideFaq.map((f) => `  <h3>${esc(f.q)}</h3>\n  <p class="rv">${esc(f.a)}</p>`).join('\n')}
  ${ctaBtn('ガチアニメ診断をはじめる（無料・1分）')}

  <p class="rv" style="margin-top:var(--s-400)">続けて読む：<a href="/anime/axes/">6つの軸</a> ／ <a href="/anime/types/">64タイプの一覧</a> ／ <a href="/anime/">診断ガイドの入り口</a></p>
</div></main>` + foot);

/* 6 軸の解説 */
writeAnime('/anime/axes/index.html',
  head('6つの軸 — ガチアニメ診断が測っているもの — Koshin Studio',
       '世界観、後味・刺激、構成・テンポ、サブテイスト、視覚・フェチ、視聴スタイル。ガチアニメ診断の6つの軸が何を測っているかを解説します。') +
`<main><div class="wrap">
  <h1>6つの軸</h1>
  <div class="rule"></div>
  <p class="lead">ガチアニメ診断が測っているのは、この6つ。<br>それぞれ2択で、どちら側に寄ったかが文字になります。</p>
${animeAxes.map((a) => `
  <h2 class="rv">${esc(a.label)}<span class="axis-code"> ${a.pos.l} / ${a.neg.l}</span></h2>
  <p class="rv"><em>${esc(a.ask)}</em></p>
  <p class="rv">${esc(a.body)}</p>
  <div class="axis-sides rv">
    <div><b>${a.pos.l}：${esc(a.pos.name)}</b><p>${esc(a.pos.desc)}</p></div>
    <div><b>${a.neg.l}：${esc(a.neg.name)}</b><p>${esc(a.neg.desc)}</p></div>
  </div>`).join('\n')}

  <h2 class="rv">画質・年代の好みについて</h2>
  <p class="rv">タイプコードには入らない項目として、「新しめ・高画質が好きか、年代は問わないか」も聞いています。同じタイプでも、この好みと、好き・苦手なジャンルの違いで、選ばれる作品は変わります。</p>
  ${ctaBtn('診断をはじめる（無料・1分）')}
  <p class="rv"><a href="/anime/types/">64タイプの一覧へ →</a></p>
</div></main>` + foot);

/* 一覧に出す「数えた結果」 */
const typeSorted = animeTypes.slice().sort((a, b) => b.count - a.count);
const typeZero = animeTypes.filter((t) => t.count === 0);
const typeZeroSM = typeZero.filter((t) => t.letters[2] === 'S' && t.letters[5] === 'M').length;
const typeTop4Share = Math.round(typeSorted.slice(0, 4).reduce((n, t) => n + t.count, 0) / animeData.total * 1000) / 10;
const axisCounts = animeAxes.map((a, i) => {
  const p = animeTypes.filter((t) => t.letters[i] === a.pos.l).reduce((n, t) => n + t.count, 0);
  return { label: a.label, pos: a.pos, neg: a.neg, p, n: animeData.total - p };
});
const axisSkew = axisCounts.map((a) => ({ label: a.label, big: a.p >= a.n ? a.pos : a.neg,
  share: Math.round(Math.max(a.p, a.n) / animeData.total * 1000) / 10 })).sort((x, y) => y.share - x.share)[0];

/* 64 タイプの一覧。世界観×後味の 4 グループに分ける */
const codeEx = typeByCode['RDCP-VM'];
const groups = [['R', 'D'], ['R', 'H'], ['F', 'D'], ['F', 'H']].map(([w, m]) => ({
  title: `${animeAxes[0][w === 'R' ? 'pos' : 'neg'].name} × ${animeAxes[1][m === 'D' ? 'pos' : 'neg'].name}`,
  list: animeTypes.filter((t) => t.letters[0] === w && t.letters[1] === m),
}));
writeAnime('/anime/types/index.html',
  head('64タイプ一覧 — ガチアニメ診断のタイプと二つ名 — Koshin Studio',
       'ガチアニメ診断の64タイプの一覧と、タイプごとの作品数。6,074作を数えると、上位4タイプに半分近くが集まり、1作も無いタイプが8つありました。') +
`<main><div class="wrap">
  <h1>64タイプ</h1>
  <div class="rule"></div>
  <p class="lead">6つの軸の組み合わせで、64タイプ。<br>世界観と後味で4つに分けて並べています。</p>

  <h2 class="rv">タイプコードの読み方</h2>
  <p class="rv">タイプコードは、6つの軸それぞれで、どちら側に寄ったかを、1文字ずつ並べたものです。たとえば <code>${codeEx.code}</code>（二つ名「${esc(codeEx.nickname)}」）は、次の6文字でできています。</p>
  <div class="scroll rv"><table>
    <tr><th>軸</th><th>文字</th><th>寄った側</th></tr>
${codeEx.letters.map((l, i) => { const ax = animeAxes[i]; const side = l === ax.pos.l ? ax.pos : ax.neg; return `    <tr><td>${esc(ax.label)}</td><td><code>${esc(l)}</code></td><td>${esc(side.name)}：${esc(side.desc)}</td></tr>`; }).join('\n')}
  </table></div>
  <p class="rv">6つの軸は、それぞれ2択です。2の6乗で、<strong>64タイプ</strong>になります。診断の仕組みは<a href="/anime/guide/">アニメ診断の選び方</a>に、軸の意味は<a href="/anime/axes/">6つの軸</a>に書いています。</p>
${groups.map((g) => `
  <h2 class="rv">${esc(g.title)}（${g.list.reduce((n, t) => n + t.count, 0).toLocaleString('ja-JP')}作）</h2>
  <div class="type-list rv">${g.list.map(typeChip).join('')}</div>
  <p class="rv"><a href="${groupUrl(typeGroup(g.list[0].code))}">${esc(g.title)}の16タイプを詳しく読む →</a></p>`).join('\n')}

  <h2 class="rv">作品の多いタイプ、1作も無いタイプ</h2>
  <p class="rv">診断のデータベース ${animeData.total.toLocaleString('ja-JP')} 作を、6つの軸の向きで64タイプに振り分けて数えました。作品は、64タイプに均等には散らばっていません。<strong>上位4タイプだけで ${typeTop4Share}%</strong> を占め、反対に <strong>${typeZero.length} タイプには、1作もありません</strong>。</p>
  <div class="scroll rv"><table>
    <tr><th>順位</th><th>タイプ</th><th>二つ名</th><th>作品数</th><th>割合</th></tr>
${typeSorted.slice(0, 10).map((t) => `    <tr><td>${t.rank}</td><td><a href="${typeUrl(t.code)}"><code>${t.code}</code></a></td><td>${esc(t.nickname)}</td><td>${t.count.toLocaleString('ja-JP')}</td><td>${(Math.round(t.share * 10) / 10)}%</td></tr>`).join('\n')}
  </table></div>
  <p class="rv">1作も無いのは、${typeZero.map((t) => `<a href="${typeUrl(t.code)}">${t.code}</a>`).join('、')} の ${typeZero.length} タイプです。${typeZeroSM} つは、構成・テンポが S（テンポ・勢い）で、視聴スタイルが M（熟読・考察）の組み合わせでした。勢いで見せる作品に、じっくり読み込む作りは少ない、という偏りに見えます（軸を言葉から見積もっているので、見積もり方のくせが混じっている可能性もあります）。</p>
  <p class="rv">軸ごとに見ると、いちばん偏っているのは「${esc(axisSkew.label)}」で、${axisSkew.big.l}（${esc(axisSkew.big.name)}）側が ${axisSkew.share}% です。</p>
  <div class="scroll rv"><table>
    <tr><th>軸</th><th>こちら側</th><th>作品数</th><th>反対側</th><th>作品数</th></tr>
${axisCounts.map((a) => `    <tr><td>${esc(a.label)}</td><td>${a.pos.l} ${esc(a.pos.name)}</td><td>${a.p.toLocaleString('ja-JP')}（${Math.round(a.p / animeData.total * 1000) / 10}%）</td><td>${a.neg.l} ${esc(a.neg.name)}</td><td>${a.n.toLocaleString('ja-JP')}（${Math.round(a.n / animeData.total * 1000) / 10}%）</td></tr>`).join('\n')}
  </table></div>
  <p class="rv">作品が少ないタイプになっても、診断が出す作品が無くなるわけではありません。診断は、タイプの6文字ではなく、6つの軸の数値そのものの近さで作品を選ぶからです。数え方と、データベースの偏りは、<a href="/notes/anime-db/">データベースの記事</a>に書いています。</p>
  ${ctaBtn('自分のタイプを診断する')}
</div></main>` + foot);

/* タイプ別（2026-11-20 作り直し）
   以前は、軸の一言と作品 5 つだけの、どの頁もほぼ同じ文の頁だった。
   いまは data/anime-types.json に入れた「数えた結果」を出す：そのタイプの作品数と順位、
   よく知られた作品、多いタグ（全体の何倍か）、年代の内訳、軸の向きが近い 20 作。
   数字の無いタイプ（作品が 0〜少数）は、その節を出さずに、その事実を書く。 */
const nf = (n) => n.toLocaleString('ja-JP');
const pct1 = (x) => (Math.round(x * 10) / 10).toString();
const zeroTypes = animeTypes.filter((t) => t.count === 0).length;
const typeSection = (t) => {
  const opp = opposite(t);
  const six = t.letters.map((_, i) => { const me = sideOf(t, i); return `${me.l} ${esc(me.name)}`; }).join('・');
  const nb = animeAxes.map((a, i) => { const o = flip(t, i); return `<a href="${typeUrl(o.code)}">${o.code}</a>（${esc(a.label)}だけ反対・${nf(o.count)}作）`; }).join('、');
  const countLine = t.count === 0
    ? `6つの軸が<strong>すべて ${t.code} と同じ向きの作品は、1作もありません</strong>（64タイプのうち、こういうタイプは ${zeroTypes} つ）。このタイプになった人には、軸の向きがいちばん近い作品から選んで出しています。`
    : `6つの軸がすべて ${t.code} と同じ向きの作品は <strong>${nf(t.count)} 作（${t.share < 1 ? t.share : pct1(t.share)}%）</strong>で、64タイプ中 <strong>${t.rank} 番目</strong>に多いタイプです。`;
  const topTag = t.tags[0];
  const known = t.known.slice(0, 8);
  const knownSec = known.length ? `
  <p class="rv"><b>${t.count > 12 ? 'よく知られた作品' : `作品（全 ${t.count} 作）`}：</b>${known.map((w) => `${esc(w.title)}${w.year ? `（${w.year}）` : ''}`).join('、')}${t.known.length > known.length ? ' ほか' : ''}</p>` : '';
  const tagSec = t.tags.length >= 3 ? `
  <p class="rv"><b>多い要素：</b>${t.tags.slice(0, 4).map((g) => `${esc(g.tag)}（全体の ${g.lift} 倍）`).join('、')}。${topTag ? `いちばん偏っているのは「${esc(topTag.tag)}」です。` : ''}</p>` : '';
  const near = t.works.slice(0, 5);
  return `
  <h2 class="rv" id="${t.code.toLowerCase()}">${t.code}<span class="type-nick">${esc(t.nickname)}</span></h2>
  <p class="rv"><b>軸の向き：</b>${six}</p>
  <p class="rv">${countLine}</p>${knownSec}${tagSec}
  <p class="rv"><b>軸の向きがいちばん近い作品：</b>${near.map((w) => `${esc(w.title)}（適合度 ${w.match}%）`).join('、')}</p>
  <p class="rv note">1つだけ違うタイプ：${nb}。正反対は <a href="${typeUrl(opp.code)}">${opp.code}</a>（${nf(opp.count)}作）。</p>`;
};
for (const g of groups) {
  const key = typeGroup(g.list[0].code);
  const total = g.list.reduce((n, t) => n + t.count, 0);
  const ranked = g.list.slice().sort((x, y) => y.count - x.count);
  const zero = g.list.filter((t) => t.count === 0);
  const top = ranked[0];
  const w = sideOf(g.list[0], 0), m = sideOf(g.list[0], 1);
  /* グループの中で、残り 4 軸のどちら側が多いか */
  const lean = animeAxes.slice(2).map((a, k) => {
    const i = k + 2, p = g.list.filter((t) => t.letters[i] === a.pos.l).reduce((n, t) => n + t.count, 0);
    const big = p >= total - p ? a.pos : a.neg;
    return { label: a.label, big, share: total ? Math.round(Math.max(p, total - p) / total * 1000) / 10 : 0 };
  });
  const others = groups.filter((x) => x !== g).map((x) => `<a href="${groupUrl(typeGroup(x.list[0].code))}">${esc(x.title)}</a>`).join(' ／ ');
  writeAnime(`${groupUrl(key)}index.html`,
    head(`${g.title}の16タイプ（${key.toUpperCase()}）：作品数と代表作 — ガチアニメ診断 — Koshin Studio`,
         `ガチアニメ診断の64タイプのうち、世界観が${w.name}・後味が${m.name}の16タイプ。${nf(total)} 作（全体の ${pct1(total / animeData.total * 100)}%）を数えた、タイプごとの作品数・代表作・多い要素。`) +
`<main><div class="wrap">
  <h1>${esc(g.title)}の16タイプ</h1>
  <div class="rule"></div>
  <p class="lead">世界観が ${w.l}（${esc(w.name)}）、後味が ${m.l}（${esc(m.name)}）のタイプ。<br>コードが <code>${key.toUpperCase()}</code> で始まる16タイプを、数えた結果でまとめます。</p>

  <h2 class="rv">このグループの作品</h2>
  <p class="rv">診断のデータベース ${nf(animeData.total)} 作のうち、世界観と後味がこの向きの作品は <strong>${nf(total)} 作（${pct1(total / animeData.total * 100)}%）</strong>です。いちばん多いのは <a href="${typeUrl(top.code)}">${top.code}</a>「${esc(top.nickname)}」の ${nf(top.count)} 作${zero.length ? `、1作も無いのは ${zero.map((t) => `<a href="${typeUrl(t.code)}">${t.code}</a>`).join('、')} の ${zero.length} タイプ` : ''}です。</p>
  <p class="rv">残りの4つの軸では、${lean.map((x) => `${esc(x.label)}は ${x.big.l}（${esc(x.big.name)}）が ${x.share}%`).join('、')}でした。</p>
  <div class="scroll rv"><table>
    <tr><th>タイプ</th><th>二つ名</th><th>作品数</th><th>全体での順位</th></tr>
${ranked.map((t) => `    <tr><td><a href="${typeUrl(t.code)}"><code>${t.code}</code></a></td><td>${esc(t.nickname)}</td><td>${nf(t.count)}</td><td>${t.count ? t.rank : '—'}</td></tr>`).join('\n')}
  </table></div>
${ranked.map(typeSection).join('\n')}

  <h2 class="rv">この数字について</h2>
  <p class="rv">作品ごとの6軸の値は、あらすじとレビューに出てくる言葉から、このサイトが独自に見積もったものです。作品の公式の分類ではありません。見積もり方と、データベースの偏り（2000年以降の作品が 90.5%）は、<a href="/notes/anime-db/">データベースの記事</a>に書いています。タグも同じ言葉から自動で付けたもので、外れていることがあります。作品数は、軸の値が0より上か下かだけで数えているので、0に近い作品は、どちらのタイプに入ってもおかしくありません。「近い作品」は、そのタイプの6軸を端まで振り切った人に診断が出す順で、実際の診断では答え方によって変わります。</p>

  ${ctaBtn('診断で確かめる（無料・1分）')}
  <p class="rv">ほかのグループ：${others}</p>
  <p class="rv"><a href="/anime/types/">64タイプの一覧へ</a>　<a href="/anime/axes/">6つの軸の解説へ</a></p>
</div></main>` + foot);
}

/* ---- 記録の配信（RSS） ---- */
writeFileSync(here + '/feed.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n' +
  `  <title>Koshin Studio — Notes</title>\n  <link>${SITE}/notes/</link>\n` +
  '  <description>作りながら考えたことの記録</description>\n  <language>ja</language>\n' +
  `  <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>\n` +
  notes.map((n) => `  <item>\n    <title>${esc(n.title)}</title>\n` +
    `    <link>${SITE}${n.url}</link>\n    <guid isPermaLink="true">${SITE}${n.url}</guid>\n` +
    `    <pubDate>${new Date(n.date + 'T00:00:00+09:00').toUTCString()}</pubDate>\n` +
    `    <description>${esc(n.blurb)}</description>\n  </item>`).join('\n') +
  '\n</channel>\n</rss>\n');

/* ---- /notes/ ---- */
const noteRow = (n, i) => `    <li class="rv" data-delay="${i * 70}"><a class="note-row" href="${n.url}">
      <time datetime="${n.date}">${n.date.replace(/-/g, '.')}</time>
      <div><h3>${esc(n.title)}</h3><p>${esc(n.blurb)}</p>
      <div class="tags"><span class="tag">${esc(n.work)}</span></div></div>
    </a></li>`;

/* テーマ別の案内（記事の数が増えたので、はじめての方向けに） */
const themeNoteBySlug = Object.fromEntries(notes.map((n) => [n.slug, n]));
const noteThemes = [
  { title: 'データを集めて、照合する', lead: 'トレカの抽選情報を、巡回で集め、店と商品に結びつける。取りこぼしと取り違え、エラーを出さずに壊れていたことの記録。',
    slugs: ['crawl-monitoring', 'tcg-store-matching', 'tcg-product-matching', 'silent-failures'] },
  { title: '運用と費用', lead: '毎日動く処理とサーバー、AI とデータベースの費用、データの直し方。動き続ける仕組みを、測って直した記録。',
    slugs: ['scheduled-jobs', 'ai-cost-cutting', 'data-repair'] },
  { title: 'iOS アプリと App Store', lead: '審査、ビルド、固まる・落ちる・反応しない。iPhone アプリで実際に起きたことの記録。',
    slugs: ['app-store-review', 'itms-91064', 'xcode152-sdk', 'torecadash-watchdog', 'apple-signin', 'swiftui-hit-area', 'icloud-overwrite', 'test-ads', 'torecadash-ci'] },
  { title: 'ゲームの設計と測定', lead: '釣り合いを、AI 同士の対局や自動の試行で測って決めた記録。弾幕の作り方も。',
    slugs: ['danmaku-patterns', 'negaeri-balance', 'negaeri-online', 'anago', 'sushi-measure', 'stopwatch-rank', 'shindan12'] },
  { title: '公式の情報で比べた', lead: '値段・規約・上限を、公式の情報だけで比べた記事。確認できなかったことも書いてあります。',
    slugs: ['tcg-lottery-app-compare', 'hosting-compare', 'claude-vs-gemini-api', 'ios-sdk-compare', 'comment-services'] },
];

/* 記事を作品ごとにまとめる（新しい記事が先に来る順を保つ）。作品ページがあれば、そこへのリンクも */
const noteGroups = [];
for (const n of records) {
  let g = noteGroups.find((x) => x.work === n.work);
  if (!g) { g = { work: n.work, list: [], page: works.find((w) => w.title === n.work) }; noteGroups.push(g); }
  g.list.push(n);
}

writeFileSync(here + '/notes/index.html',
  head('Notes — 作りながら考えたことの記録 — Koshin Studio', 'ゲームやアプリを作る中で、数字を取って、思い込みを直した記録。App Store の審査、広告の間隔、データの重複、API の移行など、実際に起きたことを、測った数字つきで書いています。') +
`<main><div class="wrap">
  <h1>Notes</h1>
  <div class="rule"></div>
  <p class="lead">作りながら考えたことの記録。<br>勘で直す前に、まず測る。そういう話が多いです。</p>
  <p class="rv">実際の作業の記録（コミットと、手元で測った数字）から書いています。作品ごとに、まとめました。</p>
  <h2 class="rv" id="themes">テーマ別に読む</h2>
  <p class="rv">本数が多いので、はじめての方は、次のテーマから選ぶと読みやすいです。</p>
${noteThemes.map((t) => `  <h3 class="rv">${esc(t.title)}</h3>
  <p class="rv">${esc(t.lead)}</p>
  <ul class="plain">
${t.slugs.map((sl) => themeNoteBySlug[sl]).filter(Boolean).map((n) => `    <li><a href="${n.url}">${esc(n.title)}</a></li>`).join('\n')}
  </ul>`).join('\n')}
  <nav class="toc rv" aria-label="作品ごとの目次"><p>作品ごとに読む</p><ol>${noteGroups.map((g, i) =>
    `<li><a href="#g${i + 1}">${esc(g.work)}</a>（${g.list.length}本）</li>`).join('')}</ol></nav>
${noteGroups.map((g, i) => `
  <h2 class="rv" id="g${i + 1}">${esc(g.work)}<span class="group-n">${g.list.length}本</span></h2>${
    g.page ? `\n  <p class="rv group-link"><a href="${g.page.url}">${esc(g.work)}の作品ページ →</a></p>` : ''}
  <ul class="notes">
${g.list.map(noteRow).join('\n')}
  </ul>`).join('\n')}
</div></main>` + foot);


/* ---- /picks/（比べたもの・買ったもの）と /calc/（計算機） ---- */
const af0 = conf.affiliate || {};
mkdirSync(here + '/picks', { recursive: true });
writeFileSync(here + '/picks/index.html',
  head('Picks — 比べたもの・買ったもの — Koshin Studio', '使ったもの・買ったものの感想と、公式の情報だけで比べた記事。ポケカのスリーブ・ローダーの選び方、静的サイトの置き場所、Claude API と Gemini API の比較など。数字には出典と確認した日を付けています。') +
`<main><div class="wrap">
  <h1>Picks</h1>
  <div class="rule"></div>
  <p class="lead">比べたもの・買ったもの</p>
  <p class="rv">使ったもの、買ったものの感想と、サービスや道具を<strong>公式の情報だけ</strong>で比べた記事です。比べた記事には、出典と、確認した日、確認できなかったことを書いています。</p>
  <p class="rv note">${af0.enabled ? esc(af0.disclosure || '') : 'いまのところ、このページの記事に、広告やアフィリエイトのリンクはありません。リンクを付けるときは、記事の冒頭に書きます。'}</p>
  <ul class="notes">
${picks.map(noteRow).join('\n')}
  </ul>
  <p class="rv" style="margin-top:var(--s-300)"><a class="btn ghost" href="/calc/">計算機（Tools）を見る</a></p>
</div></main>` + foot);



mkdirSync(here + '/calc', { recursive: true });
writeFileSync(here + '/calc/index.html',
  head('Tools — 計算機 — Koshin Studio', 'ガチャのコンプリートと当たり確率・天井、抽選の当選確率、トレカの BOX の単価換算の計算機。計算は、コンピューターで 20 万人ぶん引かせた結果と照らして確かめています。') +
`<main><div class="wrap">
  <h1>Tools</h1>
  <div class="rule"></div>
  <p class="lead">計算機</p>
  <p class="rv">ブラウザの中だけで動く計算機です。入れた数字は、どこにも送りません。計算が合っているかは、コンピューターで 20 万人ぶんを実際に引かせた結果と照らして、確かめています。</p>
  <p class="rv">どれも、「平均は何回か」だけでなく、<strong>運の悪い人はどれくらいかかるか</strong>（9 割の人・99% の人が当たるまでの回数）を出します。平均だけを見ると、「それくらいで当たるはず」と思い込みやすいからです。使い方に迷ったら、次のように選んでください。</p>
  <ul class="rv">
    <li><strong>全種類を集めたい</strong>（ガチャポン、ランダム封入のコレクション）→ コンプリート計算機。種類の数と、もう持っている数から、平均と、運の悪い人の回数を出します。</li>
    <li><strong>ある 1 つを当てたい</strong>（排出率が決まっているガチャ、天井つき）→ 当たり確率・天井計算機。</li>
    <li><strong>BOX の値段が、定価に対して高いのか知りたい</strong>（1 パックの定価と、BOX の値段を比べたい）→ トレカの BOX・パックの単価換算計算機。中のパック数で割って、同じ単位にそろえます。</li>
    <li><strong>抽選販売に何か所か応募する</strong>（倍率が分かる、または見積もれる）→ 抽選の当選確率計算機。応募先ごとに倍率が違っても組み合わせられます。</li>
  </ul>
  <p class="rv note">どの計算機も、確率の計算です。必ず当たる、という意味ではありません。前提が当てはまらない場合（確率が途中で変わるゲーム、重複応募が禁止の抽選など）は、各ページの「この計算が当てはまらないとき」に書いています。</p>
  <ul class="notes">
${tools.map((t, i) => `    <li class="rv" data-delay="${i * 70}"><a class="note-row" href="${t.url}">
      <time>計算機</time>
      <div><h3>${esc(t.title)}</h3><p>${esc(t.blurb)}</p></div>
    </a></li>`).join('\n')}
  </ul>
</div></main>` + foot);

/* ---- 英語の一覧：/en/notes/ と /en/calc/（2026-11-07） ----
   英語の記事は 90 本近くあるのに、英語の記事一覧が無く、英語の頁の「Notes」は
   日本語の一覧に繋がっていた。data/en.json（手で書いた英語版の対）から組む。
   枠（head と脚）は、手で書いた英語の頁 /en/works/ のものを借りる */
const enShellSrc = existsSync(here + '/en/works/index.html') ? readFileSync(here + '/en/works/index.html', 'utf8') : '';
const enData = existsSync(here + '/data/en.json') ? JSON.parse(readFileSync(here + '/data/en.json', 'utf8')) : [];
function enPage(path, title, desc, main) {
  if (!enShellSrc) return;
  const top = enShellSrc.slice(0, enShellSrc.indexOf('<main'))
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">`);
  const bottom = enShellSrc.slice(enShellSrc.indexOf('</main>') + '</main>'.length);
  mkdirSync(here + path, { recursive: true });
  writeFileSync(here + path + 'index.html', top + main + bottom);
}
/* 作品の英語名。記事の札（どの作品の記録か）に使う */
const WORK_EN = { 'トレカダッシュ': 'Toreca Dash', 'すし積む': 'Sushi Stack', '寝返り将棋': 'Negaeri Shogi',
  'ガチアニメ診断': 'Anime Type Quiz', '10秒ピッタリで止めろ！': 'Stop at 10 seconds', 'Koshin Studio': 'This site',
  'このサイト': 'This site', '比べたもの': 'Comparisons', '買ったもの': 'Things I bought', '弾幕メーカー': 'Danmaku Maker' };
const enNotePairs = enData.filter((p) => /^\/en\/notes\/[^/]+\/$/.test(p.en) && existsSync(here + p.en + 'index.html'))
  .map((p) => {
    const ja = notes.find((n) => n.url === p.ja) || {};
    /* 並びは、日本語で書いた日（実際に起きた順）。英語版を足した日ではない */
    return { ...p, sortDate: ja.date || p.date, work: WORK_EN[ja.work] || ja.work || '' };
  })
  .sort((a, b) => (b.sortDate || '').localeCompare(a.sortDate || ''));
const enNoteBySlug = Object.fromEntries(enNotePairs.map((p) => [p.en.split('/')[3], p]));
const EN_THEMES = [
  ['Collecting and matching data', 'Crawling for trading-card lottery information and linking it to stores and products: misses, mix-ups, and things that broke without an error.', 0],
  ['Operations and costs', 'Daily jobs and servers, AI and database costs, and repairing data: measuring and fixing systems that keep running.', 1],
  ['iOS apps and the App Store', 'Review, builds, freezes, crashes and buttons that would not respond: what actually happened to an iPhone app.', 2],
  ['Game design, measured', 'Balancing decided by AI-vs-AI matches and automated play, and how bullet-hell patterns are made.', 3],
  ['Compared from official sources', 'Prices, terms and limits compared using only official information, with what could not be confirmed.', 4],
];
const enRow = (p, i) => `    <li class="rv" data-delay="${Math.min(i, 8) * 70}"><a class="note-row" href="${p.en}" hreflang="en" lang="en">
      <time datetime="${p.sortDate}">${p.sortDate.replace(/-/g, '.')}</time>
      <div><h3>${esc(p.title)}</h3><p>${esc(p.blurb || '')}</p>${p.work ? `
      <div class="tags"><span class="tag">${esc(p.work)}</span></div>` : ''}</div>
    </a></li>`;
enPage('/en/notes/', 'Notes — development logs with measured numbers | Koshin Studio',
  `${enNotePairs.length} development logs from building browser games and an iOS app: App Store review, ads, crawling, cost cuts and API migrations, with measured numbers.`,
  `<main><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/en/">Koshin Studio</a><i aria-hidden="true">›</i><span aria-current="page">Notes</span></nav>
  <h1>Notes</h1>
  <div class="rule"></div>
  <p class="lead">Development logs.<br>Most of them are about measuring before fixing.</p>
  <p class="rv">Written from real work records (commits and numbers measured at hand) while building browser games and an iPhone app. Each article is the English version of a Japanese original; the Japanese one is linked at the end. ${enNotePairs.length} articles. <a href="/en/feed.xml">RSS feed</a>.</p>
  <h2 class="rv" id="themes">Read by theme</h2>
${EN_THEMES.map(([t, lead, i]) => {
    const list = (noteThemes[i] ? noteThemes[i].slugs : []).map((s) => enNoteBySlug[s]).filter(Boolean);
    return list.length ? `  <h3 class="rv">${esc(t)}</h3>
  <p class="rv">${esc(lead)}</p>
  <ul class="plain">
${list.map((p) => `    <li><a href="${p.en}" hreflang="en" lang="en">${esc(p.title)}</a></li>`).join('\n')}
  </ul>` : '';
  }).filter(Boolean).join('\n')}
  <h2 class="rv" id="all">All articles, newest first</h2>
  <ul class="notes">
${enNotePairs.map(enRow).join('\n')}
  </ul>
</div></main>`);

const enTools = [
  { url: '/en/calc/gacha/', title: 'Gacha completion calculator', blurb: 'How many pulls, and how much money, to collect every type. The average, the pulls by which 90% of people finish, and whether a complete set is cheaper.' },
  { url: '/en/calc/gacha-rate/', title: 'Gacha drop rate and pity calculator', blurb: 'From the drop rate, how many pulls until you get it. Supports how many copies you want and a pity (guaranteed after N pulls).' },
  { url: '/en/calc/box-price/', title: 'TCG booster box price per pack calculator', blurb: 'Turn a booster box or set price into a price per pack and compare it with the list price. Typical pack counts per box for each game, counted from 179 listings.' },
  { url: '/en/calc/lottery/', title: 'Lottery win chance calculator', blurb: 'From the odds and the number of entries, the chance you win at least once. Works even when each entry has different odds.' },
].filter((t) => existsSync(here + t.url + 'index.html'));
enPage('/en/calc/', 'Tools — free gacha, lottery and TCG box calculators | Koshin Studio',
  'Free in-browser calculators: gacha completion, drop rate and pity, lottery win chance, and TCG booster box price per pack. Checked against 200,000 simulated players.',
  `<main><div class="wrap">
  <nav class="crumbs" aria-label="Breadcrumb"><a href="/en/">Koshin Studio</a><i aria-hidden="true">›</i><span aria-current="page">Tools</span></nav>
  <h1>Tools</h1>
  <div class="rule"></div>
  <p class="lead">Calculators</p>
  <p class="rv">These calculators run only in your browser. The numbers you enter are not sent anywhere. Each one is checked against the results of a computer simulation of 200,000 players.</p>
  <p class="rv">Each shows not only the average but also <strong>how long an unlucky player takes</strong> (the number of tries by which 90% and 99% of people succeed). Looking only at the average makes it easy to believe “it should hit by then.” If you are not sure which to use:</p>
  <ul class="rv">
    <li><strong>You want every type</strong> (capsule toys, randomly packed collections) → the completion calculator.</li>
    <li><strong>You want one specific item</strong> (a gacha with a fixed drop rate, with or without pity) → the drop rate and pity calculator.</li>
    <li><strong>You want to know whether a booster box is priced above retail</strong> → the price per pack calculator.</li>
    <li><strong>You enter several lottery sales</strong> (with known or estimated odds) → the lottery win chance calculator.</li>
  </ul>
  <p class="rv note">All of these are probabilities, not guarantees. Where the assumptions do not hold (odds that change mid-game, lotteries that forbid multiple entries), each page explains it under “when this calculation does not fit.”</p>
  <ul class="notes">
${enTools.map((t, i) => `    <li class="rv" data-delay="${i * 70}"><a class="note-row" href="${t.url}" hreflang="en" lang="en">
      <time>Calculator</time>
      <div><h3>${esc(t.title)}</h3><p>${esc(t.blurb)}</p></div>
    </a></li>`).join('\n')}
  </ul>
</div></main>`);

/* ---- /en/anime/：ガチアニメ診断ガイドの英語（2026-11-07） ----
   軸の名前・一言・二つ名は、診断の英語版（/app/shindananime/en/）と同じ文字列（data/anime-en.json）。
   タイプごとの頁（64 枚）は、日本語でも検索に出していない薄い頁なので、英語は作らない */
const animeEn = read('/data/anime-en.json');
const enNick = (t) => animeEn.nick.fixed[t.code] || [animeEn.nick.wm[t.letters[0] + t.letters[1]],
  animeEn.nick.st[t.letters[2] + t.letters[3]], animeEn.nick.vw[t.letters[4] + t.letters[5]]].join(' ');
const enSide = (t, i) => (t.letters[i] === animeEn.axes[i].pos.l ? animeEn.axes[i].pos : animeEn.axes[i].neg);
const EN_APP = '/app/shindananime/en/';
const enCta = (label) => `<p class="rv" style="margin-top:var(--s-400)"><a class="btn" data-play="shindananime" href="${EN_APP}">${label}</a><a class="btn ghost" href="/en/works/shindananime/" hreflang="en" lang="en">About this quiz</a></p>`;
const enChip = (t) => `<span class="type-chip"><b>${t.code}</b><span>${esc(enNick(t))}</span></span>`;
const enAnimeCrumb = (here) => `<nav class="crumbs" aria-label="You are here"><a href="/en/">Koshin Studio</a><i aria-hidden="true">›</i>${here === 'Guide' ? '' : '<a href="/en/anime/">Anime Type Quiz guide</a><i aria-hidden="true">›</i>'}<span aria-current="page">${esc(here === 'Guide' ? 'Anime Type Quiz guide' : here)}</span></nav>`;

enPage('/en/anime/', 'Anime Type Quiz guide: the 6 axes and 64 types | Koshin Studio',
  'A guide to the Anime Type Quiz: what its six axes measure, how the 64 types and their names are made, and how anime are matched to your type.',
  `<main><div class="wrap">
  ${enAnimeCrumb('Guide')}
  <h1>Anime Type Quiz guide</h1>
  <div class="rule"></div>
  <p class="lead">What the six axes and the 64 types<br>of the Anime Type Quiz actually mean.</p>
  <p class="rv"><strong>New here?</strong> Start with <a href="/en/anime/guide/" hreflang="en" lang="en">how to choose an anime quiz</a> (what to look for, how to answer, how to read the result).</p>

  <h2 class="rv">How the quiz works</h2>
  <p class="rv">The Anime Type Quiz measures your taste in anime on <strong>six axes</strong>, from 12 up to 50 multiple-choice questions. Each axis gets one letter for the side you lean to, and the letters together form your type code (for example <code>RDCP-VM</code>). Every axis has two sides, so there are 2<sup>6</sup> = <strong>64 types</strong>.</p>
  <p class="rv">Every anime in the quiz’s database has values on the same six axes. Your result is chosen by treating your six values and each anime’s six values as vectors and measuring how close they are (cosine similarity).</p>
  ${enCta('Take the quiz (free, 1 minute)')}

  <h2 class="rv">The six axes</h2>
  <div class="kinds">
${animeEn.axes.map((a, i) => `    <div class="kind rv" data-delay="${i * 60}"><h3>${esc(a.label)}<i>${a.pos.l} / ${a.neg.l}</i></h3>
      <p>${esc(a.ask)} ${esc(a.pos.name)} or ${esc(a.neg.name)}.</p></div>`).join('\n')}
  </div>
  <p class="rv"><a href="/en/anime/axes/" hreflang="en" lang="en">Read about the six axes →</a></p>

  <h2 class="rv">64 types</h2>
  <p class="rv">Each type’s name combines world × aftertaste, structure × sub-taste, and visuals × viewing style. Four common ones:</p>
  <div class="type-list rv">${featured.map(enChip).join('')}</div>
  <p class="rv"><a href="/en/anime/types/" hreflang="en" lang="en">See all 64 types →</a></p>
</div></main>`);

const enGuideFaq = [
  { q: 'Is the anime quiz free? How many questions are there?',
    a: 'The Anime Type Quiz is free. The first 12 questions (about 30 seconds) give you your type and your destined anime. Keep answering and it extends to up to 50 questions. All are multiple choice.' },
  { q: 'Is the anime quiz accurate?',
    a: 'It depends what “accurate” means. Your type is fairly stable even with 12 questions: with simulated respondents, more than 90% landed on the same side letter by letter. Your destined anime moves as you add questions: the anime picked after 12 questions is still first after 50 for only 1 in 5 to 8 people. The quiz measures how close an anime is to your taste, not whether you will enjoy it.' },
  { q: 'Are my answers or results saved anywhere?',
    a: 'No. Your answers are computed only on your device and are not sent to a server.' },
  { q: 'Will I get the same result every time?',
    a: 'Your type tends to be stable, but your destined anime changes with how you answer, the era setting and the genres you choose. Mark an anime as watched and the next best one replaces it.' },
  { q: 'Does it pick older anime?',
    a: 'Less often. 90.5% of the anime in the database are from 2000 or later, and it leans toward newer and widely discussed titles. On the result screen you can choose any era, 2010 or later, or 2018 or later.' },
];
enPage('/en/anime/guide/', 'How to choose an anime quiz that finds shows you will like | Koshin Studio',
  'Four things to check when choosing an anime personality quiz, how to answer, and how to read the result, with what the Anime Type Quiz measures and numbers measured on this site.',
  `<main><div class="wrap">
  ${enAnimeCrumb('How to choose an anime quiz')}
  <h1>How to choose an anime quiz</h1>
  <div class="rule"></div>
  <p class="lead">Whether a quiz result “fits”<br>depends on what it measures.</p>
  <p class="rv">There are many anime quizzes, and similar names hide different methods. This page covers what to look at when choosing one, how to answer, and how to read the result, using the <a href="/en/works/shindananime/" hreflang="en" lang="en">Anime Type Quiz</a> as the example. The numbers were measured on this site.</p>

  <h2 class="rv">Two kinds of anime quiz</h2>
  <ul class="rv">
    <li><strong>Quizzes that assign a type.</strong> You answer questions and get your “anime taste type” or a character. The result is a category.</li>
    <li><strong>Quizzes that recommend shows.</strong> From your taste they name what to watch. The result is a title.</li>
  </ul>
  <p class="rv">The Anime Type Quiz gives <strong>both at once</strong>: a type on six axes (for example <code>RDCP-VM</code>), and then one destined anime and two runners-up from its database.</p>

  <h2 class="rv">Four things to check when choosing an anime quiz</h2>
  <h3>1. Does it say what it measures?</h3>
  <p class="rv">“You are this type” means little if you cannot see the basis. The Anime Type Quiz measures six axes: <strong>world, aftertaste, structure and pace, sub-taste, visuals vs story, and viewing style</strong>. Each is explained on <a href="/en/anime/axes/" hreflang="en" lang="en">the six axes</a>.</p>
  <h3>2. Can you see why you got your result?</h3>
  <p class="rv">Each letter of the type code shows which side of an axis you leaned to. The result screen shows how far you leaned on each axis and a match percentage for each anime, computed from the same measure used to rank them (<a href="/en/notes/match-percent/" hreflang="en" lang="en">why 80% was beating 82%</a> explains how).</p>
  <h3>3. How many anime does it choose from?</h3>
  <p class="rv">The quiz chooses from <strong>6,074 anime</strong>. It started from 16,177 entries and dropped those with too few review words to place on the axes. The criteria, and the resulting bias (90.5% from 2000 or later), are in <a href="/en/notes/anime-db/" hreflang="en" lang="en">the article on the database</a>.</p>
  <h3>4. Where do your answers go?</h3>
  <p class="rv">The Anime Type Quiz computes your answers only on your device and does not send them to a server. See the <a href="/en/privacy/" hreflang="en" lang="en">privacy policy</a>.</p>

  <h2 class="rv">How to answer</h2>
  <ul class="rv">
    <li><strong>Go with your gut.</strong> For questions you hesitate on, “somewhat” is enough.</li>
    <li><strong>Avoid answering “neither” again and again.</strong> If everything is in the middle, the axes cannot point anywhere and the result blurs.</li>
    <li><strong>Start with 12, continue if you like.</strong> Twelve questions (about 30 seconds) give your type and destined anime. Continuing extends to up to 50 questions and also weighs picture quality and era, plus likes such as romance, horror or isekai.</li>
    <li><strong>Mark shows you have seen.</strong> The next best one takes its place.</li>
    <li><strong>Switch the era on the result screen.</strong> Any era, 2010 or later, or 2018 or later.</li>
  </ul>

  <h2 class="rv">Reading the result: the type is stable, the anime moves</h2>
  <p class="rv">How much the result changes between 12 and 50 questions was measured with 1,000 simulated respondents (<a href="/en/notes/shindan12/" hreflang="en" lang="en">how much changes when the quiz is cut to 12 questions</a>).</p>
  <ul class="rv">
    <li><strong>The type is mostly right even when short.</strong> Letter by letter, more than 90% land on the same side even with moderately noisy answers.</li>
    <li><strong>The destined anime moves as questions are added.</strong> The anime picked at 12 questions is still first at 50 for only 1 in 5 to 8 people. Choosing one out of 6,000 means small differences in input reorder the top.</li>
  </ul>
  <p class="rv">If you only want your type, 12 questions are enough. For a better pick, keep going: 50 questions get about 1.7 to 1.9 times closer to your “true” taste.</p>

  <h2 class="rv">What a quiz can and cannot tell you</h2>
  <ul class="rv">
    <li><strong>It can tell:</strong> the <strong>tendency</strong> of your taste, and anime close to it.</li>
    <li><strong>It cannot tell:</strong> whether you will <strong>enjoy</strong> a given anime. It measures closeness between taste and work.</li>
    <li><strong>It is biased:</strong> the database leans toward newer and widely discussed anime, so older or less discussed titles come up less.</li>
    <li><strong>Taste changes:</strong> today’s result may not be next year’s.</li>
  </ul>
  <h2 class="rv">FAQ</h2>
${enGuideFaq.map((f) => `  <h3>${esc(f.q)}</h3>\n  <p class="rv">${esc(f.a)}</p>`).join('\n')}
  ${enCta('Take the Anime Type Quiz (free, 1 minute)')}
  <p class="rv" style="margin-top:var(--s-400)">Read next: <a href="/en/anime/axes/" hreflang="en" lang="en">the six axes</a> / <a href="/en/anime/types/" hreflang="en" lang="en">all 64 types</a> / <a href="/en/anime/" hreflang="en" lang="en">guide home</a></p>
  <p class="note">The quiz’s anime titles appear in English where an English title could be matched; otherwise in Japanese.</p>
</div></main>`);

enPage('/en/anime/axes/', 'The six axes of the Anime Type Quiz: what each one measures | Koshin Studio',
  'World, aftertaste, structure and pace, sub-taste, visuals vs story, and viewing style: what each of the Anime Type Quiz’s six axes measures.',
  `<main><div class="wrap">
  ${enAnimeCrumb('The six axes')}
  <h1>The six axes</h1>
  <div class="rule"></div>
  <p class="lead">These six are what the Anime Type Quiz measures.<br>Each has two sides, and the side you lean to becomes a letter.</p>
${animeEn.axes.map((a) => `
  <h2 class="rv">${esc(a.label)}<span class="axis-code"> ${a.pos.l} / ${a.neg.l}</span></h2>
  <p class="rv"><em>${esc(a.ask)}</em></p>
  <p class="rv">${esc(a.body)}</p>
  <div class="axis-sides rv">
    <div><b>${a.pos.l}：${esc(a.pos.name)}</b><p>${esc(a.pos.desc)}.</p></div>
    <div><b>${a.neg.l}：${esc(a.neg.name)}</b><p>${esc(a.neg.desc)}.</p></div>
  </div>`).join('\n')}

  <h2 class="rv">About picture quality and era</h2>
  <p class="rv">As an item outside the type code, the quiz also asks whether you prefer newer, high-quality anime or any era. Within one type, this and your genre likes and dislikes change which anime are chosen.</p>
  ${enCta('Take the quiz (free, 1 minute)')}
  <p class="rv"><a href="/en/anime/types/" hreflang="en" lang="en">See all 64 types →</a></p>
</div></main>`);

const enCodeEx = typeByCode['RDCP-VM'];
const enGroups = [['R', 'D'], ['R', 'H'], ['F', 'D'], ['F', 'H']].map(([w, m]) => ({
  title: `${animeEn.axes[0][w === 'R' ? 'pos' : 'neg'].name} × ${animeEn.axes[1][m === 'D' ? 'pos' : 'neg'].name}`,
  list: animeTypes.filter((t) => t.letters[0] === w && t.letters[1] === m),
}));
enPage('/en/anime/types/', 'All 64 types of the Anime Type Quiz, with their names | Koshin Studio',
  'All 64 types of the Anime Type Quiz, grouped by world and aftertaste, with each type’s name and code, and how to read a type code.',
  `<main><div class="wrap">
  ${enAnimeCrumb('All 64 types')}
  <h1>64 types</h1>
  <div class="rule"></div>
  <p class="lead">Six axes combine into 64 types.<br>Grouped here by world and aftertaste.</p>

  <h2 class="rv">How to read a type code</h2>
  <p class="rv">A type code is one letter per axis for the side you leaned to. For example <code>${enCodeEx.code}</code> (“${esc(enNick(enCodeEx))}”) is made of these six letters:</p>
  <div class="scroll rv"><table>
    <tr><th>Axis</th><th>Letter</th><th>Side</th></tr>
${enCodeEx.letters.map((l, i) => { const side = enSide(enCodeEx, i); return `    <tr><td>${esc(animeEn.axes[i].label)}</td><td><code>${esc(l)}</code></td><td>${esc(side.name)}: ${esc(side.desc)}</td></tr>`; }).join('\n')}
  </table></div>
  <p class="rv">Each axis has two sides, so 2<sup>6</sup> = <strong>64 types</strong>. How the quiz works is in <a href="/en/anime/guide/" hreflang="en" lang="en">how to choose an anime quiz</a>, and what the axes mean is in <a href="/en/anime/axes/" hreflang="en" lang="en">the six axes</a>.</p>
${enGroups.map((g) => `
  <h2 class="rv">${esc(g.title)}</h2>
  <div class="type-list rv">${g.list.map(enChip).join('')}</div>`).join('\n')}
  ${enCta('Find your type')}
</div></main>`);

/* 英語の記事の配信（RSS）。日本語の feed.xml とは別に */
writeFileSync(here + '/en/feed.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n' +
  `  <title>Koshin Studio — Notes (English)</title>\n  <link>${SITE}/en/notes/</link>\n` +
  '  <description>Development logs from building browser games and an iOS app, with measured numbers</description>\n  <language>en</language>\n' +
  `  <atom:link href="${SITE}/en/feed.xml" rel="self" type="application/rss+xml"/>\n` +
  enNotePairs.slice(0, 50).map((p) => `  <item>\n    <title>${esc(p.title)}</title>\n` +
    `    <link>${SITE}${p.en}</link>\n    <guid isPermaLink="true">${SITE}${p.en}</guid>\n` +
    `    <pubDate>${new Date((p.date || p.sortDate) + 'T00:00:00+09:00').toUTCString()}</pubDate>\n` +
    `    <description>${esc(p.blurb || '')}</description>\n  </item>`).join('\n') +
  '\n</channel>\n</rss>\n');

/* ---- トップ ---- */
const kindKeys = Object.keys(kinds);

/* まわりを回るもの：作品の表紙が先、足りない分は分野の札で埋める */
const orbitCells = []
  .concat(works.map((w) => ({
    href: w.url, img: w.cover, label: w.title, sub: kinds[w.kind].ja,
  })))
  .concat(kindKeys.map((k) => ({
    href: '/works/#' + k, label: kinds[k].label, sub: kinds[k].ja, note: kinds[k].note,
  })));

const orbitHtml = orbitCells.map((c, i) => `      <a class="orb${c.img ? ' has-img' : ''}" href="${c.href}" style="--i:${i}">
        ${c.img
          ? `<picture><source srcset="${base(c.img)}.webp" type="image/webp"><img src="${base(c.img)}.jpg" alt="" width="360" height="360" loading="eager" decoding="async"></picture>`
          : `<span class="orb-mark">${esc(c.label)}</span>`}
        <span class="orb-cap">${esc(c.img ? c.label : c.sub)}</span>
      </a>`).join('\n');

/* 分野の札（本文側） */
const kindHtml = kindKeys.map((k, i) => {
  const n = works.filter((w) => w.kind === k).length;
  return `      <a class="kind rv" data-delay="${i * 70}" href="/works/#${k}">
        <span class="kind-n">${String(i + 1).padStart(2, '0')}</span>
        <h3>${kinds[k].label}<i>${kinds[k].ja}</i></h3>
        <p>${kinds[k].note}</p>
        <span class="kind-count">${n ? n + ' 点' : '準備中'}</span>
      </a>`;
}).join('\n');

/* 表紙に出す作ったもの。/works/ と同じ札をそのまま使うので、
   作品が増えたら表紙もそのまま育つ。一つの作品を大写しにすると、
   その一つのための場所に見えてしまう */
const FEATURED = ['danmaku-maker', 'nazotterun'];   /* 表紙で代表作として大きく見せるもの */
const worksTeaser = works.filter((w) => !FEATURED.includes(w.slug) && w.status === '公開中').slice(0, 6).map(workCard).join('\n');

/* 記録の抜粋 */
const noteTeaser = records.slice(0, 3).map(noteRow).join('\n');

let home = readFileSync(here + '/index.html', 'utf8');
const put = (key, body) => {
  home = home.replace(
    new RegExp('<!--' + key + ':start-->[\\s\\S]*?<!--' + key + ':end-->'),
    '<!--' + key + ':start-->\n' + body + '\n    <!--' + key + ':end-->'
  );
};
const logoSvg = existsSync(here + '/assets/logotype.svg')
  ? readFileSync(here + '/assets/logotype.svg', 'utf8').replace(/\n\s*/g, ' ')
  : '';
put('logo', logoSvg);
put('orbit', orbitHtml);
put('kinds', kindHtml);
put('works', worksTeaser);
put('notes', noteTeaser);
put('picks', picks.slice(0, 3).map(noteRow).join('\n'));
writeFileSync(here + '/index.html', home);


/* ============================================================
   さがしてもらうための下ごしらえ
     ・正規 URL（canonical）と og:url を全ページに入れる
     ・構造化データ（JSON-LD）を、ページの種類に応じて入れる
     ・sitemap.xml と robots.txt を書き出す
   手で書いたページにも後から差し込むので、ページを足しても勝手に付く。
   ============================================================ */
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = dir + '/' + e.name;
    if (e.isDirectory()) {
      if (['vendor', 'assets', 'data', 'tools'].includes(e.name)) continue;
      if (full.endsWith('/works/sushitsumu/play')) continue;
      walk(full, out);
    } else if (e.name.endsWith('.html') && e.name !== '404.html') out.push(full);
  }
  return out;
}

const pages = walk(here).sort();
const urlOf = (f) => {
  let u = f.slice(here.length).replace(/\/index\.html$/, '/');
  /* Cloudflare Pages は /x.html を /x へ 308 で転送する。正規の URL（canonical・sitemap・構造化データ）は、
     転送先の形（.html なし）にそろえる。転送される URL を載せると、Search Console に
     「ページにリダイレクトがあります」と出る */
  if (!u.endsWith('/') && u.endsWith('.html')) u = u.replace(/\.html$/, '');
  return SITE + (u === '' ? '/' : u);
};

const workBySlug = Object.fromEntries(works.map((w) => [w.slug, w]));
const noteBySlug = Object.fromEntries(notes.map((n) => [n.slug, n]));

/* 英語版。data/en.json に「日本語のページ ⇄ 英語のページ」の対を書く。
   対になったページには、お互いを指す hreflang と、言語の切り替えのリンクが入る。
   英語版は /en/ の下に、手で書く（機械翻訳のままは出さない） */
const enPairs = existsSync(here + '/data/en.json') ? read('/data/en.json') : [];
const enByPath = Object.fromEntries(enPairs.map((p) => [p.en, p]));
/* 言語ごとの入口（/en/ /es/ /zh/ …）。data/langs.json。ここにある言語の入口どうしは、
   日本語のトップ（/）も含めて、互いに hreflang で結ぶ。x-default は英語 */
const I18N = existsSync(here + '/data/langs.json') ? read('/data/langs.json') : {};
const hubPaths = Object.fromEntries(Object.values(I18N).map((l) => [l.path, true]));
const jaToEn = Object.fromEntries(enPairs.map((p) => [p.ja, p]));
/* 日本語・英語のほかに、同じ作品の別言語のページがある場合（data/en.json の alt）。
   全部のページを hreflang で結び、<html lang> と og:locale を正しく出す。
   alt の各項目: { "path", "locale", "title", "blurb" }。app があれば構造化データに配信先を入れる */
const altPageMeta = {};
const altGroupByPath = {};
for (const p of enPairs) {
  if (!p.alt) continue;
  const members = [['ja', p.ja], ['en', p.en]];
  altPageMeta[p.en] = { lang: 'en', locale: 'en_US', title: p.title, blurb: p.blurb, app: p.app, cover: p.cover };
  for (const [lang, a] of Object.entries(p.alt)) {
    members.push([lang, a.path]);
    altPageMeta[a.path] = { lang, locale: a.locale, title: a.title, blurb: a.blurb, app: p.app, cover: p.cover };
  }
  for (const m of members) altGroupByPath[m[1]] = { members, xdefault: p.en };
}

/* 本名は書かない。確かめようのないことを構造化データに入れると、
   検索側にも読む人にも嘘をつくことになる。
   代わりに、footer に出しているのと同じ公開の持ち場だけを繋ぐ */
const KOSHIN = { '@type': 'Person', '@id': SITE + '#koshin', name: 'Koshin', jobTitle: 'Webエンジニア・アプリエンジニア',
  url: SITE + '/about/', worksFor: { '@id': SITE + '#studio' } };
const PERSON = {
  '@type': 'Organization', '@id': SITE + '#studio', name: 'Koshin Studio', alternateName: ['KoshinStudio'], founder: { '@id': SITE + '#koshin' },
  url: SITE, description: 'iPhone アプリ、ブラウザゲーム、Web サイトを、企画から公開、公開後の運用まで制作しているスタジオです。作ったゲームとアプリ、料金の目安、制作の記録を公開しています。',
  logo: SITE + '/assets/icon/icon-512.png', image: SITE + '/assets/og/og_home.jpg',
  knowsAbout: ['iPhone アプリ開発', 'SwiftUI', 'ブラウザゲーム開発', 'three.js', 'Web サイト制作', 'Cloudflare Workers', '業務の自動化'],
  areaServed: { '@type': 'Country', name: '日本' },
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', url: SITE + '/contact/', availableLanguage: ['ja', 'en'] },
  sameAs: (conf.social || []).map((x) => x.url),
};

/* og 画像の在り処。head に入れるものと同じ絵を構造化データからも指す */
const ogFor = (rel) => {
  const n = 'og' + (rel === '/index.html' ? '_home'
    : rel.replace(/\/index\.html$/, '').replace(/\.html$/, '').replace(/\//g, '_')) + '.jpg';
  return existsSync(here + '/assets/og/' + n)
    ? SITE + '/assets/og/' + n
    : rel.startsWith('/anime/') ? SITE + '/assets/og/og_works_shindananime.jpg'
    : SITE + '/assets/sushitsumu-wide.jpg';
};

/* 英語ページの共有カード：自分の絵があればそれ、無ければ日本語側の絵 */
const ogForPair = (relEn, relJa) => {
  const own = ogFor(relEn);
  return /\/og_en_|\/og_[a-z]{2}_/.test(own) ? own : ogFor(relJa);
};

/* 作品ページ（LP）の最初に出している画面写真。data/lp/<作品>.json の media から取る（配っている jpg があるものだけ） */
const lpShotsMemo = {};
const lpShots = (slug) => {
  if (lpShotsMemo[slug]) return lpShotsMemo[slug];
  const f = '/data/lp/' + slug + '.json';
  const lp = existsSync(here + f) ? (read(f).ja || {}) : {};
  return (lpShotsMemo[slug] = ((lp.media || {}).imgs || []).map((x) => x.src + '.jpg').filter((u) => existsSync(here + u)).map((u) => SITE + u));
};

/* 作品ページ（LP）の「よくある質問」：画面の <details> から FAQPage を作る（目に見える文と同じ） */
function faqFromDetails(file) {
  const src = readFileSync(file, 'utf8');
  const box = src.match(/<div class="faq">([\s\S]*?)<\/div>\s*<\/section>/);
  if (!box) return [];
  const plain = (t) => t.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const qa = [...box[1].matchAll(/<summary>([\s\S]*?)<\/summary>\s*<div class="a">([\s\S]*?)<\/div>/g)]
    .map((m) => ({ '@type': 'Question', name: plain(m[1]), acceptedAnswer: { '@type': 'Answer', text: plain(m[2]) } }));
  return qa.length ? [{ '@type': 'FAQPage', mainEntity: qa }] : [];
}

function ldFor(file, url) {
  const rel = file.slice(here.length);
  const page = (name) => ({ '@type': 'WebPage', name: name, url: url,
    inLanguage: 'ja', isPartOf: { '@id': SITE + '#studio' }, primaryImageOfPage: ogFor(rel) });
  const crumbs = (trail) => ({
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((t, i) => ({
      '@type': 'ListItem', position: i + 1, name: t[0], item: SITE + t[1],
    })),
  });
  if (rel === '/en/anime/guide/index.html') return [page('How to choose an anime quiz'),
    { '@type': 'FAQPage', mainEntity: enGuideFaq.map((f) => ({ '@type': 'Question', name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    crumbs([['Koshin Studio', '/en/'], ['Anime Type Quiz guide', '/en/anime/'], ['How to choose an anime quiz', '/en/anime/guide/']])];
  /* 弾幕メーカーのブラウザ版（お試し）。ブラウザで遊べるゲームとして書く。
     よくある質問は、頁の「よくある質問 / FAQ」の h3 + p から取る（目に見える文と同じ） */
  const tryM = rel.match(/^(\/en)?\/works\/danmaku-maker\/try\/index\.html$/);
  if (tryM) {
    const en = !!tryM[1];
    const src = readFileSync(file, 'utf8');
    const plain = (t) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    const fm = src.match(/<h2>(?:よくある質問|FAQ)<\/h2>([\s\S]*?)<p><a /);
    const qa = fm ? [...fm[1].matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)]
      .map((m) => ({ '@type': 'Question', name: plain(m[1]), acceptedAnswer: { '@type': 'Answer', text: plain(m[2]) } })) : [];
    const desc = (src.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
    const home = en ? '/en/' : '/', works = en ? '/en/works/danmaku-maker/' : '/works/danmaku-maker/';
    return [
      { '@type': 'VideoGame', name: en ? 'Danmaku Maker (browser version)' : '弾幕メーカー ブラウザ版', alternateName: en ? ['Danmaku Maker', 'bullet hell maker'] : ['弾幕メーカー', '弾幕作成ツール', '弾幕ジェネレーター'],
        url: url, description: desc, inLanguage: en ? 'en' : 'ja', image: SITE + '/assets/danmaku-maker-square@2x.jpg',
        applicationCategory: 'GameApplication', operatingSystem: 'Web', gamePlatform: 'Web browser', playMode: 'SinglePlayer',
        genre: en ? ['Bullet hell', 'Shoot \'em up', 'Level editor'] : ['弾幕シューティング', 'ステージ作成'], isAccessibleForFree: true,
        author: { '@id': SITE + '#studio' }, publisher: { '@id': SITE + '#studio' },
        isPartOf: { '@type': 'VideoGame', name: en ? 'Danmaku Maker' : '弾幕メーカー', url: SITE + works },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' } },
      ...(qa.length ? [{ '@type': 'FAQPage', mainEntity: qa }] : []),
      crumbs([['Koshin Studio', home], ['Works', home + 'works/'], [en ? 'Danmaku Maker' : '弾幕メーカー', works], [en ? 'Browser version' : 'ブラウザ版', works + 'try/']]),
    ];
  }
  if (rel === '/index.html') {
    return [
      PERSON,
      { '@type': 'WebSite', url: SITE, name: 'Koshin Studio', alternateName: ['KoshinStudio'], publisher: { '@id': SITE + '#studio' },
        inLanguage: 'ja' },
      { '@type': 'ItemList', name: '作ったもの',
        itemListElement: works.map((w, i) => ({
          '@type': 'ListItem', position: i + 1, url: SITE + w.url, name: w.title })) },
    ];
  }
  const wm = rel.match(/^\/works\/([^/]+)\/index\.html$/);
  if (wm && workBySlug[wm[1]]) {
    const w = workBySlug[wm[1]];
    const type = w.kind === 'game' ? 'VideoGame' : 'SoftwareApplication';
    /* 絵と分野は作品ごとに違う。ここを決め打ちにしていたせいで、
       どの作品の構造化データにも すし積む の絵と「落ち物パズル」が
       入っていた。検索側には「中身と合っていない」と読まれる。
       image は works.json の image → 表紙の @2x → 共有カード の順で拾う。
       genre は書いてある作品だけに入れる（嘘を書くより落とす） */
    const wImage = w.image ? SITE + w.image
      : w.cover ? SITE + w.cover + '@2x.jpg'
      : ogFor(rel);
    return [
      { '@type': type, name: w.title, url: SITE + w.url, description: w.blurb,
        inLanguage: 'ja', image: wImage,
        /* 画面写真（紹介ページの最初に出している絵と同じもの） */
        ...(lpShots(w.slug).length ? { screenshot: lpShots(w.slug) } : {}),
        /* category は作品ごとに違うことがある（診断アプリを「実用」に
           入れるのは実態と合わない）ので、works.json の category が
           あればそちらを使う。無ければ今まで通りの決め打ち */
        applicationCategory: w.category || (w.kind === 'game' ? 'GameApplication' : 'UtilitiesApplication'),
        operatingSystem: w.os || 'Web', ...(w.status === '公開中' ? { datePublished: w.year } : {}),
        /* App Store に出しているアプリは、配信先を構造化データに入れる
           （works.json の appStoreUrl。無い作品には何も足さない） */
        ...(w.appStoreUrl ? { downloadUrl: w.appStoreUrl, installUrl: w.appStoreUrl } : {}),
        ...(w.kind === 'game'
          ? { gamePlatform: w.os === 'iOS' ? 'iOS (iPhone, iPad)' : 'Web browser', playMode: w.playMode || 'SinglePlayer',
              ...(w.genre && w.genre.length ? { genre: w.genre } : {}) }
          : {}),
        author: { '@id': SITE + '#studio' }, publisher: { '@id': SITE + '#studio' },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' } },
      crumbs([['Koshin Studio', '/'], ['Works', '/works/'], [w.title, w.url]]),
      /* よくある質問。ページの目に見える内容と揃っているものだけ書く
         （works.json の faq がそのまま本文にも出る） */
      ...(faqFromDetails(file).length ? faqFromDetails(file) : w.faq && w.faq.length ? [{
        '@type': 'FAQPage',
        mainEntity: w.faq.map((f) => ({
          '@type': 'Question', name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      }] : []),
    ];
  }
  /* 英語の一覧（build が組む /en/notes/ と /en/calc/） */
  if (rel === '/en/notes/index.html') return [crumbs([['Koshin Studio', '/en/'], ['Notes', '/en/notes/']]),
    { '@type': 'CollectionPage', name: 'Notes', url: url, inLanguage: 'en', isPartOf: { '@id': SITE + '#studio' } },
    { '@type': 'ItemList', name: 'Development logs', numberOfItems: enNotePairs.length,
      itemListElement: enNotePairs.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + p.en, name: p.title })) }];
  if (rel === '/en/calc/index.html') return [crumbs([['Koshin Studio', '/en/'], ['Tools', '/en/calc/']]),
    { '@type': 'CollectionPage', name: 'Tools', url: url, inLanguage: 'en', isPartOf: { '@id': SITE + '#studio' } },
    { '@type': 'ItemList', name: 'Calculators',
      itemListElement: enTools.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + t.url, name: t.title })) }];
  const em = rel.match(/^\/en\/notes\/([^/]+)\/index\.html$/);
  if (em && enByPath['/en/notes/' + em[1] + '/']) {
    const p = enByPath['/en/notes/' + em[1] + '/'];
    /* 「FAQ」の見出しの下の h3 + p を FAQPage にも出す（日本語の「よくある質問」と同じ扱い） */
    const faqLd = [];
    const fm = readFileSync(file, 'utf8').match(/<h2[^>]*>(?:FAQ|Frequently asked questions)<\/h2>([\s\S]*?)(?=<h2|<!--related|<\/main>)/i);
    if (fm) {
      const plain = (t) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
      const qa = [...fm[1].matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)]
        .map((m) => ({ '@type': 'Question', name: plain(m[1]), acceptedAnswer: { '@type': 'Answer', text: plain(m[2]) } }));
      if (qa.length) faqLd.push({ '@type': 'FAQPage', mainEntity: qa });
    }
    return [
      ...faqLd,
      { '@type': 'BlogPosting', headline: p.title, url: SITE + p.en, description: p.blurb,
        datePublished: p.date, dateModified: p.updated || p.date, inLanguage: 'en',
        image: ogForPair(rel, p.ja + 'index.html'),
        author: { '@id': SITE + '#koshin' }, publisher: { '@id': SITE + '#studio' },
        mainEntityOfPage: SITE + p.en,
        /* 日本語の元記事。翻訳であることを、検索側にも伝える */
        translationOfWork: { '@type': 'BlogPosting', url: SITE + p.ja, inLanguage: 'ja' } },
      KOSHIN,
      crumbs([['Koshin Studio', '/en/'], ['Notes', '/en/notes/'], [p.title, p.en]]),
    ];
  }
  const am = altPageMeta[rel.replace(/index\.html$/, '')];
  if (am && am.app) {
    const amPath = rel.replace(/index\.html$/, '');
    return [
      { '@type': 'SoftwareApplication', name: am.title, url: url, description: am.blurb, inLanguage: am.lang,
        operatingSystem: 'iOS', applicationCategory: 'UtilitiesApplication',
        downloadUrl: am.app, installUrl: am.app,
        ...(am.cover ? { image: SITE + am.cover } : {}),
        author: { '@id': SITE + '#studio' }, publisher: { '@id': SITE + '#studio' },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' } },
      crumbs([['Koshin Studio', '/en/'], [am.title, amPath]]),
    ];
  }
  /* 記事（notes）の各言語版：英語版と同じ BlogPosting を、その言語の inLanguage で出す */
  if (am && !am.app && /^\/[^/]+\/notes\//.test(rel)) {
    const amPath = rel.replace(/index\.html$/, '');
    const pair = enPairs.find((q) => q.alt && Object.values(q.alt).some((x) => x.path === amPath));
    if (pair) {
      return [
        { '@type': 'BlogPosting', headline: am.title, url: url, description: am.blurb,
          datePublished: pair.date, dateModified: pair.updated || pair.date, inLanguage: am.lang,
          image: ogFor(rel),
          author: { '@id': SITE + '#studio' }, publisher: { '@id': SITE + '#studio' },
          mainEntityOfPage: url,
          translationOfWork: { '@type': 'BlogPosting', url: SITE + pair.ja, inLanguage: 'ja' } },
        crumbs([['Koshin Studio', '/en/'], [am.title, amPath]]),
      ];
    }
  }
  const ep = enByPath[rel.replace(/index\.html$/, '')];
  if (ep && !em) {
    /* 英語の作品ページは、日本語側の作品データ（種別・絵・年）を借りて、
       VideoGame / SoftwareApplication として書く。言語は en */
    const wj = (ep.ja.match(/^\/works\/([^/]+)\/$/) || [])[1];
    const w = wj && workBySlug[wj];
    if (w) {
      const wImage = w.image ? SITE + w.image : w.cover ? SITE + w.cover + '@2x.jpg' : ogForPair(rel, ep.ja + 'index.html');
      return [
        { '@type': w.kind === 'game' ? 'VideoGame' : 'SoftwareApplication', name: ep.title, url: url, description: ep.blurb,
          inLanguage: 'en', image: wImage,
          ...(lpShots(w.slug).length ? { screenshot: lpShots(w.slug) } : {}),
          applicationCategory: w.category || (w.kind === 'game' ? 'GameApplication' : 'UtilitiesApplication'),
          operatingSystem: w.os || 'Web', ...(w.status === '公開中' ? { datePublished: w.year } : {}),
          ...(w.appStoreUrl ? { downloadUrl: w.appStoreUrl, installUrl: w.appStoreUrl } : {}),
          ...(w.kind === 'game' ? { gamePlatform: w.os === 'iOS' ? 'iOS (iPhone, iPad)' : 'Web browser', playMode: w.playMode || 'SinglePlayer' } : {}),
          author: { '@id': SITE + '#studio' }, publisher: { '@id': SITE + '#studio' },
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' } },
        crumbs([['Koshin Studio', '/en/'], ['Works', '/en/works/'], [ep.title, ep.en]]),
        ...faqFromDetails(file),
      ];
    }
    const pg = page(ep.title); pg.inLanguage = 'en';
    return [pg, crumbs([['Koshin Studio', '/en/'], [ep.title, ep.en]])];
  }
  const cl = rel.match(/^\/([a-z]{2})\/calc\/(gacha|gacha-rate|lottery|box-price)\/index\.html$/);
  if (cl && I18N[cl[1]]) {
    const h1 = (readFileSync(file, 'utf8').match(/<h1>(.*?)<\/h1>/) || [, ''])[1];
    return [
      { '@type': 'WebApplication', name: h1, url: url, applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any (browser)', inLanguage: 'ja', isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
        author: { '@id': SITE + '#studio' }, publisher: { '@id': SITE + '#studio' } },
      crumbs([['Koshin Studio', I18N[cl[1]].path], ['Tools', I18N[cl[1]].path + 'calc/'], [h1, '/' + cl[1] + '/calc/' + cl[2] + '/']]),
    ];
  }
  const hm = rel.match(/^\/([a-z]{2})\/index\.html$/);
  if (hm && I18N[hm[1]]) return [page('Koshin Studio — ' + I18N[hm[1]].label), crumbs([['Koshin Studio', I18N[hm[1]].path]])];
  const nm = rel.match(/^\/notes\/([^/]+)\/index\.html$/);
  if (nm && noteBySlug[nm[1]]) {
    const nn = noteBySlug[nm[1]];
    /* 「よくある質問」の見出しの下の h3 + p を、FAQPage にも出す（本文と同じ文なので食い違わない） */
    const faqLd = [];
    const fm = readFileSync(file, 'utf8').match(/<h2[^>]*>よくある質問<\/h2>([\s\S]*?)(?=<h2|<!--related|<\/main>)/);
    if (fm) {
      const plain = (t) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
      const qa = [...fm[1].matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)]
        .map((m) => ({ '@type': 'Question', name: plain(m[1]), acceptedAnswer: { '@type': 'Answer', text: plain(m[2]) } }));
      if (qa.length) faqLd.push({ '@type': 'FAQPage', mainEntity: qa });
    }
    return [
      ...faqLd,
      { '@type': 'BlogPosting', headline: nn.title, url: SITE + nn.url, description: nn.blurb,
        datePublished: nn.date, dateModified: nn.updated || nn.date, inLanguage: 'ja',
        image: ogFor(rel),
        author: { '@id': SITE + '#koshin' }, publisher: { '@id': SITE + '#studio' },
        mainEntityOfPage: SITE + nn.url,
        ...(jaToEn[nn.url] ? { workTranslation: { '@type': 'BlogPosting', url: SITE + jaToEn[nn.url].en, inLanguage: 'en' } } : {}) },
      KOSHIN,
      crumbs([['Koshin Studio', '/'], isPick(nn) ? ['Picks', '/picks/'] : ['Notes', '/notes/'], [nn.title, nn.url]]),
    ];
  }
  if (rel === '/en/works/index.html') return [crumbs([['Koshin Studio', '/en/'], ['Works', '/en/works/']]),
    { '@type': 'CollectionPage', name: 'Works', url: url, inLanguage: 'en', isPartOf: { '@id': SITE + '#studio' } }];
  if (rel === '/works/index.html') return [crumbs([['Koshin Studio', '/'], ['Works', '/works/']]),
    { '@type': 'CollectionPage', name: 'Works', url: url, inLanguage: 'ja', isPartOf: { '@id': SITE + '#studio' } },
    { '@type': 'ItemList', name: '作ったもの',
      itemListElement: works.map((w, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + w.url, name: w.title })) }];
  if (rel === '/notes/index.html') return [crumbs([['Koshin Studio', '/'], ['Notes', '/notes/']]),
    { '@type': 'CollectionPage', name: 'Notes', url: url, inLanguage: 'ja', isPartOf: { '@id': SITE + '#studio' } },
    { '@type': 'ItemList', name: '制作の記録',
      itemListElement: records.map((n, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + n.url, name: n.title })) }];
  if (rel === '/picks/index.html') return [crumbs([['Koshin Studio', '/'], ['Picks', '/picks/']]),
    { '@type': 'CollectionPage', name: 'Picks', url: url, inLanguage: 'ja', isPartOf: { '@id': SITE + '#studio' } },
    { '@type': 'ItemList', name: '比べたもの・買ったもの',
      itemListElement: picks.map((n, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + n.url, name: n.title })) }];
  const tool = { '/calc/gacha/index.html': ['ガチャのコンプリート計算機', '/calc/gacha/'], '/calc/gacha-rate/index.html': ['ガチャの当たり確率・天井計算機', '/calc/gacha-rate/'], '/calc/lottery/index.html': ['抽選の当選確率計算機', '/calc/lottery/'], '/calc/box-price/index.html': ['トレカの BOX・パックの単価換算計算機', '/calc/box-price/'] }[rel];
  if (tool) return [crumbs([['Koshin Studio', '/'], ['Tools', '/calc/'], [tool[0], tool[1]]]),
    { '@type': 'WebApplication', name: tool[0], url: SITE + tool[1], applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (ブラウザ)', inLanguage: 'ja', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
      author: { '@id': SITE + '#studio' }, publisher: { '@id': SITE + '#studio' } }];
  if (rel === '/calc/index.html') return [crumbs([['Koshin Studio', '/'], ['Tools', '/calc/']]),
    { '@type': 'CollectionPage', name: 'Tools', url: url, inLanguage: 'ja', isPartOf: { '@id': SITE + '#studio' } }];
  if (rel === '/about/index.html') {
    const tools = [].concat(...(stack.groups || []).map((g) => g.items || []));
    return [
      PERSON, KOSHIN,
      { '@type': 'AboutPage', name: 'About', url: url, inLanguage: 'ja',
        isPartOf: { '@id': SITE + '#studio' } },
      { '@type': 'ItemList', name: '使っている道具',
        itemListElement: tools.map((t, i) => ({
          '@type': 'ListItem', position: i + 1, name: t.n })) },
      crumbs([['Koshin Studio', '/'], ['About', '/about/']]),
    ];
  }
  if (rel === '/anime/index.html') return [page('ガチアニメ診断ガイド'), crumbs([['Koshin Studio', '/'], ['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/']])];
  if (rel === '/anime/guide/index.html') return [page('アニメ診断の選び方'),
    { '@type': 'FAQPage', mainEntity: guideFaq.map((f) => ({ '@type': 'Question', name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    crumbs([['Koshin Studio', '/'], ['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['選び方', '/anime/guide/']])];
  if (rel === '/anime/axes/index.html') return [page('6つの軸'), crumbs([['Koshin Studio', '/'], ['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['6つの軸', '/anime/axes/']])];
  if (rel === '/anime/types/index.html') return [page('64タイプ一覧'), crumbs([['Koshin Studio', '/'], ['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['64タイプ', '/anime/types/']])];
  const tm = rel.match(/^\/anime\/types\/([^/]+)\/index\.html$/);
  if (tm && typeByCode[tm[1].toUpperCase()]) {
    const t = typeByCode[tm[1].toUpperCase()];
    return [page(t.code + '「' + t.nickname + '」'),
      crumbs([['Koshin Studio', '/'], ['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['64タイプ', '/anime/types/'], [t.code, typeUrl(t.code)]])];
  }
  if (rel === '/privacy/index.html') {
    return [page('プライバシーポリシー'),
      crumbs([['Koshin Studio', '/'], ['プライバシーポリシー', '/privacy/']])];
  }
  const gm = rel.match(/^\/works\/([^/]+)\/guide\.html$/);
  if (gm && workBySlug[gm[1]]) {
    const w = workBySlug[gm[1]];
    return [
      { '@type': 'WebPage', name: w.title + ' 遊び方', url: url, inLanguage: 'ja',
        primaryImageOfPage: ogFor(rel),
        about: { '@type': 'VideoGame', name: w.title, url: SITE + w.url } },
      crumbs([['Koshin Studio', '/'], ['Works', '/works/'], [w.title, w.url],
              ['遊び方', w.url + 'guide']]),
    ];
  }
  return null;
}

/* style.css の中の書体にも印を付ける。書体は style.css より長く持たせて
   いるので、字を足して作り直したときに古いものを掴むと豆腐になる */
{
  const cssPath = here + '/style.css';
  if (existsSync(cssPath)) {
    const before = readFileSync(cssPath, 'utf8');
    const after = before.replace(/url\("(\/vendor\/fonts\/[^"?]+)(\?v=[0-9a-f]+)?"\)/g,
      (m, path) => 'url("' + stamped(path) + '")');
    if (after !== before) writeFileSync(cssPath, after);
  }
}

for (const file of pages) {
  const rel = file.slice(here.length);
  let html = readFileSync(file, 'utf8');
  /* 脚の SNS 欄と、広告の枠を差し替える（data/site.json が元） */
  /* 帯（ナビゲーション）。いまいる場所に aria-current を付け、品書きの項目には
     順番（--i）を持たせる（スマホで開いたとき、上から順に少しずつ遅れて現れる）。
     本文へ飛ぶリンク（キーボードで最初に止まる）も、帯の前に置く */
  {
    const en = rel.startsWith('/en/');
    const items = en
      ? [['/en/works/', 'Works'], ['/en/services/', 'Services'], ['/en/notes/', 'Notes'], ['/en/about/', 'About'], ['/', '日本語', 'ja'], ['/en/contact/', 'Contact', '', 'nav-cta']]
      : [['/works/', 'Works'], ['/services/', 'Services'], ['/notes/', 'Notes'], ['/about/', 'About'], ['/contact/', 'Contact', '', 'nav-cta']];
    /* 計算機（/calc/）と Picks は Works・Notes の下の頁として扱う（帯では、その親を「いまここ」にする） */
    const parentOf = (pth) => pth.replace(/^\/(en\/)?calc\//, '/$1works/').replace(/^\/picks\//, '/notes/');
    const atPath = rel.replace(/index\.html$/, "");
    const cur = (href) => !href.includes('#') && href !== '/' && href !== '/en/' && parentOf(atPath).startsWith(href);
    const nav = items.map(([href, label, lang, cls], i) =>
      `<a href="${href}"${cls ? ` class="${cls}"` : ''}${lang ? ` hreflang="${lang}" lang="${lang}"` : ''}${cur(href) ? ' aria-current="page"' : ''} style="--i:${i}">${label}</a>`).join('');
    const skip = `<a class="skip" href="#main">${en ? 'Skip to content' : '本文へスキップ'}</a>\n`;
    html = html.replace(/(?:<a class="skip" href="#main">[^<]*<\/a>\n)?<header class="site"><div class="wrap">\s*<a class="logo" href="\/(?:en\/)?">(?:<img[^>]*>)?Koshin Studio<\/a>\s*<nav[^>]*>[\s\S]*?<\/nav>/,
      skip + `<header class="site"><div class="wrap">\n  <a class="logo" href="${en ? '/en/' : '/'}"><img class="logo-mark" src="/favicon.svg" alt="" width="28" height="28">Koshin Studio</a>\n  <nav aria-label="${en ? 'Main' : 'メイン'}">${nav}</nav>`);
    /* 本文へ飛ぶ先 */
    if (!/<main[^>]*\bid=/.test(html)) html = html.replace(/<main(\s|>)/, '<main id="main"$1');
  }
  /* アイコン（Phosphor、MIT）。頁には <svg class="ico" data-ico="名前"></svg> とだけ書けば、
     中身はここが入れる（組み直しても同じ形になる） */
  html = html.replace(/<svg class="ico" data-ico="([a-z0-9-]+)"[^>]*>[\s\S]*?<\/svg>/g, (m, n) =>
    ICONS[n] ? `<svg class="ico" data-ico="${n}" viewBox="0 0 256 256" aria-hidden="true" focusable="false">${ICONS[n]}</svg>` : m);
  /* 英語の頁は、脚が空のまま作られていた（プライバシーも連絡先も、たどれなかった）。入れる */
  html = html.replace('<footer class="site"><div class="wrap"></div></footer>',
    '<footer class="site"><div class="wrap">\n  <span>© 2026 Koshin Studio</span>\n  <nav><a href="/en/" hreflang="en" lang="en">English</a><a href="/en/works/" hreflang="en" lang="en">Works</a><a href="/en/about/" hreflang="en" lang="en">About</a><a href="/en/about/#contact" hreflang="en" lang="en">Contact</a><a href="/en/privacy/" hreflang="en" lang="en">Privacy</a><a href="/" hreflang="ja" lang="ja">日本語</a></nav>\n</div></footer>');
  html = html.replace(/(<footer class="site"><div class="wrap">[\s\S]*?)<nav>[\s\S]*?<\/nav>(\s*<\/div><\/footer>)/,
    '$1' + (I18N[rel.split('/')[1]]
      ? '<nav><a href="/en/works/" hreflang="en" lang="en">Works</a><a href="/en/services/" hreflang="en" lang="en">Services</a><a href="/en/notes/" hreflang="en" lang="en">Notes</a><a href="/en/about/" hreflang="en" lang="en">About</a><a href="/en/contact/" hreflang="en" lang="en">Contact</a><a href="/en/privacy/" hreflang="en" lang="en">Privacy</a><a href="/" hreflang="ja" lang="ja">日本語</a></nav>'
      : '<nav><a href="/works/">Works</a><a href="/services/">Services</a><a href="/notes/">Notes</a><a href="/picks/">Picks</a><a href="/about/">運営者情報</a><a href="/contact/">お問い合わせ</a><a href="/privacy/">プライバシーポリシー</a><a href="/en/" hreflang="en" lang="en">English</a></nav>') + '$2');
  html = html.replace(/<div class="sns-row">[\s\S]*?<\/div>/g, `<div class="sns-row">${socialHtml}</div>`);
  if (!/class="sns-row"/.test(html)) {
    html = html.replace('<footer class="site"><div class="wrap">\n  <span>© 2026 Koshin Studio</span>',
      `<footer class="site"><div class="wrap">\n  <span>© 2026 Koshin Studio</span>\n  <div class="sns-row">${socialHtml}</div>`);
  }
  /* 連絡先（data/site.json の contact） */
  const ct = conf.contact || {};
  /* 主役はひとつだけ置く。メールがあればメール、無ければフォーム。
     両方あるときは、フォームを控えに回す。
     フォームしか無いのに小さな副ボタンだと、仕事を頼む頁として弱い */
  const ctMailMain = ct.email
    ? `<a class="ct-main" href="mailto:${ct.email}?subject=${encodeURIComponent('お問い合わせ')}">${esc(ct.email)}<span>メールで送る</span></a>`
    : '';
  const ctFormMain = ct.form
    ? `<a class="ct-main" href="${ct.form}" target="_blank" rel="noopener">お問い合わせフォーム<span>ここから送れます</span></a>`
    : '';
  const ctFormSub = ct.form
    ? `<a class="ct-sub" href="${ct.form}" target="_blank" rel="noopener">フォームから送る</a>` : '';
  const ctHtml = ct.email ? ctMailMain + ctFormSub : ctFormMain;
  /* 連絡先がまだ無いときは、節ごと出さない（「準備中」と書くより、何も書かないほうが良い） */
  if (!ctHtml) html = html.replace(/\s*<!--contact-section:start-->[\s\S]*?<!--contact-section:end-->/, '');
  html = html.replace(/<!--contact:start-->[\s\S]*?<!--contact:end-->/,
    '<!--contact:start-->' + ctHtml + '<!--contact:end-->');

  /* パンくず（見る人にも、検索にも効く） */
  const TRAIL = {
    '/works/index.html': [['Works', '/works/']],
    '/services/index.html': [['Services', '/services/']],
    '/services/prepare/index.html': [['Services', '/services/'], ['ご用意いただくもの', '/services/prepare/']],
    '/contact/index.html': [['Contact', '/contact/']],
    '/notes/index.html': [['Notes', '/notes/']],
    '/about/index.html': [['About', '/about/']],
    '/anime/index.html': [['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/']],
    '/anime/axes/index.html': [['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['6つの軸', '/anime/axes/']],
    '/anime/guide/index.html': [['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['選び方', '/anime/guide/']],
    '/anime/types/index.html': [['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['64タイプ', '/anime/types/']],
    '/privacy/index.html': [['プライバシーポリシー', '/privacy/']],
    '/picks/index.html': [['Picks', '/picks/']],
    '/calc/index.html': [['Works', '/works/'], ['計算機', '/calc/']],
    '/calc/gacha/index.html': [['Works', '/works/'], ['計算機', '/calc/'], ['ガチャのコンプリート計算機', '/calc/gacha/']],
    '/calc/gacha-rate/index.html': [['Works', '/works/'], ['計算機', '/calc/'], ['ガチャの当たり確率・天井計算機', '/calc/gacha-rate/']],
    '/calc/lottery/index.html': [['Works', '/works/'], ['計算機', '/calc/'], ['抽選の当選確率計算機', '/calc/lottery/']],
    '/calc/box-price/index.html': [['Works', '/works/'], ['計算機', '/calc/'], ['トレカの BOX・パックの単価換算計算機', '/calc/box-price/']],
  };
  let trail = TRAIL[rel];
  const wm2 = rel.match(/^\/works\/([^/]+)\//);
  const nm2 = rel.match(/^\/notes\/([^/]+)\//);
  const am2 = rel.match(/^\/anime\/types\/([^/]+)\/index\.html$/);
  if (am2 && typeByCode[am2[1].toUpperCase()]) {
    trail = [['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['64タイプ', '/anime/types/'], [am2[1].toUpperCase(), '/anime/types/' + am2[1] + '/']];
  }
  if (wm2 && workBySlug[wm2[1]]) {
    const w = workBySlug[wm2[1]];
    trail = [['Works', '/works/']].concat(
      rel.endsWith('/index.html') && rel === w.url + 'index.html'
        ? [[w.title, w.url]] : [[w.title, w.url], ['遊び方', rel.replace(/(index)?\.html$/, '')]]);
  } else if (nm2 && noteBySlug[nm2[1]]) {
    trail = [isPick(noteBySlug[nm2[1]]) ? ['Picks', '/picks/'] : ['Notes', '/notes/'], [noteBySlug[nm2[1]].title, noteBySlug[nm2[1]].url]];
  }
  /* 属性付きも消えるようにする（class="crumbs" だけを見ると一致せず、
     組み直すたびに増え続けていた） */
  const L = I18N[rel.split('/')[1]] || null;
  const isEn = !!L || !!altPageMeta[rel.replace(/index\.html$/, '')];
  if (!isEn) html = html.replace(/\s*<nav class="crumbs"[^>]*>[\s\S]*?<\/nav>/g, '');
  if (trail && !isEn) {
    const items = [['Koshin Studio', '/']].concat(trail);
    const cr = '<nav class="crumbs" aria-label="現在地">' + items.map((t, i) =>
      i === items.length - 1
        ? `<span aria-current="page">${esc(t[0])}</span>`
        : `<a href="${t[1]}">${esc(t[0])}</a><i aria-hidden="true">›</i>`).join('') + '</nav>';
    html = html.replace(/(<main[^>]*>\s*<div class="wrap">)/, `$1\n  ${cr}`);
  }

  const ads = conf.ads || {};
  html = html.replace(/<div class="ad-slot"[^>]*>[\s\S]*?<\/div>\s*<!--\/ad-->/g, (m) => {
    const kind = (m.match(/data-slot="([^"]+)"/) || [, 'article'])[1];
    const id = (ads.slots || {})[kind];
    const inner = ads.enabled && ads.client && id
      ? `<ins class="adsbygoogle" style="display:block" data-ad-client="${ads.client}" data-ad-slot="${id}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script>`
      : '';
    return `<div class="ad-slot" data-slot="${kind}"${inner ? '' : ' hidden'}>${inner}</div>\n<!--/ad-->`;
  });
  /* 枠だけ置いても出ない。読み込む側の script が要る。
     入れっぱなしにすると、広告を止めたあとも向こうへ繋ぎに行くので、
     枠が生きているページにだけ、そのつど入れ直す */
  html = html.replace(/\n?\s*<script async src="https:\/\/pagead2\.googlesyndication\.com[^>]*><\/script>/g, '');
  html = html.replace(/\n?\s*<meta name="google-adsense-account"[^>]*>/g, '');
  const live = ads.enabled && ads.client && /<ins class="adsbygoogle"/.test(html);
  /* 審査中は枠が無くても、サイトの確認用に script とメタタグだけ入れる（広告は出ない） */
  /* 広告の script は、中身のある頁（記事・作品・計算機・解説）にだけ入れる。
     Google の方針では、案内・ナビゲーションだけの画面、内容の薄い画面、
     自動で並べただけの画面には広告を出せない（一覧・タイプ別・404・あつかいは除く）。
     サイトの確認用のメタタグは、全頁に残す */
  const adPath = rel.replace(/index\.html$/, '');
  /* 遊ぶ画面（/try/）には広告を入れない。自動広告が弾幕の上に重なると、遊べなくなる */
  const isContentPage = (/^\/(en\/)?(notes|works|calc)\/[^/]+\//.test(adPath) && !/\/try\/$/.test(adPath)) ||
    /^\/anime\/(guide|axes)\//.test(adPath) || /^\/works\/[^/]+\/guide\.html$/.test(rel);
  if (live || (ads.verify && ads.client)) {
    html = html.replace('</head>',
      `<meta name="google-adsense-account" content="${ads.client}">\n` +
      (live || isContentPage
        ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ads.client}" crossorigin="anonymous"></script>\n` : '') +
      '</head>');
  }
  /* 記事の「書いた人」を、見える形で出す（E-E-A-T。運営者は About に書いてある） */
  const bm = rel.match(/^\/(en\/)?notes\/([^/]+)\/index\.html$/);
  if (bm) {
    let pubDate = null;
    if (!bm[1]) pubDate = (noteBySlug[bm[2]] || {}).date;
    else { const pr = enPairs.find((x) => x.en === `/en/notes/${bm[2]}/`); pubDate = pr && pr.date; }
    html = html.replace(/\n?[ \t]*<!--byline-->[\s\S]*?<!--\/byline-->/g, '');
    const by = bm[1]
      ? `<!--byline--><p class="note byline">Written by <a href="/en/about/#operator">Koshin</a> (web engineer and app engineer)${pubDate ? ' · published ' + pubDate : ''}</p><!--/byline-->`
      : `<!--byline--><p class="note byline">書いた人：<a href="/about/#operator">Koshin</a>（Web エンジニア・アプリエンジニア）${pubDate ? '　公開：' + pubDate : ''}</p><!--/byline-->`;
    html = html.replace(/<p class="lead">/, `${by}<p class="lead">`);
  }
  const url = urlOf(file);
  html = html.replace(/\n?\s*<link rel="preload" href="\/vendor\/fonts\/[^>]*>/g, '')
  html = html.replace(/\n?\s*<link rel="canonical"[^>]*>/g, '')
             .replace(/\n?\s*<meta property="og:url"[^>]*>/g, '')
             .replace(/\n?\s*<meta name="twitter:card"[^>]*>/g, '')
             .replace(/\n?\s*<meta property="og:site_name"[^>]*>/g, '')
             .replace(/\n?\s*<meta property="og:locale"[^>]*>/g, '')
             .replace(/\n?\s*<link rel="alternate" hreflang="[^"]*"[^>]*>/g, '')
             .replace(/\n?\s*<link rel="alternate" type="application\/rss\+xml"[^>]*>/g, '')
             .replace(/\n?\s*<link rel="alternate" type="text\/markdown"[^>]*>/g, '')
             .replace(/\n?\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  let ld = ldFor(file, url);
  /* お試し（/works/<作品>/try/）：ブラウザで遊べるゲームとして書く（弾幕メーカーは上で専用に書いている） */
  const tryG = rel.match(/^\/works\/([^/]+)\/try\/index\.html$/);
  if (!ld && tryG && workBySlug[tryG[1]]) {
    const w = workBySlug[tryG[1]];
    const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
    ld = [
      { '@type': 'VideoGame', name: w.title + ' ブラウザ版', url: url, description: desc || w.blurb, inLanguage: 'ja',
        ...(w.cover ? { image: SITE + w.cover + '@2x.jpg' } : {}),
        applicationCategory: 'GameApplication', operatingSystem: 'Web', gamePlatform: 'Web browser', playMode: w.playMode || 'SinglePlayer',
        ...(w.genre && w.genre.length ? { genre: w.genre } : {}), isAccessibleForFree: true,
        author: { '@id': SITE + '#studio' }, publisher: { '@id': SITE + '#studio' },
        isPartOf: { '@type': 'VideoGame', name: w.title, url: SITE + w.url },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' } },
      { '@type': 'BreadcrumbList', itemListElement: [['Koshin Studio', '/'], ['Works', '/works/'], [w.title, w.url], ['ブラウザ版', w.url + 'try/']]
        .map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t[0], item: SITE + t[1] })) },
    ];
  }
  /* どの決まりにも当たらなかった頁（お問い合わせ・Services・アプリごとの規約など）にも、
     頁の種類とパンくずだけは書く。中身は、その頁の目に見える文（h1・パンくず・description）から取る */
  if (!ld) {
    const plainT = (t) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    const h1 = plainT((html.match(/<h1(?! class="logo-xl")[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1]) || plainT((html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1]);
    const desc = plainT((html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1]);
    const relU = url.slice(SITE.length);
    const enP = /^\/en\//.test(relU);
    const nav = html.match(/<nav class="crumbs"[^>]*>([\s\S]*?)<\/nav>/);
    let trailLd = nav ? [...nav[1].matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [plainT(m[2]), m[1]]) : [];
    if (!trailLd.length) {
      trailLd = [['Koshin Studio', enP ? '/en/' : '/']];
      /* アプリごとの規約・連絡先（/nazotterun/… /zentei/…）は、その作品の下に置く */
      const own = relU.match(/^\/([^/]+)\/(?:privacy|terms|contact)\/$/);
      if (own && workBySlug[own[1]]) trailLd.push(['Works', '/works/'], [workBySlug[own[1]].title, workBySlug[own[1]].url]);
      const grp = relU.match(/^\/anime\/types\/[^/]+\/$/);
      if (grp) trailLd.push(['Works', '/works/'], ['ガチアニメ診断', '/works/shindananime/'], ['ガイド', '/anime/'], ['64タイプ', '/anime/types/']);
      const sv = relU.match(/^(\/en)?\/services\/[^/]+\/$/);
      if (sv) trailLd.push(['Services', (sv[1] || '') + '/services/']);
    }
    trailLd.push([h1, relU]);
    const type = /\/contact\/$/.test(relU) ? 'ContactPage' : 'WebPage';
    ld = [
      { '@type': type, name: h1, url: url, ...(desc ? { description: desc } : {}), inLanguage: 'ja',
        isPartOf: { '@id': SITE + '#studio' }, primaryImageOfPage: ogFor(rel) },
      { '@type': 'BreadcrumbList', itemListElement: trailLd.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t[0], item: SITE + t[1] })) },
    ];
  }
  /* Services（日英）：料金の目安の表と「よくある質問」を、画面に出ている文からそのまま書く。
     金額は「〜から」の目安なので、下限（minPrice）として出す。読み取れない行は金額を書かない */
  /* トップにも同じ料金の表が出ているので、同じ形で出す（2026-12-29） */
  if (/^\/(en\/)?services\/index\.html$/.test(rel) || rel === '/index.html') {
    const plainT = (t) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    const yen = (t) => {
      const x = plainT(t).replace(/[,，\s¥￥]/g, '');
      let m;
      if ((m = x.match(/^([\d.]+)万円$/))) return Math.round(parseFloat(m[1]) * 10000);
      if ((m = x.match(/^(\d+)円?$/))) return parseInt(m[1], 10);
      return null;
    };
    const list = html.match(/<ul class="price-list">([\s\S]*?)<\/ul>/);
    const offers = list ? [...list[1].matchAll(/<li><div><h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p><\/div><p class="amt">([\s\S]*?)<\/p><\/li>/g)].map((m) => {
      const price = yen((m[3].match(/<b>([\s\S]*?)<\/b>/) || [, ''])[1]);
      return { '@type': 'Offer', itemOffered: { '@type': 'Service', name: plainT(m[1]), description: plainT(m[2]) },
        ...(price ? { priceSpecification: { '@type': 'PriceSpecification', minPrice: price, priceCurrency: 'JPY' } } : {}) };
    }) : [];
    const en = rel.startsWith('/en/');
    if (offers.length) ld.push({ '@type': 'Service', name: en ? 'App, game and website development' : 'アプリ・ゲーム・Webサイトの制作',
      url: url, provider: { '@id': SITE + '#studio' }, areaServed: { '@type': 'Country', name: 'JP' },
      serviceType: offers.map((o) => o.itemOffered.name),
      hasOfferCatalog: { '@type': 'OfferCatalog', name: en ? 'Starting prices' : '料金の目安', itemListElement: offers } });
    if (!ld.some((x) => x['@type'] === 'FAQPage')) ld.push(...faqFromDetails(file));
  }
  /* 作品の遊び方の頁（works の下の guide.html）：目に見える「よくある質問 / FAQ」を FAQPage にも出す */
  if (ld && /^\/(en\/)?works\/[^/]+\/guide\.html$/.test(rel) && !ld.some((x) => x['@type'] === 'FAQPage')) {
    const fm = html.match(/<h2[^>]*>(?:よくある質問|FAQ)<\/h2>([\s\S]*?)(?=<h2|<p class="note">|<p style="margin-top|<\/main>)/);
    const plain = (t) => t.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    const qa = fm ? [...fm[1].matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)]
      .map((m) => ({ '@type': 'Question', name: plain(m[1]), acceptedAnswer: { '@type': 'Answer', text: plain(m[2]) } })) : [];
    if (qa.length) ld.push({ '@type': 'FAQPage', mainEntity: qa });
  }
  const pageMeta = altPageMeta[url.slice(SITE.length)] || null;
  const pageLang = pageMeta ? pageMeta.lang : (L ? L.lang : 'ja');
  const pageLocale = pageMeta ? pageMeta.locale : (L ? L.locale : 'ja_JP');
  html = html.replace(/<html lang="[^"]*">/, `<html lang="${pageLang}">`);
  const relUrl = url.slice(SITE.length);
  const pair = enByPath[relUrl] || jaToEn[relUrl];
  const hubSet = (relUrl === '/' || hubPaths[relUrl])
    ? [['ja', '/']].concat(Object.values(I18N).map((l) => [l.lang, l.path])) : null;
  /* 計算機は、日本語と各言語のページを、同じ組にする */
  const calcM = relUrl.match(/^(?:\/([a-z]{2}))?\/calc\/(gacha|gacha-rate|lottery|box-price)\/$/);
  const calcSet = calcM && (!calcM[1] || I18N[calcM[1]])
    ? [['ja', '/calc/' + calcM[2] + '/']].concat(Object.values(I18N).map((l) => [l.lang, l.path + 'calc/' + calcM[2] + '/'])) : null;
  const grp = hubSet || calcSet;
  const altGrp = altGroupByPath[relUrl] || null;
  const hreflangs = altGrp ? altGrp.members.map(([c, p]) => `<link rel="alternate" hreflang="${c}" href="${SITE + p}">`)
      .concat(`<link rel="alternate" hreflang="x-default" href="${SITE + altGrp.xdefault}">`)
    : grp ? grp.map(([c, p]) => `<link rel="alternate" hreflang="${c}" href="${SITE + p}">`)
      .concat(`<link rel="alternate" hreflang="x-default" href="${SITE + (hubSet ? '/en/' : '/en/calc/' + calcM[2] + '/')}">`)
    : pair ? [
    `<link rel="alternate" hreflang="ja" href="${SITE + pair.ja}">`,
    `<link rel="alternate" hreflang="en" href="${SITE + pair.en}">`,
    `<link rel="alternate" hreflang="x-default" href="${SITE + pair.en}">`,
  ] : [];
  /* 言語の切り替え。印の間は組むたびに作り直す */
  html = html.replace(/\n?<!--lang-->[\s\S]*?<!--\/lang-->\n?/g, '');
  if (pair) {
    const link = isEn
      ? `<a href="${pair.ja}" hreflang="ja" lang="ja">日本語版</a>`
      : `<a href="${pair.en}" hreflang="en" lang="en">English version</a>`;
    html = html.replace('<div class="rule"></div>', `<div class="rule"></div>\n<!--lang-->\n  <p class="note">${link}</p>\n<!--/lang-->`);
  }
  const head = [
    `<link rel="preload" href="${stamped('/vendor/fonts/ks-la-400.woff2')}" as="font" type="font/woff2" crossorigin>`,
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:site_name" content="Koshin Studio">`,
    `<meta property="og:locale" content="${pageLocale}">`,
    ...hreflangs,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<link rel="alternate" type="application/rss+xml" title="Koshin Studio — Notes" href="${SITE}/feed.xml">`,
    mdPaths.has(relUrl) ? `<link rel="alternate" type="text/markdown" href="${SITE + relUrl}index.md">` : '',
    ld ? `<script type="application/ld+json">${JSON.stringify(
      { '@context': 'https://schema.org', '@graph': ld }).replace(/"inLanguage":"ja"/g, `"inLanguage":"${pageLang}"`)
      .replace(/"jobTitle":"Webエンジニア・アプリエンジニア"/g, pageLang === 'en' ? '"jobTitle":"Web and app engineer"' : '$&')
      .replace(/"operatingSystem":"Any \(ブラウザ\)"/g, pageLang === 'en' ? '"operatingSystem":"Any (browser)"' : '$&')}</script>` : '',
    pageLang === 'en' ? `<link rel="alternate" type="application/rss+xml" title="Koshin Studio — Notes (English)" href="${SITE}/en/feed.xml">` : '',
  ].filter(Boolean).join('\n');
  html = html.replace('</head>', head + '\n</head>');
  /* ヘッダーのロゴ画像も、ファビコンと同じ印を付ける（絵を替えたら別の URL に） */
  html = html.replace(/src="\/favicon\.svg[^"]*"/g, () => `src="${stamped('/favicon.svg')}"`);
  /* ファビコン。絵を替えても、名前が同じだと、ブラウザは覚えた古い絵を使い続ける。
     中身の印（?v=）を付けて、替えたら別物として取りに行かせる。
     .ico も並べる（SVG に対応しない環境や、/favicon.ico を決め打ちで取る相手のため） */
  html = html.replace(/\n?\s*<link rel="icon"[^>]*>/g, '');
  html = html.replace('<script>document.documentElement.className+=" js"</script>',
    `<link rel="icon" href="${stamped('/favicon.ico')}" sizes="48x48">\n`
    + `<link rel="icon" href="${stamped('/favicon.svg')}" type="image/svg+xml" sizes="any">\n`
    /* Google は、検索結果のファビコンに、48px の倍数の正方形（PNG・ICO・SVG）を勧めている。
       SVG に画像を埋め込んだものだけだと拾われにくいので、192px の PNG も並べる */
    + `<link rel="icon" href="${stamped('/assets/icon/icon-192.png')}" type="image/png" sizes="192x192">\n`
    + '<script>document.documentElement.className+=" js"</script>');
  /* ホーム画面に置いたときの絵と、manifest。
     SVG だけだと iOS で何も出ない。消してから入れ直す */
  html = html.replace(/\n?\s*<link rel="apple-touch-icon"[^>]*>/g, '')
             .replace(/\n?\s*<link rel="manifest"[^>]*>/g, '');
  html = html.replace('<script>document.documentElement.className+=" js"</script>',
    `<link rel="apple-touch-icon" href="${stamped('/assets/icon/icon-180.png')}">\n`
    + '<link rel="manifest" href="/site.webmanifest">\n'
    + '<script>document.documentElement.className+=" js"</script>');

  /* GSAP（と ScrollTrigger）を使うのは、数字を数え上げる data-count と、
     スクロールで動く絵（feat-media）だけ。それが無いページには配らない
     （測ると、JavaScript を止めた状態は、初回表示が約2倍速い）。
     組み直しても、同じ結果になる（無いものは、消すだけ） */
  if (!/data-count|feat-media/.test(html)) {
    html = html.replace(/<script src="\/vendor\/(?:gsap|ScrollTrigger)\.min\.js[^"]*" defer><\/script>\n?/g, '');
  }

  /* 中身の印を付け直す。古い印は消してから入れるので、組み直しても増えない */
  html = html.replace(/(["'])(\/(?:style\.css|motion\.js))(\?v=[0-9a-f]+)?\1/g,
    (m, q, path) => q + stamped(path) + q);
  html = html.replace(/(["'])(\/vendor\/[A-Za-z0-9@._/-]+\.(?:js|woff2|css))(\?v=[0-9a-f]+)?\1/g,
    (m, q, path) => q + stamped(path) + q);

  /* 遊ぶ先を入れ直す。作品はそれぞれ自分の場所から配信しているので、
     行き先はここが持つ（works.json の play）。頁の側は
     data-play="<slug>" と書いておけばよく、配信先が変わっても
     直すのは works.json の一行だけ。組むたびに入れ直すので焼き付かない */
  html = html.replace(/<a([^>]*?)\sdata-play="([^"]+)"([^>]*?)>/g, (m, a, slug, b) => {
    const w = works.find((x) => x.slug === slug);
    if (!w || !w.play) return m;
    const rest = (a + b).replace(/\shref="[^"]*"/, '');
    return `<a${rest} data-play="${slug}" href="${w.play}">`;
  });

  /* 英語のページは、対になった日本語のページの絵を使う */
  const ogPath = enByPath[rel.replace(/index\.html$/, '')] ? ogForPair(rel, enByPath[rel.replace(/index\.html$/, '')].ja + 'index.html') : ogFor(rel);      /* 構造化データと同じ絵を指す */
  html = html.replace(/\n?\s*<meta property="og:image"[^>]*>/g, '')
             .replace(/\n?\s*<meta property="og:image:width"[^>]*>/g, '')
             .replace(/\n?\s*<meta property="og:image:height"[^>]*>/g, '');
  html = html.replace('</head>',
    `<meta property="og:image" content="${ogPath}">\n` +
    `<meta property="og:image:width" content="1200">\n` +
    `<meta property="og:image:height" content="630">\n</head>`);
  /* 目次（記事だけ）。見出し（h2）から作る。読む人が長い記事の中で迷わないのと、
     見出しへの直接のリンク（#...）が検索結果の「ジャンプ先」に出ることがあるため。
     組み直しても増えないよう、印の間を消してから入れ、id も付け直す */
  html = html.replace(/\n?<!--toc-->[\s\S]*?<!--\/toc-->\n?/g, '');
  if (/^\/notes\/[^/]+\/index\.html$/.test(rel)) {
    let k = 0; const items = [];
    html = html.replace(/<h2 class="rv"(?: id="[^"]*")?>([\s\S]*?)<\/h2>/g, (m, inner) => {
      k += 1; items.push([`s${k}`, inner.replace(/<[^>]+>/g, '')]);
      return `<h2 class="rv" id="s${k}">${inner}</h2>`;
    });
    if (items.length >= 3) {
      const toc = `\n<!--toc-->\n  <nav class="toc" aria-label="目次"><p>目次</p><ol>${
        items.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>\n<!--/toc-->\n`;
      html = html.replace(/(\s*)<h2 class="rv" id="s1">/, (m) => toc + m.replace(/^\s*/, '  '));
    }
  }

  /* 関連の読みもの。記事の終わりには「ほかの記録」、作品ページには
     「この作品の記録」を入れる。印の間は組むたびに作り直すので、増えない */
  html = html.replace(/\n?<!--related-->[\s\S]*?<!--\/related-->\n?/g, '');
  const relBlock = (title, list) => !list.length ? '' :
    `\n<!--related-->\n  <section class="related">\n  <p class="eyebrow">${title}</p>\n`
    + `  <ul class="related-list">\n${list.map((n) => `    <li><a href="${n.url}"><b>${esc(n.title)}</b><span>${esc(n.blurb)}</span></a></li>`).join('\n')}\n  </ul>\n  </section>\n<!--/related-->\n`;
  const rn = rel.match(/^\/notes\/([^/]+)\/index\.html$/);
  const rw = rel.match(/^\/works\/([^/]+)\/index\.html$/);
  let relHtml = '';
  if (rn && noteBySlug[rn[1]]) {
    const me = noteBySlug[rn[1]];
    /* 先に、notes.json の related（スラッグの配列）で指した記事。そのあとを、同じ作品の記事で埋める。
       埋めるときは、自分の次の記事から順に取る。全記事が同じ 3 本を指して、
       ほかの記事へリンクが届かなくなるのを防ぐため */
    const same = (n) => n.slug !== me.slug && isPick(n) === isPick(me);
    const pinned = (me.related || []).map((s) => noteBySlug[s]).filter((n) => n && same(n));
    const at = notes.indexOf(me);
    const rest = notes.slice(at + 1).concat(notes.slice(0, at)).filter((n) => same(n) && !pinned.includes(n))
      .sort((a, b) => (b.work === me.work) - (a.work === me.work));
    relHtml = relBlock(isPick(me) ? 'ほかの Picks' : 'ほかの記録', pinned.concat(rest).slice(0, 3));
  } else if (rw && workBySlug[rw[1]]) {
    relHtml = relBlock('この作品の記録', notes.filter((n) => n.work === workBySlug[rw[1]].title));
  }
  if (relHtml) html = html.replace(/<\/div>\s*<\/main>/, (m) => relHtml + m);
  /* 紹介の枠（記事だけ。アフィリエイト）。site.json の affiliate.enabled が true で、
     data/notes.json の記事に picks があり、data/picks.json のその項目に url がある時だけ出す。
     開示の一文を冒頭にも入れる（隠さない）。組み直しても増えないよう、印の間を消してから入れる */
  html = html.replace(/\n?<!--picks-->[\s\S]*?<!--\/picks-->\n?/g, '')
             .replace(/\n?<!--picks-note-->[\s\S]*?<!--\/picks-note-->\n?/g, '');
  /* 記事（notes の各言語版）は、読みやすさのために専用の組み方にする（style.css の body.article）。
     組み直しても増えないよう、class が無い <body> にだけ付ける */
  if (/^\/(?:[^/]+\/)?(?:notes\/[^/]+|about|privacy|works\/[^/]+)\/index\.html$/.test(rel)) html = html.replace(/<body(?: class="article(?: doc)?")?>/, /\/(?:about|privacy|works)\//.test(rel) ? '<body class="article doc">' : '<body class="article">');
  const af = conf.affiliate || {};
  /* 紹介の枠の対象：日本語・英語の記事（notes）と作品ページ（works）。
     ⚠️手で書いた枠（class="note picks-note" が印の外にある頁。スリーブ記事の各言語版）には重ねない */
  const pm = rel.match(/^\/(en\/)?(notes|works)\/([^/]+)\/index\.html$/);
  const pEntry = pm ? (pm[2] === 'notes' ? noteBySlug[pm[3]] : workBySlug[pm[3]]) : null;
  const pEn = !!(pm && pm[1]);
  if (af.enabled && pEntry && (pEntry.picks || []).length && !html.includes('picks-note')) {
    const items = pEntry.picks.map((id) => pickById[id]).filter((x) => x && x.url);
    if (items.length) {
      const disc = pEn ? (af.disclosure_en || af.disclosure || '') : (af.disclosure || '');
      const head = pEn ? 'Related items' : (pm[2] === 'works' ? '関連するもの' : 'この記事で紹介したもの');
      const box = `\n<!--picks-->
  <section class="picks" id="picks">
    <h2 id="picks-h">${head}</h2>
    <p class="note">${esc(disc)}</p>
    ${items.some((x) => pickRk[x.id]) ? `<p class="note">${pEn ? 'Cards with a photo are picked automatically from Rakuten\u2019s best sellers and reviews. I have not used them.' : '写真つきのカードは、楽天の売れ筋とレビューから機械的に選んだものです（使って選んだものではありません）。'}</p>` : ''}
    <ul class="plain pick-list">${items.map((x) => {
      const rk = pickRk[x.id];
      const aLink = `<a href="${esc(x.url)}" rel="sponsored noopener" target="_blank">${esc(pEn ? (x.name_en || x.name) : x.name)}</a>`;
      if (!rk) return `
      <li>${aLink}${x.service && !String(x.name).includes(x.service) ? ` (${esc(x.service)})` : ''} \u2014 ${esc(pEn ? (x.comment_en || x.comment || '') : (x.comment || ''))}</li>`;
      const stars = rk.reviewCount ? ` \u2605${rk.reviewAverage.toFixed(1)} (${rk.reviewCount})` : '';
      return `
      <li class="pick-card">
        <a class="pick-img" href="${esc(rk.url)}" rel="sponsored noopener" target="_blank"><img src="${esc(rk.image)}" alt="" width="100" height="100" loading="lazy" referrerpolicy="no-referrer"></a>
        <div class="pick-body">
          <a class="pick-title" href="${esc(rk.url)}" rel="sponsored noopener" target="_blank">${esc(rk.title)}</a>
          <div class="pick-meta">\u00a5${rk.price.toLocaleString('ja-JP')}${stars} \u00b7 ${esc(pEn ? (rk.shop === '楽天ブックス' ? 'Rakuten Books' : 'Rakuten Ichiba') : rk.shop)}</div>
          <div class="pick-links"><a class="btn pick-btn" href="${esc(rk.url)}" rel="sponsored noopener" target="_blank">${pEn ? 'View on Rakuten' : '楽天で見る'}</a> ${aLink}</div>
        </div>
      </li>`;
    }).join('')}
    </ul>
    ${items.some((x) => pickRk[x.id]) ? '<p class="note"><a href="https://webservice.rakuten.co.jp/" target="_blank" rel="noopener">Supported by Rakuten Developers</a></p>' : ''}
  </section>
<!--/picks-->\n`;
      html = html.replace(/<\/div>\s*<\/main>/, (m) => box + m);
      html = html.replace(/(<\/h1>)/, `$1\n<!--picks-note--><p class="note picks-note">${esc(disc)}</p><!--/picks-note-->`);
    }
  }
  /* コメント欄（記事だけ。giscus ＝ GitHub Discussions）。site.json の comments.categoryId が
     空の間は何も出さない。「コメントを開く」を押すまで、外部（giscus.app・GitHub）へは繋がない
     （読み込みが重くなるのと、押さない人の接続を増やさないため）。組み直しても増えない */
  html = html.replace(/\n?<!--comments-->[\s\S]*?<!--\/comments-->\n?/g, '');
  const cm = conf.comments || {};
  if (cm.repo && cm.repoId && cm.categoryId && /^\/notes\/[^/]+\/index\.html$/.test(rel)) {
    const box = `\n<!--comments-->
  <section class="comments" id="comments" data-repo="${esc(cm.repo)}" data-repo-id="${esc(cm.repoId)}"
    data-category="${esc(cm.category || 'Comments')}" data-category-id="${esc(cm.categoryId)}">
    <h2 id="comments-h">コメント</h2>
    <p>感想や、記事の間違いの指摘は、ここへ。書くには、GitHub のアカウントが要ります。</p>
    <p><button type="button" class="btn ghost" id="load-comments">コメントを開く</button></p>
    <p class="note">押すと、giscus（giscus.app）と GitHub に接続します。押さなければ、接続しません。詳しくは<a href="/privacy/">プライバシーポリシー</a>に書いています。</p>
    <div id="giscus-box"></div>
  </section>
<!--/comments-->\n`;
    html = html.replace(/<\/div>\s*<\/main>/, (m) => box + m);
  }

  /* og:type は頁の種類から決める（記事は article、ほかは website）。記事には公開日・更新日も添える。
     og:title / og:description が無い頁には、title と description から入れる。
     こちらで入れた分には印（data-auto）を付け、組むたびに作り直す（title を直したら、付いてくる） */
  html = html.replace(/\n?[ \t]*<meta property="og:(?:title|description)" content="[^"]*" data-auto>/g, '')
             .replace(/\n?[ \t]*<meta property="og:type"[^>]*>/g, '')
             .replace(/\n?[ \t]*<meta property="article:(?:published_time|modified_time)"[^>]*>/g, '');
  {
    const tt = (html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1].replace(/\s+/g, ' ').trim().replace(/"/g, '&quot;');
    const dd = (html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1];
    const nt = rel.match(/^\/(?:([a-z]{2})\/)?notes\/([^/]+)\/index\.html$/);
    const add = [];
    if (tt && !/<meta property="og:title"/.test(html)) add.push(`<meta property="og:title" content="${tt}" data-auto>`);
    if (dd && !/<meta property="og:description"/.test(html)) add.push(`<meta property="og:description" content="${dd}" data-auto>`);
    add.push(`<meta property="og:type" content="${nt ? 'article' : 'website'}">`);
    if (nt) {
      const relU = url.slice(SITE.length);
      const src = !nt[1] ? noteBySlug[nt[2]]
        : (enByPath[relU] || enPairs.find((q) => q.alt && Object.values(q.alt).some((x) => x.path === relU)));
      const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v + 'T00:00:00+09:00' : '');
      if (src && day(src.date)) {
        add.push(`<meta property="article:published_time" content="${day(src.date)}">`);
        if (day(src.updated) && src.updated !== src.date) add.push(`<meta property="article:modified_time" content="${day(src.updated)}">`);
      }
    }
    html = html.replace('</head>', add.join('\n') + '\n</head>');
  }

  /* 検索結果・Discover で、大きい画像と、長い抜粋を出してよい、という意思表示。
     noindex のページ（タイプ別など）には付けない。組み直しても増えないよう、消してから入れる */
  html = html.replace(/\n?<meta name="robots" content="index,follow[^"]*">/g, '');
  if (!/name="robots"/.test(html)) {
    html = html.replace('</head>', '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">\n</head>');
  }
  writeFileSync(file, html);
}

/* 最後に直した日。git が覚えている「実際に配った変更」の日を使う。
   組み直すたびに今日の日付を並べると、嘘の更新を報せることになる。
   git が無い所では日付を省く（無いほうが、間違った日より良い） */
const lastMod = (f) => {
  try {
    const d = execFileSync('git', ['log', '-1', '--format=%cs', '--', f],
      { cwd: here, encoding: 'utf8' }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  } catch (e) { return ''; }
};

writeFileSync(here + '/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemap.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'.replace('sitemap.org', 'sitemaps.org') +
  pages.filter((f) => !readFileSync(f, 'utf8').includes('name="robots" content="noindex')).map((f) => {
    const rel = f.slice(here.length);
    const pri = rel === '/index.html' ? '1.0'
      : /^\/(en\/)?(works|notes)\/index\.html$/.test(rel) || rel === '/en/index.html' ? '0.9'
      /* 英語の作品・記事・計算機も、日本語と同じ重みで出す（海外から来てもらうため） */
      : /^\/en\/(works|notes)\/[^/]+\/index\.html$/.test(rel) ? '0.8'
      : /^\/en\/calc\//.test(rel) ? '0.6'
      : /^\/works\/[^/]+\/index\.html$/.test(rel) ? '0.8'
      : /^\/notes\/[^/]+\/index\.html$/.test(rel) ? '0.8'
      : /^\/anime\/(index\.html|types\/index\.html|axes\/index\.html)$/.test(rel) ? '0.8'
      : /^\/anime\/types\/[^/]+\/index\.html$/.test(rel) ? '0.6'
      : /^\/about\/index\.html$/.test(rel) ? '0.7' : '0.5';
    const m = lastMod(f);
    /* 言語の対（日本語 ⇄ 英語）を、頁の head と同じく sitemap にも書く。
       頁に書いた hreflang をそのまま写すので、食い違わない */
    const alts = [...readFileSync(f, 'utf8').matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)]
      .map((x) => `<xhtml:link rel="alternate" hreflang="${x[1]}" href="${x[2]}"/>`).join('');
    /* 名前空間の違う xhtml:link は、規格上 loc・lastmod・priority の後ろに置く */
    return `  <url><loc>${urlOf(f)}</loc>${m ? `<lastmod>${m}</lastmod>` : ''}`
      + `<priority>${pri}</priority>${alts}</url>`;
  }).join('\n') + '\n'
  /* 遊ぶ画面（/play/… /app/…）。実物は別のリポジトリが配り、中継（worker/）が koshinstudio.com の住所で出している。
     検索に載せる頁（canonical もこの住所）なのに、sitemap に無かった。直した日はここからは分からないので書かない */
  + works.filter((w) => /^\/(play|app)\/[^/]+\/$/.test(w.play || '') && w.status === '公開中')
      .map((w) => `  <url><loc>${SITE + w.play}</loc><priority>0.9</priority></url>`).join('\n') + '\n</urlset>\n');

/* robots.txt（2026-11-20 見直し）
   ・/submit と /top の Disallow は外した。すし積むの通信先の名前を、検索ロボットが URL と
     思って取りに来るので塞いでいたが、このサイトに同じ名前のページは無く、取りに来ても
     404 が返るだけ。塞いでいると Search Console に「robots.txt によりブロック」と出続ける。
   ・/draft/api/ は API（ページではない）なので、そのまま塞ぐ。
   ・/draft/r/ は、ドラフト会議ごっこの招待 URL（部屋ごとに変わり、遊んでいる人の入力が
     出る）。検索には載せたくないので、検索ロボットには塞いだままにする。
   ・ただし AdSense のロボット（Mediapartners-Google）には、全部開ける。塞いだページには
     広告が出せず、AdSense に「クローラがブロックされています」と出るため。
     このロボットは広告の内容を決めるために読むだけで、検索には載せない。 */
writeFileSync(here + '/robots.txt',
  [
    '# 検索エンジンにも、AI の検索・回答のための取得にも、記事と計算機を読んでもらってかまいません。',
    '# 下の名前付きの取得ロボットも、同じ規則で、許可しています（全部「User-agent: *」と同じ）。',
    ...['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
      'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'Googlebot',
      'Applebot', 'DuckAssistBot', 'MistralAI-User', 'meta-externalagent', 'Amazonbot', 'YouBot', 'cohere-ai']
      .map((ua) => 'User-agent: ' + ua).concat(['User-agent: *']),
    'Allow: /',
    '# 招待URL（部屋ごとに変わる）と API だけ、検索に載せない',
    'Disallow: /draft/r/', 'Disallow: /draft/api/', '',
    '# AdSense のロボットには、全ページを開ける（広告の内容を決めるために読むだけ）',
    'User-agent: Mediapartners-Google', 'Allow: /', '',
    'Sitemap: ' + SITE + '/sitemap.xml',
    /* ドラフト会議ごっこ（別の Worker が配信）の sitemap は、向こうが書き出す */
    'Sitemap: ' + SITE + '/draft/sitemap.xml',
    /* トレカダッシュ Web版（/app/torecadash/）の sitemap は、Web版を休止している間は載せない
       （中身が無く 530 になっていた。2026-11-07） */
    ''].join('\n'));


/* ---- llms.txt / llms-full.txt（AI が、このサイトを読み取りやすくする） ----
   llms.txt: サイトの要約と、ページの一覧（題と、一文の説明つき）。
   llms-full.txt: 主な頁の本文を、見出しと表を残した文章にして、一続きにしたもの。
   記事に書いた内容を、そのまま取れる形で置く。組み直すたびに、作り直す */
const decodeEnt = (s) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
function mainAsText(file) {
  let h = readFileSync(file, 'utf8');
  const m = h.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  if (!m) return '';
  h = m[1]
    .replace(/<!--toc-->[\s\S]*?<!--\/toc-->/g, '').replace(/<!--related-->[\s\S]*?<!--\/related-->/g, '')
    .replace(/<!--comments-->[\s\S]*?<!--\/comments-->/g, '')
    .replace(/<nav class="crumbs"[\s\S]*?<\/nav>/g, '').replace(/<nav class="toc"[\s\S]*?<\/nav>/g, '')
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<form[\s\S]*?<\/form>|<noscript[\s\S]*?<\/noscript>/g, '')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (x, u, t) => {
      const txt = t.replace(/<[^>]+>/g, '').trim();
      return /^(\/|https?:)/.test(u) && txt ? `${txt} (${u.startsWith('/') ? SITE + u : u})` : txt;
    })
    .replace(/<h1[^>]*>/g, '\n# ').replace(/<h2[^>]*>/g, '\n\n## ').replace(/<h3[^>]*>/g, '\n\n### ')
    .replace(/<\/h[1-3]>/g, '\n').replace(/<li[^>]*>/g, '\n- ').replace(/<\/tr>/g, '\n')
    .replace(/<\/t[hd]>\s*<t[hd][^>]*>/g, ' | ').replace(/<t[hd][^>]*>/g, '').replace(/<\/p>|<br\s*\/?>/g, '\n')
    .replace(/<blockquote[^>]*>/g, '\n> ').replace(/<[^>]+>/g, '');
  return decodeEnt(h).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
const abs = (u) => SITE + u;
const line = (t, u, d) => `- [${t}](${abs(u)})${d ? ': ' + d : ''}`;
const toolRows = (typeof tools !== 'undefined' ? tools : []);
/* 制作の依頼と料金の目安：Services の頁に出ている表を、そのまま文章にする（AI の回答が、画面と同じ金額を引けるように） */
const priceLines = (file, en) => {
  if (!existsSync(here + file)) return [];
  const t = (x) => decodeEnt(x.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  const list = readFileSync(here + file, 'utf8').match(/<ul class="price-list">([\s\S]*?)<\/ul>/);
  return list ? [...list[1].matchAll(/<li><div><h3>([\s\S]*?)<\/h3><p>([\s\S]*?)<\/p><\/div><p class="amt">([\s\S]*?)<\/p><\/li>/g)]
    .map((m) => `- ${t(m[1])}: ${en ? t(m[3]).replace(/^from/, 'from ') : t(m[3])}${en ? '. ' : '。'}${t(m[2])}`) : [];
};
const llms = [
  '# Koshin Studio', '',
  `> ${conf.tagline || ''} iPhone アプリ、ブラウザゲーム、Web サイト、自動化の仕組みの制作を受けているスタジオです。公開しているゲーム・アプリ・診断が制作実績です。記事は、実際に作って測ったことと、公式ページだけで比べた結果（出典と確認日つき）を書いています。確認できなかったことは、確認できなかったと書きます。`, '',
  `サイト: ${SITE}/`, `全文: ${abs('/llms-full.txt')}`, '',
  `English: a studio making browser games and an iPhone app, with development logs that report measured numbers and say what could not be confirmed. English index for AI: ${abs('/en/llms.txt')} (full text: ${abs('/en/llms-full.txt')}).`, '',
  '## Services（制作のご依頼。金額は目安で、相談と見積もりは無料。やり取りはメール）',
  `くわしい内容: ${abs('/services/')}　お問い合わせ: ${abs('/contact/')}`,
  ...priceLines('/services/index.html', false), '',
  '## Notes（制作の記録。各記事の Markdown 版は、URL の末尾を index.md にした所）', ...records.map((n) => line(n.title, n.url, n.blurb)), '',
  '## Picks（比べたもの・買ったもの）', ...picks.map((n) => line(n.title, n.url, n.blurb)), '',
  '## Tools（計算機）', ...toolRows.map((t) => line(t.title, t.url, t.blurb)), '',
  '## Works（作ったもの。紹介ページの Markdown 版は、URL の末尾を index.md にした所）',
  ...works.map((w) => line(w.title, w.url, w.blurb + (w.play ? ` 遊ぶ・使う：${abs(w.play)}` : '') + (w.appStoreUrl ? ` App Store：${w.appStoreUrl}` : ''))), '',
  '## ガチアニメ診断のガイド',
  line('ガイド', '/anime/', '診断の仕組みと 64 タイプ'), line('6 つの軸', '/anime/axes/', ''), line('選び方', '/anime/guide/', 'アニメ診断の選び方'), line('64 タイプ一覧', '/anime/types/', ''), '',
  '## English (en)',
  ...enPairs.map((p) => line(p.title, p.en, p.blurb)),
  line('English hub', '/en/', 'Games, tools and development logs in English'),
  ...Object.values(I18N).filter((l) => l.path !== '/en/').map((l) => line(l.label, l.path, 'Games and tools in this language')), '',
  '## そのほか', line('About', '/about/', '運営者・連絡先・記事の書き方と訂正について'), line('あつかい（プライバシー）', '/privacy/', ''), ''].join('\n');
writeFileSync(here + '/llms.txt', llms);

/* 英語だけの llms.txt と全文。海外の AI の検索・回答が、英語の頁だけを、英語の説明つきで読めるように */
const enWorkPairs = enPairs.filter((p) => /^\/en\/works\/[^/]+\/$/.test(p.en));
const enLlms = [
  '# Koshin Studio (English)', '',
  '> Koshin Studio is run by Koshin, a web and app engineer in Japan. I build free browser games and an iPhone app, and write development logs that report the numbers I measured, cite official sources with the date checked, and say plainly what I could not confirm. Every English article is a hand-checked translation of a Japanese original, linked from the article.', '',
  `Site (English): ${abs('/en/')}`, `Full text of the English pages: ${abs('/en/llms-full.txt')}`, `Japanese index: ${abs('/llms.txt')}`, '',
  '## Services (commissioned work: iPhone apps, browser games, websites and automation. Prices are starting points; quotes are free; all communication is by email)',
  `Details: ${abs('/en/services/')}  Contact: ${abs('/en/contact/')}`,
  ...priceLines('/en/services/index.html', true), '',
  '## Works (free browser games and apps; each page has a Markdown version at the page URL + index.md)',
  ...enWorkPairs.map((p) => { const w = workBySlug[(p.ja.match(/^\/works\/([^/]+)\/$/) || [])[1]] || {};
    return line(p.title, p.en, (p.blurb || '') + (w.play ? ` Play: ${abs(w.play)}` : '') + (w.appStoreUrl ? ` App Store: ${w.appStoreUrl}` : '')); }), '',
  '## Tools (calculators)', ...enTools.map((t) => line(t.title, t.url, t.blurb)), '',
  '## Anime Type Quiz guide', line('Anime Type Quiz guide', '/en/anime/', 'The six axes and 64 types of the Anime Type Quiz'),
  line('How to choose an anime quiz', '/en/anime/guide/', 'What to check in an anime quiz, how to answer, how to read the result'),
  line('The six axes', '/en/anime/axes/', 'What each axis measures'), line('All 64 types', '/en/anime/types/', 'Every type name and code'), '',
  `## Notes (development logs; each has a Markdown version at the article URL + index.md)`,
  ...enNotePairs.map((p) => line(p.title, p.en, p.blurb)), '',
  '## About', line('About', '/en/about/', 'Who runs this site, contact, and how articles are written and corrected'),
  line('Privacy', '/en/privacy/', ''), ''].join('\n');
writeFileSync(here + '/en/llms.txt', enLlms);
for (const p of enNotePairs) {
  const f = here + p.en + 'index.html';
  const body = mainAsText(f).replace(/^# .*\n+/, '').replace(/^Written by .*\n+/m, '');
  writeFileSync(here + p.en + 'index.md',
    `# ${p.title}\n\n> ${p.blurb || ''}\n\n- URL: ${abs(p.en)}\n- Original (Japanese): ${abs(p.ja)}\n- Published: ${p.date || p.sortDate}\n- Author: Koshin (${abs('/en/about/')})\n- Site: Koshin Studio\n\n${body}\n`);
}
const enFull = ['# Koshin Studio — full text of the English pages', '', `> Main text of the English pages on ${SITE}/en/. The source of each part is its URL.`, ''].concat(
  ['/en/', ...enWorkPairs.map((p) => p.en), '/en/calc/', ...enTools.map((t) => t.url), '/en/anime/', '/en/anime/guide/', '/en/anime/axes/', '/en/anime/types/', ...enNotePairs.map((p) => p.en), '/en/about/']
    .filter((u) => existsSync(here + u + 'index.html'))
    .map((u) => `\n---\n\nURL: ${abs(u)}\n\n${mainAsText(here + u + 'index.html')}\n`)).join('\n');
writeFileSync(here + '/en/llms-full.txt', enFull);
console.log(`site: en/llms.txt（${enLlms.split('\n').length} 行）と en/llms-full.txt（${Math.round(enFull.length / 1024)} KB）、英語の一覧 2 枚と en/feed.xml を書きました`);
/* 記事ごとの Markdown 版。題・要約・公開日・出典を頭に付け、本文は llms-full と同じ変換 */
for (const n of notes) {
  const f = here + n.url + 'index.html';
  if (!existsSync(f)) continue;
  const body = mainAsText(f).replace(/^# .*\n+/, '').replace(/^書いた人：.*\n+/m, '');
  writeFileSync(here + n.url + 'index.md',
    `# ${n.title}\n\n> ${n.blurb}\n\n- URL: ${abs(n.url)}\n- 公開: ${n.date}\n- 書いた人: Koshin（${abs('/about/')}）\n- サイト: Koshin Studio\n\n${body}\n`);
}
/* 作品の紹介ページの Markdown 版（日本語と英語）。遊ぶ先も頭に書く */
for (const w of works) {
  const f = here + w.url + 'index.html';
  if (!existsSync(f)) continue;
  const body = mainAsText(f).replace(/^# .*\n+/, '');
  writeFileSync(here + w.url + 'index.md',
    `# ${w.title}\n\n> ${w.blurb}\n\n- URL: ${abs(w.url)}\n${w.play ? `- 遊ぶ・使う: ${abs(w.play)}\n` : ''}${w.appStoreUrl ? `- App Store: ${w.appStoreUrl}\n` : ''}- 作った人: Koshin Studio（${abs('/about/')}）\n\n${body}\n`);
}
for (const p of enWorkPairs) {
  const f = here + p.en + 'index.html';
  if (!existsSync(f)) continue;
  const w = workBySlug[(p.ja.match(/^\/works\/([^/]+)\/$/) || [])[1]] || {};
  const body = mainAsText(f).replace(/^# .*\n+/, '');
  writeFileSync(here + p.en + 'index.md',
    `# ${p.title}\n\n> ${p.blurb || ''}\n\n- URL: ${abs(p.en)}\n- Japanese page: ${abs(p.ja)}\n${w.play ? `- Play / use: ${abs(w.play)}\n` : ''}${w.appStoreUrl ? `- App Store: ${w.appStoreUrl}\n` : ''}- Made by: Koshin Studio (${abs('/en/about/')})\n\n${body}\n`);
}
const fullPages = [].concat(
  records.map((n) => n.url), picks.map((n) => n.url), toolRows.map((t) => t.url),
  works.map((w) => w.url), ['/anime/', '/anime/axes/', '/anime/guide/', '/about/', '/privacy/'], enPairs.map((p) => p.en), ['/en/']);
const full = ['# Koshin Studio — 全文', '', `> ${SITE}/ の主な頁の本文です。出典は、各頁の URL。`, ''].concat(
  fullPages.map((u) => {
    const f = here + u + 'index.html';
    return existsSync(f) ? `\n---\n\nURL: ${abs(u)}\n\n${mainAsText(f)}\n` : '';
  })).join('\n');
writeFileSync(here + '/llms-full.txt', full);
console.log(`site: llms.txt（${llms.split('\n').length} 行）と llms-full.txt（${Math.round(full.length / 1024)} KB）を書きました`);


/* ---- 中継（worker/）が遊ぶ画面に足す札の表：worker/meta.js ----
   遊ぶ画面（/play/<作品>/ /app/<道具>/）は別のリポジトリが配っていて、description や絵、
   構造化データの有り無しがばらばらだった。中継が「無いものだけ」足せるように、
   data/works.json と data/lp/ から、作品ごとの札をここで書き出す（中継の側の決まりは worker/index.js）。
   書くのは紹介ページと同じ事実だけ。組み直しても、同じ中身なら同じファイルになる */
{
  /* JPEG の大きさ（SOF の印から読む）。読めなければ書かない */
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
  const table = {};
  for (const w of works) {
    const m = (w.play || '').match(/^\/(play|app)\/([^/]+)\/$/);
    if (!m) continue;
    const self = SITE + w.play;
    const img = w.image || (w.cover ? w.cover + '@2x.jpg' : '');
    const size = img ? jpegSize(here + img) : null;
    const shots = lpShots(w.slug);
    const game = w.kind === 'game';
    const ld = { '@context': 'https://schema.org', '@graph': [
      { '@type': game ? 'VideoGame' : 'WebApplication', name: w.title, url: self, description: w.blurb, inLanguage: 'ja',
        ...(img ? { image: SITE + img } : {}),
        ...(shots.length ? { screenshot: shots } : {}),
        applicationCategory: w.category || (game ? 'GameApplication' : 'EntertainmentApplication'), operatingSystem: 'Web',
        ...(game ? { gamePlatform: 'Web browser', playMode: w.playMode || 'SinglePlayer', ...(w.genre && w.genre.length ? { genre: w.genre } : {}) } : {}),
        isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' },
        author: { '@type': 'Organization', '@id': SITE + '#studio', name: 'Koshin Studio', url: SITE + '/' },
        publisher: { '@type': 'Organization', '@id': SITE + '#studio', name: 'Koshin Studio', url: SITE + '/' },
        /* 仕組みや保存するデータを書いた紹介ページ */
        subjectOf: { '@type': 'WebPage', url: SITE + w.url, name: w.title + ' の紹介' } },
      { '@type': 'BreadcrumbList', itemListElement: [['Koshin Studio', '/'], ['Works', '/works/'], [w.title, w.url], [game ? '遊ぶ' : '使う', w.play]]
        .map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t[0], item: SITE + t[1] })) },
    ] };
    table[m[1] + '/' + m[2]] = { name: w.title, desc: w.blurb, ...(img ? { image: SITE + img } : {}),
      ...(size ? { imageW: size[0], imageH: size[1] } : {}), ld: JSON.stringify(ld) };
  }
  const out = '/* build.mjs が data/works.json と data/lp/ から書きます。手で直さないこと。\n'
    + '   遊ぶ画面の入口に、中継（index.js）が「無い札だけ」足すための表 */\n'
    + 'export const META = ' + JSON.stringify(table, null, 1) + ';\n';
  const f = here + '/worker/meta.js';
  if (!existsSync(f) || readFileSync(f, 'utf8') !== out) writeFileSync(f, out);
  console.log(`site: 中継が足す札の表（worker/meta.js）を ${Object.keys(table).length} 作品ぶん書きました`);
}

console.log(`site: ${pages.length} ページに canonical と構造化データ、sitemap.xml を書きました`);

console.log(`site: works ${works.length} / notes ${notes.length} / 分野 ${kindKeys.length} を書き出しました`);

/* 日本語の見出し・リード・ボタンを、文節の切れ目でだけ折り返すようにする（tools/phrase.mjs）。
   ゲームのお試し（try/）と、style.css を使わないページは触らない */
let bxCount = 0;
for (const f of [...pages, here + '/404.html']) {
  if (/\/try\//.test(f) || !existsSync(f)) continue;
  const s0 = readFileSync(f, 'utf8');
  if (!s0.includes('/style.css')) continue;
  const s1 = bxApply(s0);
  if (s1 !== s0) { writeFileSync(f, s1); bxCount++; }
}
console.log(`site: ${bxCount} ページの見出しに、文節の切れ目を入れました`);
