# 絞り込みを足したら「読み込めませんでした」：Firestore の複合インデックスは、並べる向きが違うと使えない（12 通りを数えたら 3 通り足りなかった）

> 弾幕メーカーの一覧で、難しさの絞り込みと「作者＋クリア条件」だけが読めなかった。昇順のインデックスはあったのに降順で並べていたことと、条件を足して形が増えたこと。クエリの形 12 通りを firestore.indexes.json と突き合わせる検査（直す前は 3 通り不足、直した後は 0）と、効かない絞り込みを画面から消した直し方。

- URL: https://koshinstudio.com/notes/firestore-filter-indexes/
- 公開: 2026-11-30
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  書いた人：Koshin (https://koshinstudio.com/about/#operator)（Web エンジニア・アプリエンジニア）　公開：2026-11-30
弾幕メーカー 開発の記録 ／ 2026年11月

  iOS アプリ「弾幕メーカー」 (https://koshinstudio.com/works/danmaku-maker/)には、みんなが投稿したステージを並べる「世界のステージ」という一覧があります。並び順（人気・新着・むずかしい・急上昇）のほかに、クリア条件・難しさ・作者で絞り込めます。データは Cloud Firestore にあり、アプリから直接クエリを投げて20件ずつ読んでいます。

  この一覧である組み合わせを選んだときだけ「読み込めませんでした。電波の良い場所でもう一度お試しください。」と出る不具合が2つありました。

- 難しさ（かんたん・ふつう・むずかしい・鬼）で絞り込んだとき

- 作者で絞り込んだ一覧で、さらにクリア条件を選んだとき

  原因はどちらも電波ではありません。そのクエリに合う Firestore の複合インデックスが無かったせいです。しかも1つは、自分が「既存のインデックスで足りる」と判断して足さなかったものでした。この記事では、なぜ足りなかったのかと、クエリの形を全部書き出してインデックスと突き合わせる小さな検査、それから効かない絞り込みを画面に出さないようにした直し方を書きます。

  この記事は弾幕メーカーのリポジトリのコミット（絞り込みを足した ac9daca・03e3a19、インデックスを足した 06bfaee・3f2a165、画面を直した b2c854e。いずれも2026年11月）と、そのコードをもとに書いています。検査の結果は、記事を書くときにそれぞれのコミットの firestore.indexes.json に対して実際に走らせたものです。

## 起きたこと：2つの組み合わせだけが読めなかった

     | 難しさの絞り込み | 作者＋クリア条件

      機能を足したコミット | 03e3a19（11月10日） | ac9daca（11月9日）

      そのとき足したインデックス | なし（コミットの説明に「既存の索引で足りる」） | 1つ（status＋authorUid＋likes↓）。クリア条件つきの分は無し

      インデックスを足したコミット | 06bfaee（11月24日） | 3f2a165（11月24日）

      足したインデックス | status＋hardRate↓
status＋mode＋hardRate↓ | status＋authorUid＋mode＋likes↓

  コードを見る限り、どちらも機能を足した日から11月24日まで合うインデックスがありませんでした（本番に出ていた期間は、この記事では確かめていません）。

## 「既存のインデックスで足りる」が外れた理由：向きが逆だった

  難しさの絞り込みでは、サーバーが持っている hardRate（クリア数 ÷ 挑戦数。挑戦10回以上のステージだけに値が入る）を範囲で絞ります。アプリのクエリは次のとおりです。

  var q: Query = Firestore.firestore().collection("stages")
    .whereField("status", isEqualTo: "published")
if let mode { q = q.whereField("mode", isEqualTo: mode.rawValue) }
if let difficulty {
    // 難しさで絞るときは、クリア率の高い（やさしい）順に並べる
    q = q.whereField("hardRate", isGreaterThanOrEqualTo: difficulty.range.from)
         .whereField("hardRate", isLessThan: difficulty.range.to)
         .order(by: "hardRate", descending: true)
}
  範囲は下の表のとおりです（[from, to)。クリア率100%も含めたいので、かんたんの上限は1にせず1.0001にしています）。

    難しさ | hardRate の範囲

      かんたん | 0.5以上1.0001未満

      ふつう | 0.2以上0.5未満

      むずかしい | 0.05以上0.2未満

      鬼 | 0以上0.05未満

  それまであったインデックスは、並び順「むずかしい」（クリア率の低い順）用のものでした。

  // 並び順「むずかしい」のクエリ
q.order(by: "hardRate", descending: false)

// それに合わせて作ってあったインデックス
{ "fieldPath": "status",   "order": "ASCENDING" },
{ "fieldPath": "hardRate", "order": "ASCENDING" }
  同じ status と hardRate の組なので足りるように見えます。でも難しさの絞り込みでは hardRate を降順で並べています。Firestore の複合インデックスは項目ごとに昇順か降順かを決めて作るので、昇順で作ったインデックスは降順で並べるクエリには使われません。単一項目のインデックス（Firestore が自動で作る分）なら昇順・降順の両方があります。ただ等号の絞り込み（status）と組み合わせると複合インデックスが要るので、向きまで合わせて用意しないといけません。

  直したコミット（06bfaee）でやったのは、firestore.indexes.json にこの2つを足しただけです。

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
  クエリの並びを昇順に変えれば、新しいインデックスを足さずに済みました。でも難しさで絞った一覧は、その難しさの中でやさしい方から並べたかったので、並びはそのままにしてインデックスを足しています。

## もう1つの不足：絞り込みを重ねると別のインデックスが要る

  作者で絞り込むと、その作者の公開ステージをいいねの多い順に並べます。この機能を足したとき（ac9daca）に、クリア条件でも絞れるよう引数を用意していました。

  func fetchByAuthor(uid: String, mode: Mode? = nil, after cursor: DocumentSnapshot?) async throws -> StagePage {
    var q: Query = Firestore.firestore().collection("stages")
        .whereField("status", isEqualTo: "published")
        .whereField("authorUid", isEqualTo: uid)
    if let mode { q = q.whereField("mode", isEqualTo: mode.rawValue) }
    q = q.order(by: "likes", descending: true)
    …
}
  ところが、そのとき足したインデックスは status＋authorUid＋likes↓ の1つだけでした。if let mode の1行で等号の絞り込みが1つ増えます。等号で絞る項目が増えると、それを含む別の複合インデックスが要ります。足りなかったのは status＋authorUid＋mode＋likes↓ で、3f2a165 で足しました。

  if で条件を足すたびに、クエリの形は倍に増えます。コードでは1つの関数でも、Firestore から見れば別々のクエリです。

## クエリの形を全部書き出して、インデックスと突き合わせる

  足りるはずと頭で判断して2回外したので、アプリが投げうるクエリの形を全部書き出して firestore.indexes.json と機械で突き合わせることにしました。世界のステージの一覧で投げる形は次の12通りです。

- 並び順4種（人気・新着・むずかしい・急上昇）× クリア条件あり／なし ＝ 8通り

- 難しさで絞る（4段階とも形は同じ）× クリア条件あり／なし ＝ 2通り

- 作者で絞る × クリア条件あり／なし ＝ 2通り

  ステージ名の検索は Cloud Functions 経由で、アプリから直接クエリを投げないので入れていません。検査のスクリプトは Node.js で40行ほどです。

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
  弾幕メーカーの各コミットの firestore.indexes.json に対して走らせた結果がこちらです。

    コミット | 無かった形 | 数

      03e3a19（難しさを足した直後） | 難しさ／難しさ＋クリア条件／作者＋クリア条件 | 3

      06bfaee（難しさの分を足した） | 作者＋クリア条件 | 1

      3f2a165（作者＋クリア条件の分を足した） | なし | 0

  実際に読み込めなかった2つの組み合わせと、検査が ✕ を付けた形は一致しました。機能を足した時点でこれを走らせていれば、3つとも出す前に見つけられました。足りないと終了コード1で終わるので、CI やデプロイ前の検査に入れておけば足りないまま出すのを防げます。

  使うときの注意もあります。

- 形の一覧は手で書いています。コードから自動で拾う仕組みではないので、クエリを作るコードを変えたらここも直します

- 判定は「完全に一致するインデックスがあるか」だけです。等号だけの絞り込みなら Firestore が複数のインデックスを組み合わせて使えることもあるので、この検査で ✕ でも実際には通る場合があります。

- 範囲の絞り込みと並べる項目が同じ（hardRate）前提です。範囲で絞る項目と並べる項目が違うクエリは、この形では表せません

  見つけにくかった理由はもう1つあります。アプリは読み込みの失敗を catch で受けて failed = true にするだけで、エラーの中身を残していませんでした。Firestore はインデックスが無いとき、作るためのリンクをエラーに付けて返してくれます。開発用のビルドだけでもエラーを書き出していれば、電波のせいではないとすぐ分かったはずです。

## 効かない絞り込みを画面から消した

  インデックスを足して読めるようになったあとも、問題がもう1つ残っていました。選べるのに効いていないチップがあったことです。クエリを見ると、組み合わせによっては並び順が使われていません。

    今かけている条件 | 実際の並び | 効かないもの

      作者で絞り込み中 | いいねの多い順だけ | 並び順・難しさ

      難しさで絞り込み中 | クリア率の高い順だけ | 並び順

      ステージ名で検索中 | 検索の結果（Cloud Functions がクリア条件だけ受け取る） | 並び順・難しさ

  難しさで絞り込みながら「新着」を押しても並びは変わらないので、押した人には壊れているように見えます。そこで画面を直したコミット（b2c854e）で次のようにしました。

- 作者で絞り込んでいる間は難しさと並び順のチップを出さない

- 難しさで絞り込んでいる間は並び順のチップを出さない。代わりに難しさの説明に「クリア率の高い順に並びます」と書く（10言語）

- 検索中は難しさのチップも並び順と同じく薄くして押せなくする

- 絞り込みの欄を畳んだときに出る「今かけている条件」の1行にも、効いていない難しさは出さない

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
  組み合わせを全部インデックスで支えることもできます。でもそうすると「難しさ × 並び順4種 × クリア条件」のように形が掛け算で増えて、インデックスもその数だけ要ります。なので弾幕メーカーでは実際に効く組み合わせだけを画面に出すことにしました。

## Firestore で絞り込みを足すときに確認する4つのこと

- インデックスは項目の組と向きの両方を見る。同じ項目の組でも、昇順のインデックスは降順で並べるクエリに使われません。既存ので足りると思ったら order の向きまで並べて比べます

- if で条件を足すたびにクエリの形は倍になる。引数を省略できる関数は、省略したときとしないときで別のクエリになります。形を全部書き出して数えます

- 書き出した形を firestore.indexes.json と機械で突き合わせる。上のような数十行の検査で、足りない形がデプロイ前に分かります

- 読み込みの失敗は中身を残す。「電波の良い場所で」という案内だけだと、インデックスの不足と通信の失敗を見分けられません。開発用のビルドだけでもエラーの文面を書き出しておきます

  弾幕メーカーのほかの不具合は、アプリとサーバーの点数がずれた記録 (https://koshinstudio.com/notes/swipe-next-twice/)と、SwiftUI で翻訳キーがそのまま画面に出た記録 (https://koshinstudio.com/notes/localizedstringkey-interpolation/)に書いています。
