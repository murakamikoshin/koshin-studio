# ベストアンサーを当てろ！

相談サイト風の質問と4つの回答を読んで、質問者がベストアンサーに選んだ回答を当てるブラウザゲーム。
koshinstudio.com/play/best-answer/ で公開（サイト側の worker/ が、このブランチの Pages へ中継する）。

- `dist/` がそのまま配る形（組み立てなし）
- 問題は `dist/q1.js` `q2.js` `q3.js`。**番号＝並び順**なので、足すときは最後に足す（日替わりの並びが変わらないように）
- 質問・回答・人物はすべて創作。実在のQ&Aサービスの投稿は使わない（著作権・利用規約のため）
- `node test/check.mjs` で問題データの形を検査
- このブランチに push すると `.github/workflows/deploy.yml` が Pages（best-answer-ateru）に出す
