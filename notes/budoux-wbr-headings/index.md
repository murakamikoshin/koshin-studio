# 日本語の見出しを文節で折り返す：BudouX のモデルでビルド時に wbr を入れたら、span で区切った見出しだけ折り返せなくなった

> BudouX の日本語モデル（1,619 項目の JSON）で文節の切れ目を判定し、ビルドのときに wbr を入れて keep-all で折り返す。94 ページ・3,922 個。文字の固まりごとに判定していたため span の境目に切れ目が入らず、トップの見出しが 343px の幅で 551px まで伸びた原因と、印を開始タグの手前に出す直し方、作品名を割らない後始末のコード。

- URL: https://koshinstudio.com/notes/budoux-wbr-headings/
- 公開: 2026-12-21
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  書いた人：Koshin (https://koshinstudio.com/about/#operator)（Web エンジニア・アプリエンジニア）　公開：2026-12-21
Koshin Studio 開発の記録 ／ 2026年12月

  ブラウザは日本語をどの文字の間でも改行するので、見出しが「作りたいものをお」で切れて次の行が「聞かせください」になる、ということが画面の幅しだいで起きます。このサイトでは 2026 年 12 月に、見出し・リード文・ボタンの文字を文節の切れ目でだけ折り返すようにしました。

  やり方は、Google の BudouX の日本語モデル（JSON）で切れ目を判定し、ビルドのときに HTML へ <wbr> を入れて、CSS は word-break: keep-all にするというものです。ところが入れた直後に、トップの見出しだけがスマホで 1 行のまま横にはみ出しました。句ごとに <span> で区切っていた見出しで、その境目に切れ目が 1 つも入っていなかったのが原因です。仕組みと、この不具合の原因と直し方を書きます。

  この記事は、このサイトのリポジトリの 2026 年 12 月 19 日のコミット 9e75ca8（文節での折り返しを入れた）と 952b532（はみ出しを直した）のコードから書いています。件数は 2026 年 12 月 21 日に node build.mjs を回した結果を数えたもので、表示の確認は Chromium 158（ヘッドレス）で行いました。iPhone の Safari での動き方は、直したときのコミットとコードの説明に書いてあるものをそのまま載せていて、この記事を書くときに実機では確かめていません。

## 仕組み：切れ目に wbr を入れ、CSS は keep-all にする

  word-break: keep-all を付けると、日本語の文字と文字の間では改行しなくなります。そのままだと見出しが改行できずにはみ出すので、改行してよい所にだけ <wbr>（ここで改行してもよい、という印）を入れます。ビルド後の見出しはこうなっています。

  <h2>ほかの<wbr class="bx">アプリで<wbr class="bx">使う<wbr class="bx">ときに<wbr class="bx">確認したい<wbr class="bx">5つ</h2>
  /* style.css（抜粋） */
:lang(ja) :is(h1,h2,h3,h4,summary,figcaption,.lead,.btn,.lp-proof,.more-link,.case-kind,.sec-head p,.cta-band p){
  word-break:keep-all;overflow-wrap:anywhere;line-break:strict}
:is(h1,h2,h3,.cta-band h2){text-wrap:balance}
  overflow-wrap: anywhere は、1 つの文節だけで幅を超える長い語（英語の長い単語や URL）を受け止めるためのものです。class="bx" を付けているのは、自分で入れた印とビルドが入れた印を見分けるためで、理由は後で書きます。

  このサイトは静的な HTML を配っているだけなので、切れ目の判定もビルドのときに済ませています。見る人のブラウザでは JavaScript を一切動かさず、<wbr> が入った HTML がそのまま届きます。

## 切れ目の判定：BudouX のモデルを読んで点数を足す

  BudouX（Google、Apache-2.0）は、文字の並びから「ここで切るか」を点数で決める仕組みです。日本語のモデルは 1 つの JSON で、このリポジトリでは data/budoux-ja.json として置いています。大きさは 19,738 バイト、中身は 13 の表（前後 1 文字・2 文字・3 文字の並びごとの点数）で、項目は合わせて 1,619 個でした。

  判定はこれだけです。文字 i の手前で切るかを、前後 3 文字ずつの並びの点数を足して決めます。足した結果が 0 より大きければ切れ目です。

  const model = JSON.parse(readFileSync(root + '/data/budoux-ja.json', 'utf8'));
const total = Object.values(model).flatMap((g) => Object.values(g)).reduce((a, b) => a + b, 0);
const g = (k, key) => (model[k] && model[k][key]) || 0;

let s = -total;
if (i > 2) s += 2 * (g('UW1', c[i - 3]) + g('TW1', c[i - 3] + c[i - 2] + c[i - 1]));
if (i > 1) s += 2 * (g('UW2', c[i - 2]) + g('BW1', c[i - 2] + c[i - 1]) + g('TW2', c[i - 2] + c[i - 1] + c[i]));
s += 2 * (g('UW3', c[i - 1]) + g('UW4', c[i]) + g('BW2', c[i - 1] + c[i]));
if (i + 1 < c.length) s += 2 * (g('UW5', c[i + 1]) + g('BW3', c[i] + c[i + 1]) + g('TW3', c[i - 1] + c[i] + c[i + 1]));
if (i + 2 < c.length) s += 2 * (g('UW6', c[i + 2]) + g('TW4', c[i] + c[i + 1] + c[i + 2]));
  BudouX には npm のライブラリもありますが、ここでは同じ計算を 30 行足らずの関数で書いて、モデルの JSON だけを読んでいます。そのうえで、点数が 0 を超えても切らない所を 3 つ足しています。

- 英数字どうしの間（Web や API の途中）

- 「、」「。」「）」「！」「ー」「…」などの前と、「（」「「」などの後

- 空白の前後（空白はもともと改行できる所なので、重ねて入れない）

  実際の見出しで分けると、たとえば「作りたい｜ものを｜お聞かせ｜ください」「弾幕メーカーの｜新しい｜ボス」のようになります。

## ビルドでの入れ方：全部はがしてから入れ直す

  ビルドは同じ HTML を何度も書き換えるので、印を足すだけだと回すたびに増えてしまいます。そこで、ビルドの最初に <wbr class="bx"> を全部はがし、最後に入れ直しています。class="bx" が付いていない、自分で手書きした <wbr> ははがしません。

  // build.mjs の最初
for (const f of walk(here)) { const s0 = readFileSync(f, 'utf8'); const s1 = bxStrip(s0); if (s1 !== s0) writeFileSync(f, s1); }

// build.mjs の最後
for (const f of [...pages, here + '/404.html']) {
  if (/\/try\//.test(f) || !existsSync(f)) continue;     // ゲームのお試しは触らない
  const s0 = readFileSync(f, 'utf8');
  if (!s0.includes('/style.css')) continue;             // keep-all を当てていないページは触らない
  const s1 = bxApply(s0);
  if (s1 !== s0) { writeFileSync(f, s1); bxCount++; }
}
  入れる場所は h1〜h4・summary・figcaption と、リード文やボタンなど決まった class の要素の中だけです。script・style・pre・code・svg の中は、いったん別に取っておいて触りません。何度回しても同じ HTML になるので、ビルドしたあとの差分にも余計な変化が出ません。

  この記事を足す前の 12 月 21 日のビルドでは、94 ページに切れ目が入りました（404 ページを入れると 95 ファイル）。入った <wbr class="bx"> は合わせて 3,922 個、日本語を含む見出し（h1〜h4）は、重なりを除いて 979 種類でした。

## はみ出した見出し：span の境目に切れ目が入っていなかった

  トップの見出しは、句ごとに <span> で区切り、span の中では改行しない（white-space: nowrap）ようにしていました。

  <h1><span>アプリも</span><span>ゲームも</span><span>Web サイトも、</span><br class="pc"><span>企画から</span><span>公開まで</span><span>作ります。</span></h1>
  最初の版の処理は、タグで区切った文字の固まりごとに文節を判定していました。「アプリも」「ゲームも」はそれぞれ 1 つの文節なので、固まりの中に切れ目はありません。固まりと固まりの境目（span と span の間）は判定の対象にならないので、この見出しには <wbr> が 1 つも入りませんでした。そこへ keep-all が当たると、文字の間でも改行できなくなります。

  同じ見出しで、改行できる所があるかどうかを比べました。条件は、幅 375px の画面で見出しの幅 343px、文字は 36px（このサイトのスマホでのトップの見出しの大きさ）、太さ 600、span は nowrap です。

    書き方 | 行数 | いちばん右の span の右端 | 結果

      A. keep-all、span だけ（最初の版の出力） | 2 | 551px | はみ出す（改行できたのは「、」の後の 1 か所だけで、1 行目は 551px、2 行目も 464px まで伸びる）

      B. keep-all、span の間に wbr | 4 | 288px | 収まる

      C. word-break を normal に戻し、span の間に wbr | 4 | 288px | 収まる

      D. keep-all、span の中の最後に wbr | 4 | 288px | 収まる（Chromium では。Safari は下を参照）

  表は Chromium 158 で測ったものです。A がはみ出すのは Chromium でも同じでした。

  直すときのコミットには、iPhone の Safari について 2 つ書いてあります。keep-all のときはインライン要素どうしの境目では折り返さないこと、nowrap の中にある <wbr> は効かないことです。表の D は Chromium では収まりますが、Safari ではこの 2 つ目に当たります。なので、印は span の中ではなく開始タグの手前（span の外）に置くことにしました。

  直した処理は、見出しの中身からタグを除いた文字だけで文節を判定し、切れ目の位置を文字数で覚えておきます。そのあとタグ混じりの HTML を頭から読んで、切れ目が文字の固まりの先頭に来たら、直前に並んでいる開始タグの手前まで戻って印を入れます。

  function inner(html) {
  const tok = html.split(/(<[^>]+>|&[a-zA-Z#0-9]+;|\u0000\d+\u0000)/).filter((t) => t !== '');
  const isText = (t) => t[0] !== '<' && t[0] !== '\u0000';
  const plain = tok.filter(isText).map((t) => (t[0] === '&' ? '\u00a0' : t)).join('');
  if (!JA.test(plain)) return html;
  /* 切れ目の位置（plain の何文字目の前か。UTF-16 の位置） */
  const cuts = new Set(); let pos = 0;
  for (const ph of phrases(plain)) { if (pos) cuts.add(pos); pos += ph.length; }
  const out = []; pos = 0;
  for (const t of tok) {
    if (!isText(t)) { out.push(t); continue; }
    if (t[0] === '&') { if (cuts.has(pos)) out.push(MARK); out.push(t); pos += 1; continue; }
    let buf = '';
    for (let i = 0; i < t.length; i++) {
      if (cuts.has(pos + i)) {
        if (i === 0) {
          /* チャンクの先頭：直前に並ぶ開始タグの手前へ */
          let k = out.length;
          while (k > 0 && /^<[a-zA-Z]/.test(out[k - 1]) && !/^<(br|wbr|img|svg)\b/i.test(out[k - 1])) k--;
          if (k === 0 || out[k - 1] !== MARK) out.splice(k, 0, MARK);
        } else buf += MARK;
      }
      buf += t[i];
    }
    out.push(buf); pos += t.length;
  }
  return out.join('');
}
  &nbsp; のような文字参照は 1 文字として数えています。<br> や <img> は閉じタグのない要素なので、戻るときにまたぎません。同じ見出しの断片を、直す前と後の処理に通すとこうなります。

  直す前：<h1><span>企画から</span><span>公開まで</span><span>作ります。</span></h1>
直した後：<h1><span>企画から</span><wbr class="bx"><span>公開まで</span><wbr class="bx"><span>作ります。</span></h1>
  トップの見出しにはこれに加えて 2 つの手を打っています。1 つは、見出しを作るスクリプトの側でも span の間に <wbr> を直接書き、トップの見出しだけ word-break を normal に戻したことです（span の中は nowrap なので、句の途中では切れません）。もう 1 つは、何かがはみ出してもページ全体が横に広がらないよう、html と body に overflow-x: clip を付けたことです。コミットには、はみ出しがあるとスマホでページ全体を縮小できてしまうのを防ぐため、と書いています。

  /* 表紙の見出しは、句ごとの span（nowrap）と <wbr> で折り返しを決めている。keep-all を外して、どのブラウザでも span の間で折り返す */
:lang(ja) .home-hero h1{word-break:normal;overflow-wrap:normal}
/* 何かがはみ出しても、ページ全体が横に広がらない（スマホで縮小できてしまうのを防ぐ） */
html,body{overflow-x:clip}

## 作品名を割らない・1 文字だけの行を作らない

  同じコミットで、モデルの判定に 2 つの後始末を足しました。モデルは知らない言葉を割ることがあり、「なぞってラン」は「な｜ぞって｜ラン」になっていました。作品名が 2 行に割れるのは困るので、作品の一覧（data/works.json）の名前と「Koshin Studio」「App Store」などを、途中で切らない言葉として持っています。

  const KEEP = [...new Set([...works.map((w) => w.title), 'Koshin Studio', 'App Store', 'すうせるあ']
  .filter((t) => t && t.length > 1))];

/* 1 文字だけの切れ端と、作品名の途中の切れ目はつなぎ直す */
const cut = new Set(); let pos = 0;
for (const ph of out) { if (pos) cut.add(pos); pos += ph.length; }
for (const k of KEEP) { let at = text.indexOf(k); while (at >= 0) { for (let j = at + 1; j < at + k.length; j++) cut.delete(j); at = text.indexOf(k, at + 1); } }
const pts = [...cut].sort((x, y) => x - y); const res = []; let last = 0;
for (const c2 of pts) { if (c2 - last < 2) continue; res.push(text.slice(last, c2)); last = c2; }
res.push(text.slice(last));
  もう 1 つは、1 文字だけの文節を次の文節とつなぐことです（「間｜違い」→「間違い」）。サイトの見出し 979 種類を直す前と後の処理に通して比べると、分け方が変わったのは 13 種類でした。

- 「な｜ぞって｜ラン」→「なぞってラン」、「10秒ピッタリで｜止めろ！」→「10秒ピッタリで止めろ！」、「還る｜世界」→「還る世界」など、作品名をつないだもの

- 「もう｜1つの｜間｜違い：…」→「もう｜1つの｜間違い：…」、「…（gemini-3.1-flash-lite）｜へ｜移行した」→「…｜へ移行した」など、1 文字の切れ端をつないだもの

  1 文字だけの文節を含む見出しは 22 種類から 13 種類に減りました。残った 13 種類は、どれも最後の文節が 1 文字のもの（「…あえて｜入れなかった｜案」など）です。つなぐのは次の文節とだけなので、最後に来た 1 文字は残ります。行の最後に 1 文字だけ落ちることはありえるので、ここはまだ直していません。

  モデルの読み違いはほかにもあります。この記事の題を最初は「…スマホではみ出した」にしていたところ、スマホで見ると「スマホでは｜み出した」と割れていました。「はみ出した」だけなら 1 つの文節と判定されますが、前に「で」が付くと「では」の後で切れました。phrases() に通すと「横には｜み出した」「画面からは｜み出した」も同じように割れました。この形はまだ直しておらず、題のほうを言い換えています。

## 同じことをするときに確かめたい 4 つ

- タグをまたいで判定する。文字の固まりごとに判定すると、span や strong の境目は切れ目にならない。keep-all と組み合わせると、その見出しは改行できる所が無くなる

- 印は開始タグの手前に置く。コミットの記録では、iPhone の Safari は keep-all のときインライン要素の境目で折り返さず、nowrap の中の wbr も効かない

- ビルドで入れるなら、はがしてから入れ直す。自分の印には class を付けて、手書きの wbr と分けておく

- 固有名詞は割らないように持っておく。モデルは知らない言葉を割る。作品名や製品名の一覧があるなら、それを使う

  このサイトで起きたほかの事故は、手元では動くのに、配ると壊れる (https://koshinstudio.com/notes/deploy-gotchas/)に書いています。
