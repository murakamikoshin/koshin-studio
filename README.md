# Koshin Studio — koshinstudio.com

Cloudflare Pages に置く静的サイト。枠組み（Next.js など）は使っていない。
動きに使う library（GSAP / ScrollTrigger。数字を数え上げる頁だけ）は `vendor/` に置いて
自前で配る。外部 CDN には繋がない。

**作った物そのものは、ここには入っていない。** 作品はそれぞれ自分の
リポジトリから自分の Pages に出していて、このサイトが持つのは
「紹介するページ」と「そこへの行き先」だけ。実物は `worker/` が
`koshinstudio.com/play/…` に中継している（→「作り物の置き場所」）。

---

## 見た目の決まり（2026-12-19、トップは 2026-12-29 に作り直し）

トップの 3D は `tools/world/README.md`。

文字・余白・角丸・色・動きは、`style.css` の先頭の変数（トークン）からだけ取る。
決まりの中身は `.claude/skills/koshinstudio-design/SKILL.md`（土台は elayadesign/ai-design-skills の
landing-page-design、MIT。写しを同じフォルダに置いてある）。

- 書体はゴシック 1 本「Koshin Sans」（Noto Sans JP から使う字だけ。`python3 tools/fonts.py`、元は `@fontsource/noto-sans-jp`）
- アイコンは Phosphor（MIT）。頁に `<svg class="ico" data-ico="名前"></svg>` と書けば build.mjs が中身を入れる。
  使える名前は `data/icons.json`
- 作品ページ（`/works/<名前>/` と英語版）は LP の形。**手で直さず**、`data/lp/<名前>.json` を直して
  `node tools/works-lp.mjs <名前>` → `node build.mjs`。トレカダッシュ（配信終了）だけは手書きのまま
- 表紙・Services・Contact（日英）は `python3 tools/biz-pages.py` が書く。料金の目安・代表作・進め方・質問はその中の表を直す
- 文章の決まりは `.claude/skills/koshinstudio-design/WRITING.md`。直したら `python3 tools/text-guard.py <ファイル>` で数字・リンク・コードが変わっていないかを見る
- 帯は Works / Services / Notes / About / Contact。計算機は Works の「ツール」、Picks は Notes の下（URL はそのまま）
- 共有カードは `FORCE=1 OG_BASE=http://localhost:8800 node tools/ogimages.mjs`（手元でサイトを配っておくと書体が載る）

---

## いちばん短い説明

| | |
|---|---|
| このリポジトリ | koshinstudio.com そのもの（紹介・記事・一覧） |
| ゲームやアプリのリポジトリ | 実物。自分で自分の Pages に出す |
| `worker/` | `koshinstudio.com/play/すし積む/` を、すし積むの Pages に繋ぐ中継 |

だから **ゲームを直した時、このリポジトリは触らなくていい**。
逆に、紹介文や記事を直す時、ゲームのリポジトリは触らなくていい。

---

## 手元の置き方

**ぜんぶ横に並べる。入れ子にしない。** 置き場は `~/Desktop/koshinstudio/` に決めてある。

    ~/Desktop/koshinstudio/
      koshin-studio/     ← このリポジトリ。koshinstudio.com そのもの
      sushitsumu/        ← ゲーム（すし積む）
      stopwatch10/       ← ゲーム（10秒ピッタリで止めろ！）
      OthelloShogi/      ← ゲーム（巻き返し将棋 / negaeri-shogi）
      shindananime/      ← アプリ（ガチアニメ診断）

トレカダッシュは別枠。iOS アプリは `~/Desktop/CardAlertHub`（別プロジェクトで、ここには入れない）。
Web 版は cardalerthub の VPS が毎時組んで出すので、手元にはこのサイト用のフォルダが無い。

古い `~/koshin-studio`（ゲーム本体を直接抱えていたコピー）は2026-10-23に消した。
ゲームの最新版は、それぞれのリポジトリにある。
**`koshin-studio` の中にゲームを clone してはいけない。**
`npx wrangler pages deploy .` がそれごと上げようとして転ぶ
（前に `tools/node_modules` の symlink を混ぜて実際に転んだ）。

