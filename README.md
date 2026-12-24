# INFINITY REFLECTION

発射点と狙いを決めてガラス玉を1発撃ち、500枚のリングを抜けるまでに何回反射できるかを競うブラウザゲーム。
koshinstudio.com/play/infinity-reflection/ で公開（サイト側の worker/ が、このブランチの Pages へ中継する）。

- `dist/` がそのまま配る形（組み立てなし）
- `dist/index.html` がゲーム本体、`dist/songs.json` が366日分の曲
- 曲は日付で決まる（1月1日が0番、うるう年の並びで366曲）。**並びを変えると日替わりの曲がずれる**ので、差し替えるときは同じ位置に入れる
- 盤面は日付から作る。計算は四則演算だけなので、同じ日・同じ狙いならどの端末でも同じ結果になる
- `node test/check.mjs` で曲データの形を検査
- `store/` は表紙の元の絵（サイトの `assets/infinity-reflection-*` はここから作った）
- このブランチに push すると `.github/workflows/deploy.yml` が Pages（infinity-reflection）に出す

## ランキング

- `api/worker.js` が `koshinstudio.com/play/infinity-reflection/api/*` を受ける（Worker 名は `infinity-reflection-rank`）
- ゲームが送るのは、日付・端末ごとの番号（ブラウザが作る乱数）・ニックネーム・発射点・狙い。スコアは Worker が同じ1発を計算し直して決める
- 1日ぶんを、日付ごとの Durable Object（SQLite）にためる。4日たつと消える
- 1つの番号につき1日5発まで。いちばん良い1発が残る。同じ点なら先に出した人が上
- ほかの人の狙いは返さない（写せば同じ点が出てしまうため）
- 名前は12文字まで。記号の一部と、決めた語を含む名前は `PLAYER` に置き換える
- **変な名前を消すとき**は `api/ng.js` に1行足して push する。書いた文字を含む名前は、すでに載っているものも `PLAYER` と表示される（1分ほどで反映。GitHub の画面からでも直せる）
- `api/worker.js` の `board` `shoot` は `dist/index.html` と同じ計算。**片方だけ変えない**（`test/check.mjs` が突き合わせる）
- 防げないこと：狙いを総当たりで探すプログラム、番号を作り直して5発の上限を越えること
- 出した結果は、Actions が `API_STATUS` に書き残す

## 曲について

どの曲も著作権の保護期間が終わった曲、または伝承曲。

- 12曲は手で譜面を起こしたもの（歓喜の歌、きらきら星、ジングルベル、きよしこの夜、フレール・ジャック、山の魔王の宮殿にて、エリーゼのために、蛍の光、さくらさくら、ロンドン橋、メリーさんのひつじ、アイネ・クライネ・ナハトムジーク）
- 残りは次の曲集の旋律を、music21 に同梱されている ABC 譜から取り出したもの
  - Ryan's Mammoth Collection (1883)
  - O'Neill's Music of Ireland (1903)
  - Aird's Selection of Scotch, English, Irish and Foreign Airs (1778–1801)
- ABC 譜の打ち込みは有志によるもの。打ち込みデータの利用条件は確認しきれていない
