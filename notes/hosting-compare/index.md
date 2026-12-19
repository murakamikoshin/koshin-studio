# 静的サイトを置く場所を、公式の規約で比べる：Cloudflare Pages・Netlify・Vercel・GitHub Pages・Firebase Hosting

> 静的サイトの置き場を公式の規約で比較。広告を載せていいかが一番の分かれ目で、Vercel Hobby は非商用のみ。確認できなかったことも書いた。

- URL: https://koshinstudio.com/notes/hosting-compare/
- 公開: 2026-10-08
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  English version (https://koshinstudio.com/en/notes/hosting-compare/)

比べたもの ／ 2026年10月

  このサイトとトレカダッシュの周りの仕組みは Cloudflare に置いています（配るときの落とし穴の記事 (https://koshinstudio.com/notes/deploy-gotchas/)と、無料枠の記事 (https://koshinstudio.com/notes/ranking-free-tier/)）。ほかのサービスがどうなっているのか気になったので、公式の料金・上限・規約のページだけを読んで並べました。ほかのサービスを実際に使って比べたわけではありません。

  2026年10月8日に確認した内容です。料金体系はよく変わります（Vercel と Netlify は最近の変更を公式が案内しています）。決める前に出典で確認してください。

## 早見表：知りたいことから探す

  先に答えだけを並べます。くわしい数字と出典はあとの節にあります。

    知りたいこと | 公式から言えること

    広告（AdSense など）を載せたい | Vercel の Hobby は広告の掲載を商用とみなすので使えない。GitHub Pages はオンラインビジネス用の使い方を不可としているが、広告についての明記は確認できなかった。Cloudflare・Netlify・Firebase は調べた規約に制限が見つからなかった（許可の明記ではない）

    上限に届いても止まってほしくない | Netlify（月300クレジット）と Firebase（保存10GB・転送 月10GB）は届くと止まる。GitHub Pages の帯域（月100GB）はソフトな上限

    ファイルがたくさんある | Cloudflare は1サイト20,000ファイル・1ファイル25MiB。Vercel の Hobby は元のファイル15,000個・合計100MB

    _redirects / _headers を使いたい | Cloudflare と Netlify が対応。Vercel は vercel.json、Firebase は firebase.json。GitHub Pages は確認できなかった

    日本からの速さについて公式の記述がほしい | Cloudflare（東京・大阪・福岡・那覇の拠点）と Vercel（東京・大阪の計算リージョン）にはあった。遅延の数字はどこにも無い

  表の内容は2026年10月8日に公式ページで確認したものです。「見つからなかった」は「できる」という意味ではありません。

## いちばん気になったこと：広告を載せていいか

  無料プランで広告やアフィリエイトを載せていいかどうかは、サイトで収益を考えるなら一番大事なところでした。

    サービス | 公式に書かれていたこと

    Vercel | Hobby は、非商用・個人利用のみ。商用の例として「Google AdSense などの広告の掲載」「アフィリエイトのリンクが主目的のサイト」がはっきり書かれている。広告を載せるなら Pro 以上

    GitHub Pages | 「オンラインビジネスを動かす無料のホスティング」としての利用、EC、商用 SaaS は不可と明記。寄付のボタンはOK。広告についての明記は確認できなかった

    Cloudflare | 調べた規約に、無料プランでの商用利用や広告の制限は見つからなかった（記述が無いことを確認しただけで、許可の明記ではない）

    Netlify | 利用規約・契約に商用や広告の制限は見つからなかった。ただ無料枠は条件の変更・廃止・予告なしの停止がありうると明記されている

    Firebase Hosting | 取得した Firebase の規約ページに、商用・広告の制限は無かった（規約の本体までは読んでいない）

  「見つからなかった」は「広告を載せていい」という意味ではありません。迷ったら運営元に問い合わせるのが確実です。

## 無料枠

    サービス | 公式に書かれていたこと

    Cloudflare（Pages / Workers の静的アセット） | 静的ファイルへのリクエストは「無料で無制限」。ビルドは月500回（Pages）。Worker を動かすリクエストは1日10万回（Workers Free）。帯域の上限は確認できなかった

    Netlify（Free） | 月300クレジットのハードリミット。使い切ると全プロジェクトが止まる。帯域は1GBあたり20クレジット、本番の配備は1回15クレジット。プレビューは0クレジット

    Vercel（Hobby） | 転送100GB、CDN のリクエスト100万回、関数の呼び出し100万回まで。超えると、通常は約30日使えなくなる。配備は1日100回まで

    GitHub Pages | 帯域は月100GBのソフトな上限。ビルドも1時間10回のソフトな上限

    Firebase Hosting（無料） | 保存10GB、転送 月10GB。届くと翌月までサイトが無効になる（有料に切り替えればすぐ戻る）

## ファイルの数と大きさ

    サービス | 公式に書かれていたこと

    Cloudflare | 1サイト20,000ファイル、1ファイル25MiB

    Vercel（Hobby） | コマンドからの配備で元のファイル15,000個・合計100MB。出力側のファイル数に上限はない（10万を超えると遅くなる）。1ファイルの最大は確認できなかった

    GitHub Pages | 公開するサイトは1GBまで。1ファイルの上限は確認できなかった

    Firebase Hosting | 1ファイル最大2GB。ファイル数の上限は確認できなかった

    Netlify | 配備ごとのファイル数・大きさの上限が書かれた公式ページは確認できなかった

## リダイレクトとヘッダーの設定

- Cloudflare：_redirects（静的2,000 ＋ 動的100）と _headers（100ルール）。リダイレクトはヘッダーより先に処理されます。Worker が作った応答にはどちらも効きません。

- Netlify：_redirects と _headers、または netlify.toml。proxy や関数の応答にはヘッダーが付きません。

- Vercel：vercel.json。リダイレクト・書き換え・ヘッダーの合計で、1回の配備につき2,048ルールまで。_redirects 形式の記述は調べたページに無かった。

- Firebase：firebase.json。先に一致した規則が使われます。

- GitHub Pages：調べたページに記述が無く、確認できなかった。

## プレビュー配備・日本からの速さ

- プレビュー：Cloudflare・Netlify・Vercel はプルリクエストやブランチごとに自動で作られます。Firebase は「プレビューチャンネル」で、既定で7日、最長30日で消えます。GitHub Pages は確認できませんでした。

- 日本からの速さ：公式に日本についての記述があったのは Cloudflare（東京・大阪・福岡・那覇に拠点）と Vercel（計算のリージョンに東京と大阪。関数の既定は米国東部）だけでした。遅延の数字はどこにも書かれていませんでした。

## 調べて分かったこと

> 無料で置けるサービスでも、無料プランのまま広告を載せていいとは限りません。

- 広告を載せる予定があるなら最初に規約を読む。置いたあとで規約に引っかかると、引っ越しが必要になります。

- 上限に届いたときの止まり方が違う。サイトが止まるサービス（Netlify、Firebase）と、ソフトな上限で済むサービス（GitHub Pages）があります。

- 設定ファイルがサービスごとに違う。同じ _redirects でも書ける数や効く範囲は別なので、移すときはここで手間がかかります。

## 確認できなかったこと

- Cloudflare：静的アセットの帯域の上限や課金の記述、独自ドメインの証明書の出し方、無料プランでの広告の公式な可否

- Netlify：配備のファイル数・大きさの上限、独自ドメインが無料で使えるかの明記、日本の速さの記述

- Vercel：Hobby の静的出力での1ファイルの最大

- GitHub Pages：広告の可否の明記、ヘッダーの設定、プレビュー、日本の速さ

- Firebase：ファイル数の上限、独自ドメインの費用、規約の本体（商用・広告）

- 速さの比較（公式に数字が無いので、していません）

## 出典（すべて2026年10月8日に確認）

- Cloudflare：Pages の制限 (https://developers.cloudflare.com/pages/platform/limits/)

- Cloudflare：静的アセットの課金と制限 (https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

- Cloudflare：Pages のリダイレクト (https://developers.cloudflare.com/pages/configuration/redirects/)

- Cloudflare：Pages のヘッダー (https://developers.cloudflare.com/pages/configuration/headers/)

- Cloudflare：ネットワーク (https://www.cloudflare.com/network/)

- Netlify：クレジットのしくみ (https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)

- Netlify：利用規約 (https://www.netlify.com/legal/terms-of-use/)

- Vercel：Hobby プラン (https://vercel.com/docs/plans/hobby)

- Vercel：公正利用のガイドライン (https://vercel.com/docs/limits/fair-use-guidelines)

- Vercel：制限 (https://vercel.com/docs/limits)

- GitHub Pages：制限 (https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

- Firebase Hosting：使用量と料金 (https://firebase.google.com/docs/hosting/usage-quotas-pricing)

  公式ページには要約を通して読んだ箇所があります（数字を原文と一字ずつ照らし合わせてはいません）。特に Netlify のクレジットと Vercel の上限は原文で確認してください。
