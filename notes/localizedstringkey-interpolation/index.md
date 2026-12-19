# SwiftUI で翻訳キーがそのまま画面に出た：LocalizedStringKey に \(値) を埋め込むと、キーが別物になる（同じ間違いを 2 回）

> LocalizedStringKey("battle.rank.\(rank)") のキーは "battle.rank.%@" になり、翻訳が引けずに battle.rank.gold が画面に出た。Swift の型の決まりから原因を説明し、直し方と、同じ形を探す grep（直す前は 3 行、直した後は 0 行）を書いた。

- URL: https://koshinstudio.com/notes/localizedstringkey-interpolation/
- 公開: 2026-11-23
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  書いた人：Koshin (https://koshinstudio.com/about/#operator)（Web エンジニア・アプリエンジニア）　公開：2026-11-23
弾幕メーカー 開発の記録 ／ 2026年11月

  iOS アプリ「弾幕メーカー」 (https://koshinstudio.com/works/danmaku-maker/)では、画面の文字を String Catalog（Localizable.xcstrings）で10言語に訳しています。そのアプリで訳した文字の代わりに battle.rank.gold や pattern.twinRing のようなキーがそのまま画面に出る不具合を、10月と11月の2回、同じ原因で出してしまいました。

  原因はどちらもこの形の1行です。

  Text(LocalizedStringKey("battle.rank.\(rank)"))
  battle.rank.gold というキーで翻訳を引いているように見えますが、実際に引かれるキーは battle.rank.%@ です。そんなキーは無いので翻訳が見つかりません。この記事では、なぜそうなるのかとどう直したか、2回目を防げなかった理由、同じ形をリポジトリから探す方法を書きます。

  この記事は弾幕メーカーのリポジトリのコミット（0721668：2026年10月31日、9d66669：2026年11月17日）と、そのコードをもとに書いています。grep の結果は、記事を書くときにそれぞれのコミットで実際に走らせたものです。

## 起きたこと：2回ともキーがそのまま出た

     | 1回目 | 2回目

      直した日 | 2026-10-31（0721668） | 2026-11-17（9d66669）

      場所 | ショップの「広告でもらえるパターン」の名前（2か所）と、通知の設定の種類名（1か所） | 対戦モード「弾幕バトル」の勝ち・負けの表示（1か所）と、ランク名（2か所）

      出ていた文字 | pattern.twinRing のような ID | battle.result.win・battle.rank.gold のようなキー

      本来の表示（日本語） | パターンの名前 | 「勝ち！」「ゴールド」など

  2回目の3か所は、対戦モードの画面を作ったコミット（dbc2f80、2026年11月11日）で入ったものです。1.3.0 を公開したあとの確認で見つけて、11月17日に直しました。

  どちらも翻訳そのものは String Catalog にちゃんと入っていました。たとえば battle.rank.gold には、日本語の「ゴールド」を含む10言語（de・en・es・fr・ja・ko・pt-BR・ru・zh-Hans・zh-Hant）の訳があります。翻訳はあったのに、別のキーで引いていたせいで出なかったわけです。

## なぜキーが別物になるのか

  Swift の言語の決まりと、SwiftUI の LocalizedStringKey の作りの2つが重なって起きています。

- 型名("文字列リテラル") は、関数呼び出しではなく「その型のリテラル」として扱われる。Swift 5 からの決まり（SE-0213）で、型が ExpressibleByStringLiteral などに従っていれば LocalizedStringKey("…") は "…" as LocalizedStringKey と同じ意味になります。String を受け取る初期化（init(_ value: String)）は使われません

- LocalizedStringKey は文字列補間（\(…)）つきのリテラルを自分で組み立てる。埋め込んだ値の所を %@ や %lld のような書式指定に置き換えた文字列をキーにして、値は後で書式に当てはめる引数として別に持ちます。Text("こんにちは、\(name)") を "こんにちは、%@" というキーで訳せるのはこの仕組みがあるからです

  なので LocalizedStringKey("battle.rank.\(rank)") は次のようになります。

- キー："battle.rank.%@"

- 引数：rank の値（たとえば "gold"）

  String Catalog に battle.rank.%@ は無いので、翻訳は見つかりません。見つからないと SwiftUI はキーそのものを書式として使い、引数を当てはめて表示します。それで battle.rank.%@ に gold が入り、battle.rank.gold という正しいキーと同じ文字列が画面に出ます。

  ここが見つけにくいところでした。画面に出ている文字は String Catalog のキーと1文字も違わないので、キーは合っているのになぜ訳されないのか分からなくなります。

## 書き方ごとに引かれるキー

  rank が "gold" のとき、それぞれの書き方でどのキーが引かれるかを並べます。

    書き方 | 引かれるキー | 訳されるか

      LocalizedStringKey("battle.rank.\(rank)") | battle.rank.%@ | ✕

      Text("battle.rank.\(rank)") | battle.rank.%@（Text にリテラルを渡すと、LocalizedStringKey として扱われるため同じ） | ✕

      LocalizedStringKey("battle.rank." + rank) | battle.rank.gold（+ でつないだ結果は String なので、init(_ value: String) が使われる） | ○

      let key = "battle.rank.\(rank)"
Text(LocalizedStringKey(key)) | battle.rank.gold（いったん String の変数に入れている） | ○

      Text(L("pattern.\(p.rawValue)"))
（L は下のヘルパー） | pattern.twinRing など（L の引数は String なので、補間は普通の文字列になる） | ○

  同じ \(…) でも、その文字列リテラルがどの型として読まれるかで結果が変わります。String として読まれれば普通の文字列、LocalizedStringKey として読まれれば書式つきのキーです。

  弾幕メーカーには Text(LocalizedStringKey(keys[p] ?? "pattern.\(p.rawValue)")) という行もあります。これは ?? の左が String? なので、右のリテラルも String として読まれるので、キーは正しく作られます。形が似ていても型の決まり方で結果が変わります。

## 直し方：キーを String として作ってから渡す

  直し方は、キーを String として作ってから翻訳を引く側に渡すだけです。弾幕メーカーでは2つの書き方で直しました。

  2回目（9d66669）は + でつなぐ形です。

  // 直す前
Text(LocalizedStringKey("battle.rank.\(s.rank)"))
Text(LocalizedStringKey("battle.result.\(result.outcome.rawValue)"))

// 直した後
Text(LocalizedStringKey("battle.rank." + s.rank))
Text(LocalizedStringKey("battle.result." + result.outcome.rawValue))
  1回目（0721668）のショップの2か所は、翻訳を引いて String を返すヘルパーに通す形にしました。

  /// 画面に出す文字列（String Catalog 経由）
func L(_ key: String) -> String {
    String(localized: String.LocalizationValue(key))
}

// 直す前
Text(LocalizedStringKey("pattern.\(p.rawValue)"))
// 直した後
Text(L("pattern.\(p.rawValue)"))
  L の引数は String なので、"pattern.\(p.rawValue)" は普通の文字列 "pattern.twinRing" になり、そのキーで翻訳を引きます。Text には訳し終えた String を渡すので、Text 側でもう一度キーとして扱われることもありません。

  逆に "%@ に勝った" のような書式つきのキーを String Catalog に用意して値を当てはめたいなら、\(…) で埋め込むのが正しい使い方です。まずいのはキーの名前の一部を補間で作ることです。

## 2回目を防げなかった理由と grep で探す方法

  1回目を直したとき、通知の設定の種類名を作る所（NotificationService.swift）には次の注意書きを残していました。

  /// LocalizedStringKey("…\\(rawValue)") と書くと、キーが "settings.notify.%@" になって翻訳が引けないので、文字列をつないで作る
var titleKey: LocalizedStringKey { LocalizedStringKey("settings.notify." + rawValue) }
  それでも11日後に、別のファイル（BattleHomeView.swift）で同じ形を3か所書いてしまいました。注意書きはそのファイルを開いたときにしか目に入りません。新しい画面を書くときに、別のファイルのコメントを思い出させてくれる仕組みは無いです。

  この形は1行の grep でほぼ拾えます。LocalizedStringKey(" で始まり、閉じる " の前に \( がある行を探します。

  git grep -n -E 'LocalizedStringKey\("[^"]*\\\(' -- '*.swift'
  弾幕メーカーのリポジトリで、直す前と直した後のコミットに対して実際に走らせた結果です（コメント行は除いて数えています）。

    コミット | 見つかった行

      1回目を直す前（0721668 の1つ前） | 3行（NotificationService.swift 1・ShopView.swift 2）

      1回目を直した後（0721668） | 0行

      2回目を直す前（9d66669 の1つ前） | 3行（BattleHomeView.swift 3）

      2回目を直した後（9d66669） | 0行

  2回とも、直した場所と grep の結果は一致しました。2回目の前にこのコマンドを一度走らせていれば、1.3.0 を出す前に3か所とも見つけられました。

  使うときの注意もあります。

- Text("battle.rank.\(rank)") のように、Text に直接書いた形は拾いません。こちらは、キーらしい英小文字とドットで始まる行を別に探すと絞れます：git grep -n -E 'Text\("[a-z]+\.[a-zA-Z.]*\\\(' -- '*.swift'（弾幕メーカーの11月19日時点のコード a783da8 では0行でした）

- 書式つきのキーをわざと使っている所も拾います。その場合は String Catalog に %@ を含むキーがあるかを見て、あれば対象から外します。弾幕メーカーの String Catalog（1,188キー）には % を含むキーが1つも無かったので、このアプリでは grep に当たった行は全部まちがいです

- キーを1行で書いていない（途中で改行している）と拾えません。grep は1行ずつ見るからです

  この grep を CI やコミット前の検査に入れるかは、この記事を書いた時点ではまだ決めていません。入れるなら、上の2本を走らせて1行でも出たら止めるのが簡単です。

## SwiftUI で翻訳を引くときに確認する4つのこと

- 画面にキーがそのまま出たら、まずそのキーをどう作ったかを見る。翻訳ファイルにキーがあるのに訳されないなら、LocalizedStringKey や Text に \(…) つきのリテラルを渡していないかを疑います。画面の文字が正しいキーと同じでも、引いたキーは …%@ かもしれません

- キーの一部を値で変えるときは String として作ってから渡す。+ でつなぐか、いったん変数に入れるか、String(localized:) を通すヘルパーを使います

- 型名とかっこで囲んでも、リテラルはその型として読まれる。LocalizedStringKey("…\(x)") は String を渡しているように見えますが、String を通っていません

- コメントで注意するより機械で探す。同じ間違いが2回出たら、コメントを増やすより上の grep のように機械で探せるようにしておく方が確実です

  弾幕メーカーのほかの不具合はアプリとサーバーの点数がずれた記録 (https://koshinstudio.com/notes/swipe-next-twice/)に書いています。SwiftUI で起きたほかの不具合はボタンが文字の上でしか反応しなかった記録 (https://koshinstudio.com/notes/swiftui-hit-area/)にあります。