道具のうち `tools/shots.mjs` だけがゲーム本体を要る。隣に並んでいれば
自分で見つける。別の場所に置くなら `GAME_DIR` で教える。無ければ黙って飛ばす。

`build.mjs` はゲームを見に行かない。作品の場所は `data/works.json` の
`play` に書いてある道だけで、実物は `worker/` が中継する。

## 作り物の置き場所（URL の決め方）

`koshinstudio.com` の下は、こう分けてある。

| 道 | 何 | 中身の出どころ |
|---|---|---|
| `/works/` | 作った物ぜんぶの一覧と、それぞれの紹介 | このリポジトリ |
| `/works/<名前>/` | 作品ひとつの紹介ページ | このリポジトリ（手書き） |
| `/play/<名前>/` | ゲームの実物 | 別リポジトリ → `worker/` が中継 |
| `/app/<名前>/` | アプリの実物 | 別リポジトリ → `worker/` が中継 |
| `/notes/` | 制作の記録・記事 | このリポジトリ |
| `/anime/` | ガチアニメ診断の読みもの（6軸・64タイプ）。`node tools/anime-types.mjs` で材料を作り、build が組む | このリポジトリ（生成） |
| `/about/` | このサイトについて・使っている道具・連絡先（旧 /profile/ /stack/ /contact/ は `_redirects` で転送） | このリポジトリ |
| `/privacy/` | あつかい（広告・記録） | このリポジトリ |

**紹介（`/works/…`）と実物（`/play/…`）は別物**、と覚えておけばいい。
`/works/sushitsumu/` は読むページ、`/play/sushitsumu/` は遊ぶページ。
一覧や紹介ページの「遊ぶ」ボタンが `/play/…` に送っている。

サブドメイン（`sushitsumu.koshinstudio.com`）にしていないのは、
ブラウザが覚えている物（ハイスコア・寿司図鑑・言語）が
ドメインごとに分かれてしまうから。同じ `koshinstudio.com` の下に
置いておけば、後から作る物と記録を共有できる。

---

## いつも通りの流れ

### A. 文章・一覧を直す（紹介文、並び、道具、SNS）

1. `data/*.json` を直す（手で書いても、管理画面でもいい）
2. `node build.mjs`
3. `node tools/check.mjs`（通ればよし）
4. `npx wrangler pages deploy . --project-name koshin-studio --branch koshin-studio`
   （`--branch` を落とすと preview に入るだけ。→「出す」）

| したいこと | いじる場所 |
|---|---|
| 作品を足す・直す | `data/works.json` |
| 記録・記事を足す | `data/notes.json` |
| 分野を足す・名前を変える | `data/kinds.json` |
| 使っている道具 | `data/stack.json` |
| SNS を足す | `data/site.json` の `social` |
| 連絡先を出す | `data/site.json` の `contact` |
| 広告を出す | `data/site.json` の `ads` |
| 公開先の URL | `data/site.json` の `url` |

管理画面から直したいなら:

    node tools/admin.mjs      →  http://localhost:4321

保存すると JSON に書いて、そのまま組み直す。手元だけで動く。公開先には出ない。

### B. 記事（Notes）を書く

1. `notes/<名前>/index.html` を作る。既にある `notes/anago/index.html` を
   写して書き換えるのが早い。本文だけ書けばよく、`<head>` の中身
   （canonical・og・JSON-LD・パンくず）は build.mjs が入れ直す
2. `data/notes.json` に足す

       { "slug": "…", "title": "…", "date": "2026-09-08",
         "work": "すし積む", "url": "/notes/…/", "blurb": "一覧に出る一行" }

   `date` は `YYYY-MM-DD`。新しいものが上に来る
3. 上の A と同じ（build → check → deploy）

`feed.xml`（RSS）と `sitemap.xml` は build.mjs が作り直すので、触らない。

