# Xcode 15.2 で Firebase 12 が使えない（Swift 6.0 必須）：Firebase 11.4.0 と AdMob 11.5.0 に固定した理由

> 古い Mac の Xcode 15.2 では、Firebase 12 以降と 11.12.0 以降は Xcode 16.2 が必須、AdMob 11.6.0 以降は MarketplaceKit で Xcode 15.3 が必須。Exact Version で固定した記録。

- URL: https://koshinstudio.com/notes/xcode152-sdk/
- 公開: 2026-10-08
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  English version (https://koshinstudio.com/en/notes/xcode152-sdk/)

トレカダッシュ 開発の記録 ／ 2026年10月

  トレカダッシュは、2026年11月22日にサービスを終了しました。App Store での配信も止めています。この記事は、開発の記録として残しています。

  iOS アプリ「トレカダッシュ」は、2017年の古い Mac で Xcode 15.2 を使って作っています。この環境だと、Firebase の iOS SDK と AdMob（Google Mobile Ads）の SDK は新しいバージョンにするとビルドできません。どのバージョンから使えなくなって、どのバージョンに固定したのかを、開発の引き継ぎ記録（2026年7月）に残っている内容をもとに書きます。

  このサイトにはトレカダッシュの作品ページがあります（トレカダッシュ (https://koshinstudio.com/works/torecadash/)）。ここに書くのは開発の記録です。バージョン番号は2026年7月時点のものなので、今の最新版では事情が違うかもしれません。

## 開発の環境

- Mac：MacBook Pro 13インチ（2017）。macOS は Ventura（13.7.8）が上限で、これ以上は上げられません。

- Xcode：15.2（Ventura で使える最新版）。正式に対応しているのは iOS 17.2 までです。

- 実機の iPhone は iOS 26 です。なので手元の Xcode からケーブルで実機に書き込むことはできません。実機で確認するには、Xcode Cloud から TestFlight に配信するしかありません。

- 手元では xcodebuild でコンパイルが通るかを確認します。SwiftUI のプレビューはこの Mac ではほぼ表示されません。

## Firebase：11.4.0 に固定した

  Firebase の iOS SDK は、バージョンが上がるほど新しい Xcode を必要とします。記録にはこう残っています。

    Firebase の版 | 起きること

    12.0.0 以降 | Swift 6.0 のツールチェーン（Xcode 16.2 以降）が必須

    11.12.0 以降 | 同じく Xcode 16.2 が必須

    11.5.0 〜 | FirebaseDataEncoder.swift のバグ（Firebase の Issue #15029）

    11.4.0 | 安定して動くことを確認

  そこで Swift Package Manager の指定をExact Version（そのバージョンぴったり）で 11.4.0 にしました。Xcode は最新版を提案してきますが、それには従いません。

  少し混乱しやすいのが Xcode Cloud（クラウド側のビルド）です。こちらは最新の Xcode で動きますが、固定の設定はそのまま使われるので、クラウド側でも問題なくビルドできています。手元の古い Xcode に合わせて固定しておけば、クラウドの新しい Xcode でも同じバージョンで通ります。

## AdMob：11.5.0 に固定した

  AdMob の SDK（swift-package-manager-google-mobile-ads）も同じ理由で11.5.0 に固定しました（2026年7月22日）。

- 11.6.0 以降：Apple 純正の MarketplaceKit に依存するようになって、Xcode 15.3 以降が必須になります。Xcode 15.2 だとリンクの段階で Undefined symbols（MarketplaceKit 関連）のエラーが出てビルドが失敗します。

- 11.5.0 の注意：このバージョンの SDK には、Swift らしい新しいクラス名（BannerView、RewardedAd など）がまだありません。GAD の接頭辞が付いた古い名前（GADBannerView、GADRewardedAd、GADRequest、GADMobileAds、GADFullScreenContentDelegate など）を使います。

  将来 Xcode を新しくしてバージョンを上げるときは、バージョン番号に加えてクラス名の書き換えも必要になります。このことも記録に書き残しています。

## 同じ環境の人へ

- 固定は「Exact Version」にします。「このバージョン以降」の指定のままだと、Xcode が使えない新しいバージョンを選んでしまいます。

- どのバージョンから壊れるかを、番号で書いておきます。数か月後になぜ固定したのかを忘れても、理由が分かります。

- 手元の環境の制約は、クラウドを使えばある程度ゆるくなります。実機での確認は、Xcode Cloud と TestFlight を通せば古い Mac でも続けられます（ただし無料枠には上限があります。TestFlight にビルドが来ない件 (https://koshinstudio.com/notes/torecadash-ci/)も参考にしてください）。

## 確認できていないこと

  この記事のバージョン番号は2026年7月の記録のものです。その後に出たバージョンで Xcode 15.2 の制約がどうなっているかは確かめていません。「このバージョン以降は使えない」という境目は、その時点でのビルドの結果です。

  この話に出てくるもの

- TestFlight にビルドが来ない：Xcode Cloud の月25時間を使い切っていた (https://koshinstudio.com/notes/torecadash-ci/)：同じ環境での Xcode Cloud の記録

- ITMS-91064「無効なバイナリ」 (https://koshinstudio.com/notes/itms-91064/)：AdMob まわりの別の記録
