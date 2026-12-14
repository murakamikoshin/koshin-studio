# Mac を開かずに App Store の審査に出す：App Store Connect API で、版の作成・49言語の新機能の文・ビルド待ち・提出までを GitHub Actions に任せる

> 1行の JSON を push すると、版を作り（編集できる版があれば使い回す）、49言語の新機能の文を言語コードの対応表で入れ、ビルドの処理を1分おきに最大60分待って選び、審査に出す。ES256 の JWT を node:crypto で作るときの dsaEncoding、20分で切れるトークンの作り直し、何度動かしても同じ結果になる書き方。108行のスクリプトの中身。

- URL: https://koshinstudio.com/notes/asc-api-review-submit/
- 公開: 2026-12-14
- 書いた人: Koshin（https://koshinstudio.com/about/）
- サイト: Koshin Studio

  書いた人：Koshin (https://koshinstudio.com/about/#operator)（Web エンジニア・アプリエンジニア）　公開：2026-12-14
なぞってラン 開発の記録 ／ 2026年12月

  「なぞってラン」は、止まらずに走り続ける棒人間のために、指でコースを描き続ける iPhone ゲームです。手元の Mac は古く（2017年の機種で、Xcode 15.2 まで）、いまの Xcode でビルドすることができません。そこでビルドは GitHub Actions の macOS ランナーで行い、TestFlight に送るところまでを自動にしていました。

  残っていたのは、審査に出す作業です。App Store Connect の画面で新しい版を作り、言語ごとに「このバージョンの新機能」を書き、処理が終わったビルドを選び、審査に出す。対応している言語が49あると、新機能の文を入れるだけで画面を49回切り替えることになります。

  この記事は、これを 1行の JSON を push するだけにした仕組みの記録です。App Store Connect API を、ライブラリを使わず Node.js の fetch で呼ぶ108行のスクリプトで、そのまま自分のアプリに持っていける形で書きました。

  この記事は、line-dash リポジトリ（なぞってラン）の 2026 年 12 月 6 日のコミット fc77be1（審査の状態確認・提出のワークフロー）・9920823・71f6e61（1.0.2 のビルド10を審査に出す依頼）に入っているコードから書いています。このワークフローが実際に何分で終わったかなど、実行の記録は見ていません。API の名前と値は、スクリプトで使っているものをそのまま書いています。

## 全体の流れ：ビルドと審査を、別のワークフローに分ける

    ワークフロー | 動くきっかけ | すること | ランナー

      TestFlight | 手動（Run workflow） | ビルドして TestFlight へ送る。ビルド番号は実行の番号（github.run_number） | macOS（Xcode 26）

      Review | submit-review ブランチへの push | 版を作る・新機能の文・ビルドを待って選ぶ・審査に出す | Ubuntu

  分けた理由は2つあります。審査のほうは API を呼ぶだけなので、Xcode の入った macOS のランナーが要らないこと（macOS のランナーは、動かすたびに少しお金がかかります）。もう1つは、ビルドが TestFlight に届いてから「審査に出してよい」と判断するまでに、実機で確かめる時間をはさめることです。

  審査に出すときに書き換えるのは、このファイルだけです。

  // ci/asc_submit_request.json
{"version": "1.0.2", "build": 10, "submit": true}
  version を空にすると、今の版とビルドの状態を表示するだけで終わります。submit を false にすると、ビルドを選ぶところで止まり、審査には出しません。

  # .github/workflows/review.yml（抜粋）
on:
  push:
    branches: [submit-review]
jobs:
  review:
    runs-on: ubuntu-latest
    timeout-minutes: 80
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - name: App Store Connect
        env:
          KEY: ${{ secrets.ASC_KEY_P8_BASE64 }}
          ASC_KEY_ID: ${{ secrets.ASC_KEY_ID }}
          ASC_ISSUER_ID: ${{ secrets.ASC_ISSUER_ID }}
        run: |
          mkdir -p ~/private_keys
          echo "$KEY" | base64 --decode > ~/private_keys/AuthKey_${ASC_KEY_ID}.p8
          ASC_KEY_PATH=~/private_keys/AuthKey_${ASC_KEY_ID}.p8 node tools/asc/review.mjs
  API キー（.p8 ファイル）は、base64 にしてリポジトリの Secrets に置き、実行のたびにファイルに戻しています。TestFlight のワークフローと同じキーを使います。

## 認証：ES256 の JWT を自分で作る（20分で切れるので作り直す）

  App Store Connect API は、API キーで署名した JWT を Authorization: Bearer に付けて呼びます。Node.js の標準の crypto だけで作れます。

  import { createSign } from "node:crypto";
function token() {
  const b64 = o => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: "ES256", kid, typ: "JWT" });
  const b = b64({ iss, iat: now, exp: now + 1100, aud: "appstoreconnect-v1" });
  const sig = createSign("SHA256").update(`${h}.${b}`)
    .sign({ key: readFileSync(keyPath, "utf8"), dsaEncoding: "ieee-p1363" })
    .toString("base64url");
  return `${h}.${b}.${sig}`;
}
  つまずきやすいのは dsaEncoding: "ieee-p1363" です。Node.js の ECDSA の署名は、何も指定しないと DER という形で出てきますが、JWT の ES256 が求めるのは、r と s の2つの数をそのまま並べた64バイトです。この指定を忘れると、署名の長さが合わず、トークンが受け付けられません。

  トークンの有効期限は最長20分なので、ここでは exp を1,100秒（約18分）にしています。後で書くとおり、このスクリプトはビルドを最大60分待つので、途中で期限が切れます。そこで、API を呼ぶ関数の入口で、作ってから15分たったトークンは作り直しています。

  let tok = token(), tokAt = Date.now();
