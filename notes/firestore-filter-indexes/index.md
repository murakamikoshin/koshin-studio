# 絞り込みを足したら「読み込めませんでした」：Firestore の複合インデックスは、並べる向きが違うと使えない（12 通りを数えたら 3 通り足りなかった）

> 弾幕メーカーの一覧で、難しさの絞り込みと「作者＋クリア条件」だけが読めなかった。昇順のインデックスはあったのに降順で並べていたことと、条件を足して形が増えたこと。クエリの形 12 通りを firestore.indexes.json と突き合わせる検査（直す前は 3 通り不足、直した後は 0）と、効かない絞り込みを画面から消した直し方。

- URL: https://koshinstudio.com/notes/firestore-filter-indexes/
- 公開: 2026-11-30
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  書いた人：Koshin (https://koshinstudio.com/about/#operator)（Web エンジニア・アプリエンジニア）　公開：2026-11-30
弾幕メーカー 開発の記録 ／ 2026年11月

  iOS アプリ「弾幕メーカー」 (https://koshinstudio.com/works/danmaku-maker/)には、みんなが投稿したステージを並べる「世界のステージ」という一覧があります。並び順（人気・新着・むずかしい・急上昇）のほかに、クリア条件・難しさ・作者で絞り込めます。データは Cloud Firestore に入っていて、アプリから直接クエリを投げて 20 件ずつ読みます。

  この一覧で、ある組み合わせを選んだときだけ「読み込めませんでした。電波の良い場所でもう一度お試しください。」と出る不具合が 2 つありました。

- 難しさ（かんたん・ふつう・むずかしい・鬼）で絞り込んだとき

- 作者で絞り込んだ一覧で、さらにクリア条件を選んだとき

  どちらも電波ではなく、そのクエリに合う Firestore の複合インデックスが無かったのが原因です。しかも 1 つは、「既存のインデックスで足りる」と判断して足さなかったものでした。この記事は、なぜ足りなかったのか、クエリの形を全部書き出してインデックスと突き合わせる小さな検査、そして「効かない絞り込みを画面に出さない」直し方の記録です。

  この記事は、弾幕メーカーのリポジトリのコミット（絞り込みを足した ac9daca・03e3a19、インデックスを足した 06bfaee・3f2a165、画面を直した b2c854e。いずれも 2026 年 11 月）と、そのコードから書いています。検査の結果は、記事を書くときにそれぞれのコミットの firestore.indexes.json に対して実際に走らせたものです。

## 起きたこと：2 つの組み合わせだけが読めなかった

     | 難しさの絞り込み | 作者＋クリア条件

      機能を足したコミット | 03e3a19（11 月 10 日） | ac9daca（11 月 9 日）

      そのとき足したインデックス | なし（コミットの説明に「既存の索引で足りる」） | 1 つ（status＋authorUid＋likes↓）。クリア条件つきの分は無し

      インデックスを足したコミット | 06bfaee（11 月 24 日） | 3f2a165（11 月 24 日）

      足したインデックス | status＋hardRate↓
status＋mode＋hardRate↓ | status＋authorUid＋mode＋likes↓

  コード上は、どちらも機能を足した日から 11 月 24 日まで、合うインデックスがありませんでした（本番に出ていた期間は、この記事では確かめていません）。

## 「既存のインデックスで足りる」が外れた理由：向きが逆だった

  難しさの絞り込みは、サーバーが持っている hardRate（クリア数 ÷ 挑戦数。挑戦 10 回以上のステージだけに値が入る）を範囲で絞ります。アプリのクエリはこうです。

  var q: Query = Firestore.firestore().collection("stages")
    .whereField("status", isEqualTo: "published")
if let mode { q = q.whereField("mode", isEqualTo: mode.rawValue) }
if let difficulty {
    // 難しさで絞るときは、クリア率の高い（やさしい）順に並べる
    q = q.whereField("hardRate", isGreaterThanOrEqualTo: difficulty.range.from)
         .whereField("hardRate", isLessThan: difficulty.range.to)
         .order(by: "hardRate", descending: true)
}
  範囲はこう決めています（[from, to)。かんたんの上限が 1 ではなく 1.0001 なのは、クリア率 100% を含めるためです）。

    難しさ | hardRate の範囲

      かんたん | 0.5 以上 1.0001 未満

      ふつう | 0.2 以上 0.5 未満

      むずかしい | 0.05 以上 0.2 未満

      鬼 | 0 以上 0.05 未満

  一方、それまでにあったインデックスは、並び順「むずかしい」（クリア率の低い順）のためのものでした。

  // 並び順「むずかしい」のクエリ
q.order(by: "hardRate", descending: false)

// それに合わせて作ってあったインデックス
{ "fieldPath": "status",   "order": "ASCENDING" },
{ "fieldPath": "hardRate", "order": "ASCENDING" }
  同じ status と hardRate の組なので「足りる」と見えますが、難しさの絞り込みは hardRate を降順で並べています。Firestore の複合インデックスは、項目ごとに昇順か降順かを決めて作るもので、昇順で作ったインデックスは、降順で並べるクエリには使われません。単一項目のインデックス（Firestore が自動で作る分）は昇順・降順の両方がありますが、等号の絞り込み（status）と組み合わせた時点で複合インデックスが要るので、向きまで合わせて用意する必要があります。

  直したコミット（06bfaee）は、firestore.indexes.json にこの 2 つを足しただけです。

  { "collectionGroup": "stages", "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "status",   "order": "ASCENDING" },
    { "fieldPath": "hardRate", "order": "DESCENDING" }
  ] },
{ "collectionGroup": "stages", "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "status",   "order": "ASCENDING" },
    { "fieldPath": "mode",     "order": "ASCENDING" },
    { "fieldPath": "hardRate", "order": "DESCENDING" }
  ] }
  クエリの並びを昇順に変えれば、新しいインデックスを足さずに済みました。ただ、難しさで絞った一覧は「その難しさの中で、やさしい方から」並べたかったので、並びはそのままにしてインデックスを足しています。