### C. ゲームを新しく作った（← ここがいちばん間違えやすい）

ゲーム側とサイト側で、やることが分かれている。

> **順番を守ること。** ゲーム → 中継 → サイト の順。
> サイトを先に出すと、Works に並んだ「遊ぶ」が 404 になる。
> 行き先（`<ゲーム名>.pages.dev`）がまだ存在しないため。

**ゲームのリポジトリで**

1. 配る形を組む（すし積むなら `node tools/dist.mjs` → `dist/`）
2. 自分の Pages に出す

       npx wrangler pages deploy dist --project-name <ゲーム名>

   → `https://<ゲーム名>.pages.dev` ができる。

   **最初に `--branch main` を付けて出すこと。** 付けないと、そのとき
   自分が居た git の branch 名がそのまま本番ブランチとして登録される。
   作業ブランチに居たまま出すと、以後 `--branch main` で出したものが
   全部 preview 行きになり、`<ゲーム名>.pages.dev` は最初の一回のまま
   固まる（stopwatch10 で実際にこれを踏んだ。1時間気づかなかった）。

   初回は「そのプロジェクトは無い。作るか？」と聞かれる。**作る**を選ぶ。
   本番ブランチを聞かれたら `main`。

   出たあとに `✨ Deployment complete!` の URL を開いて、
   本当に動くところまで見てから次へ進む。

   おかしいと思ったら、**設定**を見る。

       npx wrangler pages project list

   `Production branch` の列が、いまの設定。ここが作業ブランチ名になって
   いたら、Settings → General の **Production branch** を `main` に直す。

       npx wrangler pages deployment list --project-name <ゲーム名>

   こちらは**履歴**。`Production` 行のブランチ名は、そのデプロイを出した
   ときの名前で、設定を変えても書き換わらない。**設定と混同しない**
   （stopwatch10 で実際に混同して、直っているのに直っていないと思った）
3. 配る形（`*.pages.dev`）には `noindex, follow` を入れておいてよい。
   `koshinstudio.com/play/<ゲーム名>/` を通るときは、中継（`worker/`）が noindex を外し、
   canonical をその住所に向け直すので、検索に出るのは koshinstudio.com の方だけになる

**このリポジトリで**

4. `worker/index.js` の `ROUTES` に一行足す

       const ROUTES = {
         play: {
           sushitsumu: 'https://sushitsumu.pages.dev',
           newgame:    'https://newgame.pages.dev',   // ← これ
         },
         app: {},
       };

5. `worker/test.mjs` にも一行足す

       await check('/play/newgame/', { status: 200, asked: 'https://newgame.pages.dev/' });

   `ROUTES` を書き換えたのに Pages へ出し忘れた、を検査で捕まえるため

6. 中継を出し直す

       cd worker && npx wrangler deploy && node test.mjs

   → `koshinstudio.com/play/newgame/` が繋がる。
   **ここまで確かめてからサイトを出す**
7. `data/works.json` に足す

       { "slug": "newgame", "title": "…", "kind": "game", "year": "2026",
         "status": "公開中", "url": "/works/newgame/",
         "play": "/play/newgame/",
         "cover": "/assets/newgame-square",   ← 拡張子は書かない
         "coverW": 720, "coverH": 720,
         "genre": ["…", "…"],                 ← 構造化データの分野。書かなければ出ない
         "blurb": "一覧に出る一行", "tags": ["…"], "featured": true }

   `genre` は検索側に渡す分野。**書かないと出ない**ので、他の作品の分野が
   紛れ込むことはない。構造化データの絵は `image`（拡張子つき）を書けば
   それ、無ければ表紙の `@2x.jpg` を使う。

8. `works/newgame/index.html` を作る（`works/sushitsumu/index.html` を写す）
9. 表紙の絵を置く（→「絵の置き方」）
10. A と同じ（build → check → deploy）

`play` を書いた作品には、`data-play` の付いたリンクが自動で
その行き先に書き換わる。ボタンの `href` を手で書く必要はない。

