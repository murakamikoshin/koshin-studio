# ITMS-91064「無効なバイナリ」：NSPrivacyTracking が true なのに NSPrivacyTrackingDomains が空だった

> ビルドが Apple の自動審査で ITMS-91064 により却下された。NSPrivacyTracking が true で、NSPrivacyTrackingDomains が空の配列だったのが原因。ドメインを補った経緯と、確認できていないこと。

- URL: https://koshinstudio.com/notes/itms-91064/
- 公開: 2026-10-08
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  English version (https://koshinstudio.com/en/notes/itms-91064/)

トレカダッシュ 開発の記録 ／ 2026年10月

  トレカダッシュは、2026年11月22日にサービスを終了しました。App Store での配信も止めています。この記事は、開発の記録として残しています。

  iOS アプリ「トレカダッシュ」をアップロードしたら、Apple 側の自動審査でビルド877が「無効なバイナリ」として却下されました。エラーコードは ITMS-91064 です。原因はプライバシーマニフェスト（PrivacyInfo.xcprivacy）の二つの項目の組み合わせでした。何が起きてどう直したかを、コミットの記録をもとに書きます。

  トレカダッシュの作品ページは別にあります（トレカダッシュ (https://koshinstudio.com/works/torecadash/)）。この記事は開発の記録です。

## 起きたこと

  2026年10月6日、ビルド877が Apple の自動審査で「無効なバイナリ」として却下されました。人が見る審査の前に、機械の検査で弾かれた形です。

## 原因：「トラッキングする」と書いたのにドメインが空だった

  プライバシーマニフェストには、次の二つの項目がありました。

    項目 | 値

    NSPrivacyTracking（トラッキングをするか） | true

    NSPrivacyTrackingDomains（トラッキングに使うドメイン） | 空の配列

  トラッキングをすると宣言しているのにドメインが一つも書かれていないので、Apple の検査はこの組み合わせを矛盾として弾きます。

  NSPrivacyTracking を false にすれば通りそうですが、それは違いました。このアプリは AdMob の広告（バナー、ネイティブ、アプリ起動広告）を、ATT（トラッキングの許可）に同意した人にはパーソナライズして出しています。トラッキングは実際にしているので、true のままが正しい宣言です。直すのは空のドメインの方でした。

## 直し方：ドメインを書く

  ただ Google は AdMob 向けのトラッキングドメインの公式な一覧を出していません。なので、広く使われている広告配信のドメインを追加しました。

- googlesyndication.com

- googleadservices.com

- doubleclick.net

- google.com

  Release 構成でビルドが通る（xcodebuild が BUILD SUCCEEDED）ことは確認しています。

## 確認できていないこと

  コミットに書かれているのはビルドが通るところまでです。修正したビルドを Apple が受け付けたかは、この記事を書いた時点では記録にありません。ここに挙げたドメインで AdMob のトラッキングに使われるドメインをすべてカバーできているかも、公式の一覧が無いので確かめられていません。

## やってみて分かったこと

> マニフェストに書いた宣言と中身が合っているかは、アップロードの時点で機械にチェックされます。

- トラッキングすると宣言したら、ドメインも書く。片方だけだと矛盾として弾かれます。

- 弾かれても宣言の方を消して済ませない。実際にしていることなら、宣言はそのままで中身を足します。

- 公式の一覧が無いものは、どこまで確かめたかを書いておく。

  この記事はコミット（2026年10月6日）の記録から書きました。

  この話に出てくるもの

- App Store の審査で止まった四つ (https://koshinstudio.com/notes/app-store-review/#s2)：ITMS-91064 を含む審査前の記録

- App Store 審査で「Guideline 2.1 Information Needed」が届いた (https://koshinstudio.com/notes/app-store-review/#s1)：このあとの記録