## もう 1 つの不足：絞り込みを重ねると、別のインデックスになる

  作者での絞り込みは、その作者の公開ステージを、いいねの多い順に並べます。足したとき（ac9daca）、クリア条件でも絞れるように引数を用意していました。

  func fetchByAuthor(uid: String, mode: Mode? = nil, after cursor: DocumentSnapshot?) async throws -> StagePage {
    var q: Query = Firestore.firestore().collection("stages")
        .whereField("status", isEqualTo: "published")
        .whereField("authorUid", isEqualTo: uid)
    if let mode { q = q.whereField("mode", isEqualTo: mode.rawValue) }
    q = q.order(by: "likes", descending: true)
    …
}
  ところが、そのとき足したインデックスは status＋authorUid＋likes↓ の 1 つだけでした。if let mode の 1 行で、等号の絞り込みが 1 つ増えます。等号で絞る項目が増えれば、それを含む別の複合インデックスが要ります。足りなかったのは status＋authorUid＋mode＋likes↓ で、3f2a165 で足しました。

  コードを読むと、if で条件を足すたびに、クエリの「形」が倍に増えるのが分かります。1 つの関数に見えても、Firestore から見ると別々のクエリです。

## クエリの形を全部書き出して、インデックスと突き合わせる

  「足りるはず」と頭で判断して 2 回外したので、アプリが投げうるクエリの形を全部書き出して、firestore.indexes.json と機械で突き合わせることにしました。世界のステージの一覧で投げる形は、次の 12 通りです。

- 並び順 4 種（人気・新着・むずかしい・急上昇）× クリア条件あり／なし ＝ 8 通り

- 難しさで絞る（4 段階とも形は同じ）× クリア条件あり／なし ＝ 2 通り

- 作者で絞る × クリア条件あり／なし ＝ 2 通り

  ステージ名の検索は Cloud Functions 経由でアプリから直接クエリを投げないので、ここには入れていません。検査のスクリプトは Node.js で 40 行ほどです。

  // check-indexes.mjs：node check-indexes.mjs firebase/firestore.indexes.json
import { readFileSync } from 'node:fs';
const { indexes } = JSON.parse(readFileSync(process.argv[2], 'utf8'));

// 形 ＝ 等号で絞る項目（順不同）＋ 並べる項目と向き
const shapes = [];
const sorts = { popular: ['likes', 'DESCENDING'], new: ['createdAt', 'DESCENDING'],
                hard: ['hardRate', 'ASCENDING'], trending: ['trending', 'DESCENDING'] };
for (const mode of [false, true]) {
  const eq = mode ? ['status', 'mode'] : ['status'];
  for (const [name, order] of Object.entries(sorts))
    shapes.push({ name: `並び順:${name}${mode ? '+クリア条件' : ''}`, eq, order });
  shapes.push({ name: `難しさ${mode ? '+クリア条件' : ''}`, eq, order: ['hardRate', 'DESCENDING'] });
  shapes.push({ name: `作者${mode ? '+クリア条件' : ''}`, eq: [...eq, 'authorUid'], order: ['likes', 'DESCENDING'] });
}

// 等号の項目がそろっていて、最後の項目が「並べる項目と向き」に一致するか
const fits = (ix, s) => {
  if (ix.collectionGroup !== 'stages' || ix.queryScope !== 'COLLECTION') return false;
  const f = ix.fields;
  if (f.length !== s.eq.length + 1) return false;
  const head = f.slice(0, -1).map((x) => x.fieldPath).sort().join();
  const last = f[f.length - 1];
  return head === [...s.eq].sort().join()
      && last.fieldPath === s.order[0] && last.order === s.order[1];
};