アプリなら `kind` を `app` にして、`ROUTES.app` の方に足す。
道は `/app/<名前>/` になる。

### D. ゲームを直した（中身だけ）

ゲームのリポジトリで組み直して、そのゲームの Pages に出すだけ。
**このリポジトリは触らなくていい。** 遊ぶ道（`/play/…`）は変わらない。

紹介文や数字（「300 戦を自動で検証」など）も直すなら、
`data/works.json` を直して A の流れ。

---

## 絵の置き方

- 撮ったままの絵は `assets/shots/raw/`。**配らない**（git にも入れない）
- 配る形（`.webp` / `.jpg`）は `tools/images.py` が作る。**これは git に入れる**
- 元の PNG（`assets/*.png`）も配らない。重いだけで、jpg と webp があれば足りる
- `data/*.json` の絵は**拡張子を付けずに**書く（`/assets/foo`）。
  `.webp` と `.jpg` は build.mjs が付ける
- 大きさ（`coverW` / `coverH`）は本物と合わせる。ずれると文章が飛ぶ

写したところで 404 になっていないかは、`tools/audit.mjs` が git の一覧と
突き合わせて見ている。

---

## 道具（tools/）

| | |
|---|---|
| `admin.mjs` | 手元の管理画面 |
| `audit.mjs` | サイト全体を機械で見て回る（下記） |
| `interact.mjs` | 押した後まで動くかを見る |
| `fresh-check.mjs` | 新しく clone した所で組んで、欠けが無いか |
| `check.mjs` | 上を順に全部 |
| `fonts.py` | 使っている字だけの書体を作る |
| `images.py` | 絵を配る形（WebP / JPEG）に落とす |
| `logotype.py` | ロゴの字（KOSHIN STUDIO）を起こす |
| `ogimages.mjs` | ページごとの共有カード（1200×630）を撮る |
| `shots.mjs` | すし積むの画面写真を撮る（自動で遊ばせて、いい所を残す） |
| `shots-stopwatch10.mjs` | 10秒ピッタリの画面写真を撮る（押すだけなので別立て） |
| `icons.mjs` | favicon.svg から貼り付け用の PNG と manifest を起こす |

文章を書き足したら `fonts.py`、絵を差し替えたら `images.py`、
ページを足したら `ogimages.mjs` を走らせ直す。

`shots.mjs` はゲーム本体を要る。隣に clone してあるか、`GAME_DIR` で
場所を教える。無ければ黙って飛ばす。

---

## 検査

    node tools/check.mjs             # 全部いっぺんに

一つずつなら

    node tools/audit.mjs             # 置かれた形を見る
    node tools/interact.mjs          # 押した後まで見る
    node tools/fresh-check.mjs       # 新しく clone した所で組んで、欠けが無いか
    cd worker && node test.mjs       # 中継の道が合っているか

`audit.mjs` は全ページ × 4 つの画面幅を回って数える。

- コンソールのエラー、読み込み失敗、リンク切れ
- 横のはみ出し、文字と背景の明暗差（WCAG）、見出しの並び、alt、押せる物の大きさ
- 画像に書いてある寸法と、本物の寸法が合っているか
- ページから指している絵が git に入っているか（手元では見えて、配ると 404）
- 組み直すたびに中身が増えていないか（差し込みの入れ替え漏れ）
- 下まで送っても現れない要素（現れ方の仕掛けの取りこぼし）
- **JS を切った状態**で本文が読めるか
- 動きを嫌う設定での見え方、鍵盤での辿りやすさ、重さ（LCP / CLS）

`/play/…` `/app/…` は中継の先なので、リンク切れの検査からは外してある。

`interact.mjs` は実際に押す。品書きの開閉、ロゴの弾ける演出、
Works の絞り込み、Tab での辿り着きやすさ。

---

## 出す

