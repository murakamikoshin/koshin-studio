# トップのジオラマ（KOSHIN STUDIO の文字と、玉が転がるコース）

Blender で模型を作り、光をテクスチャに焼き込んで、three.js で動かしている。光は計算済みなので、スマホでも軽い。

| ファイル | すること |
|---|---|
| `path.py` | 玉の通り道。Blender のコースと、three.js の玉の位置が同じ点を使う（`path.json` を書く） |
| `scene.py` | 模型を組む（文字は Koshin-Font の恒紳ポップ Black） |
| `bake.py <回数>` | 光を焼いて `bake_*.npy` と `world.glb` を書く。24 で約 12 分（2 コア） |
| `pack.py <焼いた所> <出力先>` | ノイズを消して webp に、模型は gltfpack で圧縮 |
| `world.js` | 動き。`assets/world/world.js` に束ねる |
| `still.py` | 3D が出ないとき・動きを減らす設定のときの止め絵を撮る |

要るもの：`pip install bpy skia-pathops fonttools scipy pyoidn tbb pillow`、`npm i three esbuild gltfpack`。
スクリプトの中の置き場は `/home/claude/build3d` になっているので、別の所で動かすときは書き換える。

- **動き・カメラだけ直す**：`world.js` を直して `npx esbuild world.js --bundle --minify --format=esm --outfile=../../assets/world/world.js` → `python3 tools/biz-pages.py` → `node build.mjs`
- **模型を直す**：`path.py` → `scene.py` → `bake.py 24` → `pack.py` → 上と同じ
- 場面の文章は `tools/biz-pages.py` の `home_main`。見出しの字を足したら `tools/popfont.py`