let miss = 0;
for (const s of shapes) {
  const ok = indexes.some((ix) => fits(ix, s));
  if (!ok) miss++;
  console.log(ok ? '○' : '✕', s.name);
}
console.log(`${shapes.length} 通り中、インデックスが無いもの ${miss}`);
process.exit(miss ? 1 : 0);
  これを、弾幕メーカーの各コミットの firestore.indexes.json に対して走らせた結果です。

    コミット | 無かった形 | 数

      03e3a19（難しさを足した直後） | 難しさ／難しさ＋クリア条件／作者＋クリア条件 | 3

      06bfaee（難しさの分を足した） | 作者＋クリア条件 | 1

      3f2a165（作者＋クリア条件の分を足した） | なし | 0

  実際に読み込めなかった 2 つの組み合わせと、検査が ✕ を付けた形は一致しました。機能を足した時点でこれを走らせていれば、3 つとも足す前に見つかったことになります。終了コードを 1 にしてあるので、CI やデプロイ前の検査に入れれば、足りないまま出すのを止められます。

  使うときの注意です。

- 形の一覧は手で書いています。クエリを作るコードを変えたら、ここも直す必要があります。コードから自動で拾う仕組みではありません

- 判定は「完全に一致するインデックスがあるか」だけです。Firestore は、等号だけの絞り込みなら複数のインデックスを組み合わせて使えることがあるので、この検査が ✕ でも実際には通る場合があります。

- 範囲の絞り込みと並べる項目が同じ（hardRate）前提です。範囲で絞る項目と別の項目で並べるクエリは、この形では表せません

  もう 1 つ、見つけにくかった理由があります。アプリは読み込みの失敗を catch で受けて failed = true にするだけで、エラーの中身を残していませんでした。Firestore は、インデックスが無いときのエラーに、作るためのリンクを付けて返します。開発用のビルドだけでもエラーを書き出していれば、「電波」ではないことはすぐ分かったはずです。

## インデックスを足すだけでなく、効かない絞り込みを画面から消した

  インデックスを足して読めるようになったあと、もう 1 つ問題が残りました。選べるのに、効いていないチップがあったことです。クエリを見ると、組み合わせによっては並び順が使われていません。

    今かけている条件 | 実際の並び | 効かないもの

      作者で絞り込み中 | いいねの多い順だけ | 並び順・難しさ

      難しさで絞り込み中 | クリア率の高い順だけ | 並び順

      ステージ名で検索中 | 検索の結果（Cloud Functions がクリア条件だけ受け取る） | 並び順・難しさ

  難しさで絞り込みながら「新着」を押しても、並びは変わりません。押した人から見ると、壊れているように見えます。そこで、画面を直したコミット（b2c854e）で次のようにしました。

- 作者で絞り込んでいる間は、難しさと並び順のチップを出さない

- 難しさで絞り込んでいる間は、並び順のチップを出さない。代わりに難しさの説明に「クリア率の高い順に並びます」と書く（10 言語）

- 検索中は、難しさのチップを並び順と同じく薄くして押せなくする

- 絞り込みの欄を畳んだときに出す「今かけている条件」の 1 行にも、効いていない難しさは出さない

  // 並び順は、作者で絞り込んでいるとき（いいね順だけ）と、
// 難しさで絞り込んでいるとき（クリア率の高い順だけ）は効かないので出さない
if world.author == nil && world.difficulty == nil {
    VStack(alignment: .leading, spacing: 8) {
        sectionLabel("world.sort.title", "arrow.up.arrow.down")
        ChipGrid(items: StageSort.allCases.map { ($0, L($0.titleKey)) },
                 selection: $world.sort, idPrefix: "home.sort", minimum: 96)
    }
    .opacity(world.searching ? 0.4 : 1).disabled(world.searching)
}
  組み合わせを全部インデックスで支える道もありますが、そうすると「難しさ × 並び順 4 種 × クリア条件」のように形が掛け算で増え、インデックスもその数だけ要ります。弾幕メーカーでは、組み合わせを増やすのではなく、実際に効く組み合わせだけを画面に出す方を選びました。

## Firestore で絞り込みを足す人へ：確かめる 4 つ

- インデックスは「項目の組」だけでなく「向き」まで見る。同じ項目の組でも、昇順のインデックスは降順で並べるクエリに使われません。「既存ので足りる」と思ったら、order の向きまで並べて比べます

- if で条件を足すたびに、クエリの形は倍になる。引数が省略できる関数は、省略したときと、しないときの両方が別のクエリです。形を全部書き出して数えます

- 書き出した形を、firestore.indexes.json と機械で突き合わせる。上のような数十行の検査で、足りない形がデプロイ前に分かります

- 読み込みの失敗は、中身を残す。「電波の良い場所で」という案内だけでは、インデックスの不足と通信の失敗を見分けられません。開発用のビルドだけでも、エラーの文面を書き出しておきます

  弾幕メーカーの別の不具合の記録は、アプリとサーバーの点数がずれた記録 (https://koshinstudio.com/notes/swipe-next-twice/)と、SwiftUI で翻訳キーがそのまま画面に出た記録 (https://koshinstudio.com/notes/localizedstringkey-interpolation/)に書いています。