**まとめて出すときの順番**

    ① ゲーム    <ゲーム>/    node tools/dist.mjs
                             npx wrangler pages deploy dist --project-name <ゲーム名>
    ② 中継      worker/      npx wrangler deploy && node test.mjs
    ③ サイト    ここ         node build.mjs
                             npx wrangler pages deploy . --project-name koshin-studio \
                                 --branch koshin-studio

①②は、そこを変えた時だけでよい。文章や一覧を直しただけなら③だけ。
**ただし作品を新しく並べた時は、必ず①②③の順で。** ③だけ先に出すと
「遊ぶ」が 404 になる。

出したあと **alias の行が出なければ本番**、出たら preview。
（`--branch` の指定が本番ブランチ名と一致した時だけ、alias が出ない）

いまの本番ブランチが何かは `npx wrangler pages project list` の
`Production branch` 列で見る。`deployment list` は履歴なので、そちらの
`Production` 行に出る名前は設定とは別物。

**サイト（このリポジトリ）**

    node build.mjs
    npx wrangler pages deploy . --project-name koshin-studio --branch koshin-studio

**`--branch koshin-studio` を落とさないこと。** この Pages
プロジェクトは本番ブランチの名前が `koshin-studio`（`main` ではない）。
付け忘れると preview に入るだけで、`koshinstudio.com` は古いまま何も
変わらない。しかもコマンドは成功したように見えるので気づけない。

見分け方は最後の一行。

    ✨ Deployment alias URL: https://main.koshin-studio.pages.dev   ← preview。入っていない
    （alias の行が出ない）                                          ← production。入った

Cloudflare の Settings → Builds & deployments で本番ブランチを `main` に
変えたら、`--branch` は要らなくなる。変えたらこの節も直すこと。

`.assetsignore` に、配らないもの（`.git` / `tools` / `data` / `worker` など）を
並べてある。

**中継（worker/）**

    cd worker
    npx wrangler deploy

出すのは `ROUTES` を変えた時だけでいい。普段の更新では要らない。

**繋がっている先**

| | |
|---|---|
| Pages プロジェクト | `koshin-studio` |
| ドメイン | `koshinstudio.com`（Cloudflare Registrar） |
| `www` | Redirect Rule で apex に飛ばしてある |
| Worker | `koshin-studio-routes`（`/play/*` `/app/*`） |

作品ごとの Pages プロジェクト（それぞれのリポジトリから出す）

| 作品 | Pages | 道 |
|---|---|---|
| すし積む | `sushitsumu` | `/play/sushitsumu/` |
| 10秒ピッタリで止めろ！ | `stopwatch10` | `/play/stopwatch10/` |

**2026-11-05 から、main に push すると GitHub Actions が出す**（`.github/workflows/deploy.yml`）。
組み立て → 中継の判定 → （worker/ が変わった時だけ）中継を出す → `tools/deploy.sh` でサイトを出す → 本番で 200 / REVIEW.md が 404 を確かめる、の順。
要るのはリポジトリの Secrets に `CLOUDFLARE_API_TOKEN` を一つ置くことだけ。手元から `wrangler pages deploy` で出すやり方も、これまで通り使える。

| 作品 | Pages | 道 |
|---|---|---|
| 還る世界 | `kaeru-sekai` | `/play/kaeru-sekai/`（旧 `/play/kaeru-dani/` は中継が 301 で送り直す） |
| INFINITY REFLECTION | `infinity-reflection` | `/play/infinity-reflection/`（本体は `game-infinity-reflection` ブランチ。push すると Actions が Pages に出す） |

---

## 中身

    index.html            トップ
    works/                作品（一覧は生成、中身は手書き）
    notes/                制作の記録
    anime/                ガチアニメ診断の読みもの（build が生成）
    about/  privacy/      このサイトについて・あつかい
    _redirects            旧 /profile/ /stack/ /contact/ の転送
    404.html
    data/                 一覧のもと（JSON）
    style.css  motion.js  見た目と動き
    vendor/               GSAP / ScrollTrigger / Lenis / 書体
    tools/                作る・測る道具
    worker/               /play/ /app/ の中継
    build.mjs             組み立て
    _headers              Pages のヘッダ設定
    .assetsignore         配らないもの

