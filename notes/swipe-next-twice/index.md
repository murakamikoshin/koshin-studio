# アプリとサーバーの点数がずれた：原因は計算ではなく、「次へ」が 2 回呼ばれてステージが入れ替わっていたこと

> スワイプ弾幕で、アプリの点数をサーバーが数え直すと合わない提出が出た。ずれた提出を丸ごと残し、アプリの途中経過と比べて最初にずれた場所を出す仕組みで、結果画面のタップと自動タイマーの二重呼び出しを見つけた。

- URL: https://koshinstudio.com/notes/swipe-next-twice/
- 公開: 2026-11-09
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  書いた人：Koshin (https://koshinstudio.com/about/#operator)（Web エンジニア・アプリエンジニア）　公開：2026-11-09
弾幕メーカー 開発の記録 ／ 2026年11月

  弾幕ゲーム「弾幕メーカー」 (https://koshinstudio.com/works/danmaku-maker/)に、いま「スワイプ弾幕」というモードを作っています。短いステージ（クリップ）が次々に流れてくるのを指でなぞって避け続けて、点数を競うモードです。点数はランキングに載るので、アプリが送った操作の記録をサーバーが同じ計算で遊び直して、点数を数え直しています。

  ここでアプリとサーバーの計算が合わない提出が出ました。最初は計算の食い違い（浮動小数の誤差など）を疑いましたが、実際の原因は結果画面の「次へ」が2回呼ばれて、遊んだクリップがサーバーの選ぶものと入れ替わっていたことでした。ずれた提出をサーバーに残して、最初にずれた場所を出すようにして原因を絞った手順と、直し方を書きます。

  この記事は弾幕メーカーのリポジトリのコミット（07a7ecd・8e68064・f19e1cc、2026年11月9日）とそのコードをもとに書いています。スワイプ弾幕は開発中のモードなので、名前や仕様は変わるかもしれません。

## サーバーはプレイをまるごと計算し直している

  スワイプ弾幕の1回のプレイは次の流れです。

- プレイを始めると、サーバーが種（乱数の元）を決めてアプリに渡す

- アプリは種・何本目か・連続クリア数・もう出たクリップから次のクリップを選ぶ（SwipeFeed.pick）

- クリップごとに「GO」の60ステップ（0.5秒）と、プレイの最大1,200ステップ（10秒）を遊ぶ。計算は1秒に120ステップの固定間隔

- 終わったらクリップごとの操作の列（指の動き）だけをサーバーに送る

- サーバーは同じ種から同じ順でクリップを選び直し、送られた操作で1本ずつ遊び直して点数を出す

  アプリ（Swift）とサーバー（TypeScript）は同じ計算を別の言語で持っています。両者が一致することは、Swift の計算から作った正解データを TypeScript のテストで比べて確認しています。計算そのものは一致するはずなのに、実際の提出ではサーバーが途中のクリップで被弾して終わったと判断して、アプリが送ったクリップの数より少なく終わる（clipsPlayed < clips.length）ことがありました。

  ログにずれたことしか出ないと、手元では再現できません。なのでまずずれた提出をそのまま残すところから始めました。

## 手順 1：ずれた提出をそのまま保存する

  サーバーの数え直しがアプリの申告と合わなかったときだけ、送られてきた操作の列とサーバー側の途中結果を Firestore の swipeMismatches に1件1文書で保存するようにしました（07a7ecd）。

  if (result.invalid || result.clipsPlayed < clips.length) {
  logger.warn("swipe-submit-mismatch", summary);
  try {
    // Firestore の 1 文書は約 1MB まで。収まる分だけ残す
    const kept = [];
    let size = 0;
    for (const c of clips) {
      size += c.go.length + c.moves.length + 40;
      if (size > 800_000) break;
      kept.push(c);
    }
    await db().doc(`swipeMismatches/${runId}`).set({
      seed, poolVersion, sent: clips.length, kept: kept.length,
      clipIDs: result.clipIDs, clipOutcomes: result.clipOutcomes,
      scoreAfterEachClip: result.scoreAfterEachClip, clips: kept, ...
    });
  } catch (e) { logger.error("swipe-mismatch-save-failed", ...); }  // 保存に失敗しても提出は続ける
}
  気をつけたのは次の3つです。

- 種とクリップの一覧の版（poolVersion）も残す。操作の列だけあっても、どのクリップを遊んだかが分からないと再現できません

- 1文書の上限（約1MB）を超えないように800,000文字で打ち切る。上限を超えると書き込み自体が失敗して何も残りません

- 調査用の保存が失敗してもプレイの提出は止めない。セキュリティルールでは、このコレクションをアプリから読み書きできないようにしました（allow read, write: if false）

## 手順 2：アプリにも途中経過を送らせて、最初にずれた所を出す

  保存した記録を遊び直せばサーバー側の計算は追えますが、アプリの中で何が起きていたかは分かりません。なので、アプリがクリップごとに途中経過を数えて操作の列と一緒に送るようにしました（8e68064）。サーバーは同じものを自分でも数えて、上から順に比べて最初に食い違った1か所を返します。

    比べる順 | 名前 | 中身

      1 | g0 | クリップを始めた時点のゲージ（前のクリップまでの結果）

      2 | grazes | かすり（弾の近くを通った）の回数

      3 | bombs | ボムが出たステップの一覧

      4 | end | クリップが終わったステップ

      5 | cp | 120ステップ（1秒）ごとの弾の位置の指紋

      6 | score | クリップを終えた時点の点数

  function firstDiff(clips, result) {
  for (let i = 0; i < Math.min(clips.length, result.diag.length); i++) {
    const c = clips[i].diag, s = result.diag[i];
    if (!c) return { clip: i, field: "no-diag" };
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const checks = [["g0", c.g0, s.g0], ["grazes", c.grazes, s.grazes], ["bombs", c.bombs, s.bombs],
      ["end", c.end, s.end], ["cp", c.cp.slice(0, s.cp.length), s.cp], ["score", c.score, result.scoreAfterEachClip[i]]];
    for (const [field, app, server] of checks) if (!same(app, server)) return { clip: i, field, app, server };
  }
  return null;
}
  作るときに決めたことは次のとおりです。

- 弾の位置は丸めてから指紋にする。弾の x・y を1,000倍して整数に丸め、FNV-1a でまとめた値です（bulletHashCoarse）。小数の最後の桁まで比べる指紋も別にありますが、調べるときは丸めたほうが本当に別の動きをしたかどうかだけを拾えます

- 指紋は1秒ごとに取る。1クリップ最大10個で済むので、送る量があまり増えません

- 途中経過は点数に使わない。アプリの申告なので、信用すると書き換えられてしまいます。形が合わなければ（整数でない、配列が長すぎる等）黙って捨てて、比べるだけに使います

- 原因に近いものから比べる。ゲージがずれていると、それより後の数字はみんな巻き添えでずれます。なので最初の1か所だけを返します

  あわせて、保存した記録を Swift 側の同じ計算で遊び直す調査用のテスト（SwipeMismatchReplayTests）も足しました。環境変数で記録のファイルを渡したときだけ動いて、アプリの選び方で出るクリップの順とサーバーが記録したクリップの順を並べて出します。浮動小数の誤差も疑っていたので、かすりや被弾の判定が境目ぎりぎりだった弾の数も数えるようにしました。

## 原因：タップと自動の「次へ」が両方とも効いていた

  保存と途中経過を入れてから約40分後のコミット（f19e1cc）で原因を直しました。計算は合っていて、アプリが遊んだクリップとサーバーが選んだクリップが別物になっていました。

  クリップをクリアすると結果が出て、約1〜1.6秒で自動的に次のクリップへ進みます。その前にタップ（または上スワイプ）すればすぐ次へ進めます。直す前のコードは次のとおりです。

  // SwipeScene（画面）
private func advance() { resultTimer = 0; onAdvance?() }   // タップでも、タイマーでも、ここを通る

override func update(_ currentTime: TimeInterval) {
  ...
  if model.phase == .cleared || model.phase == .failed {
    if !touching { resultTimer -= dt }
    if resultTimer <= 0 { advance(); resultTimer = 99 }
  }
}

// SwipeModel（遊びの状態）
func advanceAfterResult() async {
  switch phase {
  case .cleared, .go, .playing: await nextClip()   // GO やプレイ中でも、次のクリップを選んでいた
  case .failed: await finish()
  default: break
  }
}
  コードから読める流れは次のとおりです。

- 結果画面でタップすると、advance() がタイマーを0にしてから次へ進む処理（onAdvance）を呼ぶ。この処理は Task で後から走る

- その処理が走る前の次のフレームでは、状態はまだ「クリア画面」のまま。タイマーは0以下なので自動の「次へ」がもう一度呼ばれる

- 1回目の呼び出しでクリップ A が選ばれ、先読みが済んでいればすぐ「GO」に進む

- 2回目の呼び出しは「GO」中に届く。advanceAfterResult は GO 中でも nextClip() を呼ぶので、もう一度クリップを選ぶ

- クリップ A の記録はまだ付けていないので「何本目か」は同じ。でも「もう出たクリップ」には A が入っているので別のクリップ B が選ばれる

  プレイヤーは B を遊んで B の操作の列を送ります。サーバーは同じ種と同じ「何本目か」から A を選び、B のための指の動きで A を遊び直すので、まったく別の弾幕の中で被弾します。その結果、アプリでは避けきった記録がサーバーではそのクリップで終わっていました。

  2回呼ばれても、タイミングによっては害がありません。2回目が「切り替え中」（.transition）に届けば何もせずに終わります。入れ替わりが起きるのは、先読みが済んでいて1回目がすぐ「GO」まで進んだときだけです。毎回は起きないので見つけにくい不具合でした。

## 直し方：画面と状態の両方で1回に絞る

  直したのは2か所で、合わせて6行の追加と3行の削除です。

  // 画面：一度進んだら、次の結果画面でタイマーが入れ直されるまで、何度呼ばれても無視する
private func advance() { guard resultTimer < 90 else { return }; resultTimer = 99; onAdvance?() }
...
if resultTimer <= 0 { advance() }

// 状態：次のクリップを選ぶのは、開始直後か、クリア画面のときだけ
private func nextClip() async {
  guard phase == .starting || phase == .cleared else { return }
  ...
}
func advanceAfterResult() async {
  switch phase {
  case .cleared: await nextClip()   // GO・プレイ中に呼ばれても、選び直さない
  case .failed: await finish()
  default: break
  }
}
  画面の側だけ直しても、ほかの入口（別のボタンや将来足す操作）から2回呼ばれれば同じことが起きます。なので記録と結びついている「クリップを選ぶ」処理の側で、呼ばれてよい状態を限ったのがメインの修正です。画面の側の修正は、余計な呼び出しを入口で減らすためのものです。

  この記事を書いた時点では、直した版の提出でずれが無くなったかを数えた結果はまだありません。swipeMismatches は残してあるので、次に数えるときに使えます。

## サーバーで検算するゲームを作る人向けのチェック 5 つ

  アプリが操作を送ってサーバーが遊び直す作りのゲームで使えそうなことを、この件からまとめておきます。

- ずれた提出だけ元の入力ごと残す。種・データの版・操作の列があれば手元で何度でも再現できます。保存先の大きさの上限と、保存の失敗で本処理を止めないことに注意

- アプリにも途中経過を数えさせて、サーバーが最初にずれた1か所を返す。点数には使わず比べるだけにして、原因に近い順に並べる

- 何を遊んだかを決める処理は、呼ばれてよい状態を限る。乱数で何かを選ぶ処理が2回走ると、計算が正しくても結果がずれます

- タップと自動タイマーのように同じ処理への入口が2つあるなら、片方を通ったらもう片方を閉じる。タイマーを0にして進むやり方だと、自動の側の条件を満たしてしまうことがあります

- Task で後から走る処理を待つ間も画面のループは回る。状態が変わるのは処理が走ってからなので、それまでのフレームは古い状態のまま判断されます

  サーバーの検算が合わなくなった別の例はすし積むの番付に載らなくなった記録 (https://koshinstudio.com/notes/rank-verify-mismatch/)に書いています（こちらはゲームの数字を変えたのに検算の数字を直し忘れた件です）。弾幕そのものの作り方は弾幕の作り方 (https://koshinstudio.com/notes/danmaku-patterns/)にまとめています。