async function api(method, p, body) {
  if (Date.now() - tokAt > 15 * 60e3) { tok = token(); tokAt = Date.now(); }
  const r = await fetch(`https://api.appstoreconnect.apple.com${p}`, {
    method, headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); const j = t ? JSON.parse(t) : {};
  if (!r.ok) throw new Error(`${method} ${p} -> ${r.status}: ${(j.errors || []).map(x => `${x.title}: ${x.detail}`).join(" / ")}`);
  return j;
}
  失敗したときは、API が返す errors の title と detail をそのままエラーの文にしています。GitHub Actions のログには「何をしようとして、何と言われたか」だけが残るので、ここを丁寧にしておくと、直すときに画面を開かずに済みます。

## 手順1：版を作る。編集できる版があれば、番号を書き換えて使う

  新しい版（App Store Version）を作るとき、同じアプリにまだ審査に出していない版がすでにあると、新しくは作れません。そこで、次の順に見ています。

- 同じ番号の版があり、編集できない状態（審査中・配信中など）なら、何もせずに終わる

- 同じ番号の版が無く、編集できる版（下の4つの状態）があれば、その版の番号を書き換えて使う

- どちらも無ければ、新しく作る。リリースの仕方（承認後すぐ・手動など）は、配信中の版と同じにする

  const EDITABLE = ["PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED"];

let v = versions.find(x => x.attributes.versionString === req.version);
if (v && !EDITABLE.includes(v.attributes.appStoreState)) process.exit(0);   // もう出してある
if (!v) {
  v = versions.find(x => EDITABLE.includes(x.attributes.appStoreState));
  const live = versions.find(x => x.attributes.appStoreState === "READY_FOR_SALE");
  if (v) {   // 編集できる版を、番号だけ変えて使う
    await api("PATCH", `/v1/appStoreVersions/${v.id}`,
      { data: { type: "appStoreVersions", id: v.id, attributes: { versionString: req.version } } });
  } else {   // 新しく作る
    v = (await api("POST", "/v1/appStoreVersions", { data: { type: "appStoreVersions",
      attributes: { platform: "IOS", versionString: req.version,
                    releaseType: live?.attributes.releaseType || "AFTER_APPROVAL" },
      relationships: { app: { data: { type: "apps", id: app.id } } } } })).data;
  }
}
  1つ目の決まりがあるので、同じ依頼をうっかり2回 push しても、審査中の版に手を出しません。何度動かしても結果が同じになるように書いておくと、失敗したときに「もう一度 push する」だけでやり直せます。

## 手順2：新機能の文を、言語の対応表で49言語に入れる

  新機能の文は、版ごとに store/whats_new/<版>.json に、言語ごとに書いておきます。1.0.2 のファイルには49言語ぶんの文が入っています。

  ここで要るのが、言語の呼び方の対応表です。アプリの翻訳ファイルでは de や es-419 と書く言語を、App Store Connect は de-DE や es-MX と呼びます。スクリプトには49言語の対応表があり、App Store Connect の呼び方から、自分のファイルの呼び方に引き直しています。

  const LOCALES = {
  ja: "ja", en: "en-US", de: "de-DE", fr: "fr-FR", "es-419": "es-MX", nb: "no",
  ar: "ar-SA", "zh-Hans": "zh-Hans", hi: "hi", ur: "ur-PK", /* ……ほか39言語 */
};
const toOurs = Object.fromEntries(Object.entries(LOCALES).map(([o, a]) => [a, o]));
const locs = (await api("GET", `/v1/appStoreVersions/${v.id}/appStoreVersionLocalizations?limit=200`)).data;
for (const loc of locs) {
  const text = WN[toOurs[loc.attributes.locale]];
  if (!text) { console.log("  no what's new for", loc.attributes.locale); continue; }
  await api("PATCH", `/v1/appStoreVersionLocalizations/${loc.id}`,
    { data: { type: "appStoreVersionLocalizations", id: loc.id, attributes: { whatsNew: text } } });
}
console.log(`what's new set for ${wnCount}/${locs.length} locales`);
  対応表に無い言語や文の無い言語は、止めずに飛ばし、最後に「何言語中いくつ入れたか」を出します。飛ばしたまま提出すると、その言語の新機能の文が空になるので、ログのこの1行は毎回見ています。

  対応表の中で、呼び方がずれるものの例：ノルウェー語は自分のファイルでは nb、App Store Connect では no。中南米のスペイン語は es-419 と es-MX。ヒンディー語は hi のままですが、グジャラート語は gu と gu-IN、ベンガル語は bn と bn-BD のように、国の記号が付くものもあります。

## 手順3：ビルドの処理が終わるのを、1分おきに最大60分待つ

  TestFlight に送ったビルドは、Apple の側で処理が終わる（VALID になる）まで、版に選べません。スクリプトは、指定した版とビルド番号のビルドを1分おきに見に行きます。

  for (let i = 0; i < 60; i++) {
  build = (await listBuilds()).find(b => b.short === req.version && b.attributes.version === want);
  if (build?.attributes.processingState === "VALID") break;
  if (build && ["FAILED", "INVALID"].includes(build.attributes.processingState))
    throw new Error(`build ${want} is ${build.attributes.processingState}`);   // 待っても無駄なので、すぐ止める
  await sleep(60e3);
}
await api("PATCH", `/v1/appStoreVersions/${v.id}/relationships/build`,
  { data: { type: "builds", id: build.id } });
  ビルドは「版の番号」と「ビルド番号」の2つで探します。ビルドの一覧（/v1/builds）では、版の番号はビルドそのものではなく、preReleaseVersion という別の資源に入っています。include=preReleaseVersion を付けて一緒に取り、つなぎ合わせています。

  const b = await api("GET", `/v1/builds?filter[app]=${app.id}&limit=20&sort=-uploadedDate&include=preReleaseVersion`);
const pre = Object.fromEntries((b.included || []).map(p => [p.id, p.attributes.version]));
return b.data.map(x => ({ ...x, short: pre[x.relationships.preReleaseVersion.data.id] }));
  待つのは最大60分、ワークフローの打ち切りは80分（timeout-minutes: 80）です。待ちの上限をワークフローの上限より短くしておくと、時間切れのときに「ビルドが60分たっても使えなかった」という意味のあるエラーで終われます。逆だと、何が起きていたのか分からないまま打ち切られます。

## 手順4：審査に出す（提出の箱を作り、版を入れ、送る）

  いまの API では、審査に出すのは3つの手順です。提出の箱（reviewSubmissions）を用意し、そこに版を入れ（reviewSubmissionItems）、箱を「送った」にします。

  const subs = (await api("GET", `/v1/reviewSubmissions?filter[app]=${app.id}&filter[platform]=IOS&limit=10`)).data;
let sub = subs.find(s => s.attributes.state === "READY_FOR_REVIEW");          // 作りかけの箱があれば使う
if (!sub) sub = (await api("POST", "/v1/reviewSubmissions", { data: { type: "reviewSubmissions",
  attributes: { platform: "IOS" }, relationships: { app: { data: { type: "apps", id: app.id } } } } })).data;
try {
  await api("POST", "/v1/reviewSubmissionItems", { data: { type: "reviewSubmissionItems", relationships: {
    reviewSubmission: { data: { type: "reviewSubmissions", id: sub.id } },
    appStoreVersion: { data: { type: "appStoreVersions", id: v.id } } } } });
} catch (e) { console.log("item (may already be added):", e.message); }         // 2回目の実行では、もう入っている
await api("PATCH", `/v1/reviewSubmissions/${sub.id}`,
  { data: { type: "reviewSubmissions", id: sub.id, attributes: { submitted: true } } });
  ここも、やり直せるように書いています。前の実行が「箱を作って版を入れた」ところで落ちていたら、次の実行は作りかけの箱を見つけて使い、版を入れる所のエラー（もう入っている）は無視して、送るところまで進みます。

## このスクリプトが触らないもの

  説明文・スクリーンショット・課金アイテムは、このスクリプトでは変えません。それらは別のワークフロー（Store）で入れています。審査に出すたびに変わるのは「版の番号・新機能の文・ビルド」の3つだけなので、毎回動くスクリプトはそれだけを触るようにしておくと、うっかり説明文を古いもので上書きする事故が起きません。

## 自分のアプリに持っていくときに確かめる5つ

- JWT の署名は dsaEncoding: "ieee-p1363"。Node.js の標準の形（DER）のままでは、ES256 として受け付けられない

- 長く待つなら、トークンを作り直す。有効期限は最長20分。ビルドを待つ間に切れる

- 言語の呼び方の対応表を作り、入れた数をログに出す。翻訳ファイルの言語コードと App Store Connect のロケールは、そのままでは一致しない

- 何度動かしても同じ結果になるように書く。出してある版には触らない、作りかけの版や提出の箱は使い回す

- 待ちの上限を、ワークフローの上限より短くする。打ち切られる前に、意味のあるエラーで終わる

  Xcode Cloud の無料の時間を使い切ってビルドが止まった話は、TestFlight にビルドが来ない (https://koshinstudio.com/notes/torecadash-ci/)に書いています。古い Xcode で起きたことは、Xcode 15.2 で Firebase 12 が使えない (https://koshinstudio.com/notes/xcode152-sdk/)に書いています。