`build.mjs` がやっていること:

- 遊ぶ画面（`/play/…` `/app/…`）も `sitemap.xml` に載せる（`data/works.json` の `play`。実物は別のリポジトリだが、検索に載せる住所は koshinstudio.com なので）
- 中継が遊ぶ画面に足す札の表 `worker/meta.js` を書く（description・共有カードの絵・構造化データ。中継は、作品の側に**無い札だけ**足す。手で直さない）
- 作品の紹介ページにも Markdown 版（`index.md`）を書く。`_headers` で、Markdown 版から元のページへ canonical を向けている
- 決まりに当たらない頁にも、頁の種類（WebPage / ContactPage）とパンくずの構造化データを入れる。Services には、画面に出ている料金の目安と質問をそのまま入れる
- og:type は頁の種類から入れ直す（記事は article と公開日）。og:title / og:description が無い頁には title と description から入れる

- `data/*.json` から Works / Notes / Stack / トップの一覧を書き出す
- 遊ぶ先（`data/works.json` の `play`）を、`data-play` の付いたリンクに入れ直す
- 全ページに canonical・og・JSON-LD を入れ、`sitemap.xml` `robots.txt` `feed.xml` を書く
- `style.css` `motion.js` と書体に、中身の印（`?v=…`）を付ける（古いものが残らないように）

---

## AdSense 審査の方針（2026-10-17：「有用性の低いコンテンツ」で却下されたあとに調べて決めた）

出典：Google の公式（[価値のあるインベントリ](https://support.google.com/adsense/answer/9335564)・[Publisher Policies](https://support.google.com/publisherpolicies/answer/11112688)・[コンテンツ不足の対処](https://blog.google/products/adsense/how-to-address-insufficient-content/)）。公式は、記事数や文字数の基準を出していない。個人ブログの「24〜30ページ」「500語」は目安で、公式ではない。

公式が広告を出せないとしている画面：①内容が無い・低価値・**工事中**の画面 ②**通知やナビゲーションの用途**の画面 ③他人のコンテンツを、解説・編集を足さずに載せた画面 ④広告のほうがコンテンツより多い画面 ⑤対応言語でない画面。自動生成のコンテンツは、人が確認・編集してから。

このサイトで守ること：
- **広告の script（`adsbygoogle.js`）は、記事・作品・計算機・解説の頁にだけ入れる**（`build.mjs` の `isContentPage`）。一覧（/notes/ /works/ /picks/ /calc/ /anime/ /en/）、タイプ別の自動生成頁、あつかい、About、404 には入れない。サイト確認用のメタタグは全頁に残す。
- 「準備中」「近日公開」「増えたらここに並びます」のような、工事中に見える文言を置かない。
- 運営者（About の「運営者について」）、連絡先（`/about/#contact`）、あつかいを、全頁のフッターから行ける形に保つ（英語頁のフッターは、以前は空だった）。
- アフィリエイトは、審査が通るまで止める（`data/site.json` の `affiliate.enabled`）。
- 新しい頁を足すときは、薄い頁・テンプレートだけの頁にしない。足すなら、実測の数字がある独自の中身にする。
- 運用期間・アクセス数は、コードでは直せない（3〜6か月の実績が要る、という個人の報告がある）。再申請は、却下から少なくとも 2〜3 週間あけて、サイトの再クロールを待つ。

## 配備は `tools/deploy.sh` で行う（2026-10-17）

`npx wrangler pages deploy .` は、`.assetsignore` を、すべては見ずに、運営用のファイル（下書き・確認用の一覧など）まで上げてしまうことがあった。`tools/deploy.sh` は、`.assetsignore` に並べたものを除いた写しを作って、その写しを上げる。配備したら、`https://koshinstudio.com/REVIEW.md` が 404 になることを確かめる（キャッシュが切れるまで、数十秒かかる）。
