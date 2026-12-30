# トップのジオラマ（KOSHIN STUDIO の文字と、玉が転がるコース）

Blender で模型を作り、光をテクスチャに焼き込んで、three.js で動かしている。光は計算済みなので、スマホでも軽い。

| ファイル | すること |
|---|---|
| `path.py` | 玉の通り道。Blender のコースと、three.js の玉の位置が同じ点を使う（`path.json` を書く） |
| `scene.py` | 模型を組む（文字は Koshin-Font の恒紳ポップ Black） |
| `bake.py <回数>` | 光を焼いて `bake_*.npy` と `world.glb` を書く。24 で約 12 分（2 コア） |
| `pack.py <焼いた所> <出力先>` | ノイズを消して webp に、模型は gltfpack で圧縮 |
| `world.js` | 動き。`assets/world/world.js` に束ねる |
| `still.py` | 3D が出ないとき・動きを減らす設定のときの止め絵と、読み込み中に敷く場面ごとの絵（`p0`〜`p6` の `-pc` / `-sp`）を撮る |

要るもの：`pip install bpy skia-pathops fonttools scipy pyoidn tbb pillow`、`npm i three esbuild gltfpack`。
スクリプトの中の置き場は `/home/claude/build3d` になっているので、別の所で動かすときは書き換える。

- **動き・カメラだけ直す**：`world.js` を直して `npx esbuild world.js --bundle --minify --format=esm --outfile=../../assets/world/world.js` → `python3 tools/biz-pages.py` → `node build.mjs`
- **模型を直す**：`path.py` → `scene.py` → `bake.py 24` → `pack.py` → 上と同じ
- 場面の文章は `tools/biz-pages.py` の `home_main`。見出しの字を足したら `tools/headfont.py`

## 決めたこと（2026-12-29）

- 文字は、輪郭をいったん 1 つの面にまとめてから立体にする（恒紳ポップは線を重ねて字を作っているので、そのままだと継ぎ目がヒビになる）
- 下の段（STUDIO）は、いちばん背の高い字がレールにちょうど届く大きさ。押しても跳ねず、縮むだけ（レールを突き抜けないように）
- 3D を出すかどうかは、頁の中の小さな script が最初に決めて `is-3d` を付ける。読み込みが終わるまでは同じ構図の絵を敷くので、配置が途中で変わらない
- スクロールの最後の 14% は、白い場面のまま止まる（下の節へ行く前の一呼吸）。`world.js` の `HOLD`
- 画面を押すと玉が跳ねる。コインは 12 枚（`COINS`）。全部集めると玉が虹色になり、端末に覚える（`ks-coins`）
- 模型を直したら、共有カード `assets/og/og_home.jpg` も撮り直す
- 模型を読み込んでいる間も、スクロールに合わせて場面の絵と文字が替わる（頁の中の小さな script。`tools/biz-pages.py` の `RUN_PRE`）。読み込めたら `world.js` が同じ位置から引き継ぐ。絵が完成して見えるのにスクロールしても動かない時間を作らないため
- 縦長の画面では、文字の上に空いている高さを測って、そこに模型を収める（背の低いスマホで文字と模型が重ならないように）。`world.js` の `free`
