# INFINITY REFLECTION

発射点と狙いを決めてガラス玉を1発撃ち、500枚のリングを抜けるまでに何回反射できるかを競うブラウザゲーム。
koshinstudio.com/play/infinity-reflection/ で公開（サイト側の worker/ が、このブランチの Pages へ中継する）。

- `dist/` がそのまま配る形（組み立てなし）
- `dist/index.html` がゲーム本体、`dist/songs.json` が366日分の曲
- 曲は日付で決まる（1月1日が0番、うるう年の並びで366曲）。**並びを変えると日替わりの曲がずれる**ので、差し替えるときは同じ位置に入れる
- 盤面は日付から作る。計算は四則演算だけなので、同じ日・同じ狙いならどの端末でも同じ結果になる
- `node test/check.mjs` で曲データの形を検査
- このブランチに push すると `.github/workflows/deploy.yml` が Pages（infinity-reflection）に出す

## 曲について

どの曲も著作権の保護期間が終わった曲、または伝承曲。

- 12曲は手で譜面を起こしたもの（歓喜の歌、きらきら星、ジングルベル、きよしこの夜、フレール・ジャック、山の魔王の宮殿にて、エリーゼのために、蛍の光、さくらさくら、ロンドン橋、メリーさんのひつじ、アイネ・クライネ・ナハトムジーク）
- 残りは次の曲集の旋律を、music21 に同梱されている ABC 譜から取り出したもの
  - Ryan's Mammoth Collection (1883)
  - O'Neill's Music of Ireland (1903)
  - Aird's Selection of Scotch, English, Irish and Foreign Airs (1778–1801)
- ABC 譜の打ち込みは有志によるもの。打ち込みデータの利用条件は確認しきれていない
