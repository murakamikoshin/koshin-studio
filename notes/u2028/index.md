# Python の splitlines() で JSONL が壊れる：犯人は U+2028（見えない改行文字）

> JSONL を splitlines() で読むと、あらすじ中の U+2028 で行が割れて JSON が壊れる。実データ（7,255行と7,247件、U+2028 は8個）で確かめて、split("\n") に直した記録。

- URL: https://koshinstudio.com/notes/u2028/
- 公開: 2026-10-07
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  English version (https://koshinstudio.com/en/notes/u2028/)

ガチアニメ診断 開発の記録 ／ 2026年10月

  ガチアニメ診断 (https://koshinstudio.com/works/shindananime/)の作品データを作っている途中で、JSON が壊れる不具合を直しました。原因は splitlines() というごく普通の関数でした。

## 何が壊れたのか

  診断の元になる作品データは、Filmarks から取ったものを data/filmarks_works.jsonl に貯めています。JSONL は1行に1作品の JSON を書く形式で、読むときは行ごとに割って json.loads に渡します。読み込みは Python で、最初はこう書いていました。

  for line in path.read_text(encoding='utf-8').splitlines():
    r = json.loads(line)
  ところが、あらすじに U+2028（LINE SEPARATOR）という文字を含む作品があると、その行が途中で割れます。json.loads には文字列の途中で切れた JSON が渡されて、そこで落ちます。

## U+2028 とは

  U+2028 は「行の区切り」を表す Unicode の文字で、見た目はほとんど改行です。JSON の文字列の中に生のまま書いても正しい文字なので、書き出す側（json.dumps(..., ensure_ascii=False)）もそのまま出力します。

  問題は読む側でした。Python の str.splitlines() は \n に加えて、U+2028 のようなUnicode 上の改行文字でも割ります。split('\n') が割るのは \n だけです。

  s = json.dumps({"a": "x y"}, ensure_ascii=False)
len(s.splitlines())   # 2 （1行のはずが2つに割れる）
len(s.split('\n'))    # 1
  割れた片方ずつを json.loads に渡すと Unterminated string（文字列が閉じていない）というエラーになります。上の短い例でも同じように再現しました。

## 実際のデータでの数字

  今のデータファイルで、両方の割り方の行数を数え直しました。

    割り方 | 行の数

    split('\n')（本当の改行だけ） | 7,247

    splitlines() | 7,255

  差は 8 で、ファイルの中の U+2028 もちょうど 8個ありました。入っていたのは2作品の行だけです。7,247作品のうちの2つなので 0.03% にも届きませんが、それでデータ全体が読めなくなりました。

## 直し方

  直したのは1行だけです。

  - for line in path.read_text(encoding='utf-8').splitlines():
+ for line in path.read_text(encoding='utf-8').split('\n'):
  あとで読んだ自分が迷わないように、理由もコメントで残しました。JSONL を作るときは \n だけで行を区切っているので、読むときも \n だけで割ればそろいます。

## 気づきにくい理由

- 見た目では分からない。U+2028 はエディタによって改行にも空白にも見えるので、あらすじを眺めていても見つかりません。

- めったに出ない。7,247作のうちの2作品です。少しだけ取って試している間は一度も当たらなくても不思議はなく、全件を取り終えてから初めて壊れました。

- 書く側は正しい。JSON として間違ったものはどこにも書かれていません。原因は、読む側で「行」の意味を思い込んでいたことでした。

## もうひとつ、同じ日に直したもの

  同じコミットで、見た目は似ているのに別の文字が原因の不具合も直しています。作品名の突き合わせで、Annict の ＜物語＞（全角の不等号）と Filmarks の 〈物語〉（日本語の山括弧）が、同じ作品なのに一致しませんでした。正規化（NFKC）で全角の ＜＞ は半角になりますが 〈〉 はそのまま残るので、比較用の文字列からは両方とも取り除くことにしました。

  どちらも、文字が見た目どおりとは限らないせいで起きた不具合でした。

## 分かったこと

> 改行で割るつもりで使った関数が、自分の思っていたより多くの文字を改行として扱っていました。
  JSONL を読むときは splitlines() を使わず、書いた側が区切りに使った文字（\n）で割るか、ファイルを1行ずつ読む for line in f: を使います（こちらも \n でしか割りません）。次にデータが増えたときのためのメモです。

  この記事の数字は、2026年10月7日にデータファイルを実際に数え直したものです。

  この話に出てくるもの

- ガチアニメ診断（作品ページ） (https://koshinstudio.com/works/shindananime/)：何を作ったのかを画面と数字で紹介しています

- 診断を12問にしたら、結果はどこまで変わるのか (https://koshinstudio.com/notes/shindan12/)：同じ診断についての別の記録

  診断する (https://koshinstudio.com/app/shindananime/)作品ページへ (https://koshinstudio.com/works/shindananime/)
