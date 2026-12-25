# fighting

スマートフォンで遊ぶ3Dアクションゲーム『崩れ島』。20人で島に降下し、相手を海へ殴り飛ばして最後の一人を目指します。島は外側から海へ崩れていきます。

満員の競技場で戦う「魔闘祭」も収録しています。炎・氷・雷・風・光・闇のどれかを選び、短押し・長押し・奥義の3種の魔法と打撃で、相手を場外へ飛ばします。8人の勝ち抜き大会、4人乱戦、2対2、練習の4形式で、会場は星見競技場と落日の闘技場の2つです。

ビルド不要の静的サイトです。

前作の3D格闘『面影 OMOKAGE』は `omokage/` にそのまま残しています。

## 動かす

```
node tools/serve.mjs 8123   # http://localhost:8123/index.html
```

## 構成

| 場所 | 役割 |
| --- | --- |
| `js/sim` | 60Hz固定の計算（島の生成、戦闘、崩落、AI）。描画なしでも動く |
| `js/sim/arena.js`、`js/sim/spells.js` | 競技場の床・昇降台・柱、6属性の魔法 |
| `js/render` | 地形、海と空、草木、人物、効果、カメラ |
| `js/render/stadium.js`、`js/render/magic.js` | 競技場と観客、魔法の見た目 |
| `js/ui` | 試合中の表示、タッチ・キーボード・ゲームパッド操作。`arena.js` は魔法選びと大会の画面 |
| `js/audio.js` | 音（すべて合成） |
| `js/main.js` | 画面の流れと試合の進行 |
| `assets` | 下記の素材を軽量化したもの。作り方は `tools/assets` |
| `dev.html` | 開発用の表示確認ページ |

## 検証

| コマンド | 内容 |
| --- | --- |
| `node tools/sim_test.mjs 1 4 royale 1` | AI同士の試合を通しで回し、異常値や終わらない試合がないか調べる。競技場は `arena:ffa`、`arena:duel`、`arena:team` |
| `node tools/balance.mjs 1 8 1` | 6属性の総当たり勝率 |
| `node tools/flow_arena.mjs <画像の保存先> a` | 競技場の画面と操作の確認。`a` 魔法、`b` 大会、`c` 乱戦・2対2と島への切り替え |
| `node tools/flow.mjs <画像の保存先> a` | 画面と操作の確認。`a` 画面とスティック、`b` 結果まで、`c` 戦闘操作。並行して実行できる |
| `node tools/sizes.mjs <画像の保存先> 320x568 667x375` | 画面幅ごとのはみ出しと重なり |
| `node tools/perf.mjs 1` | 1コマの処理時間。`STG=dome` を付けると競技場、`sizes.mjs` は `FAM=arena` |

画面に出す文字を変えたら `node tools/fonts.mjs` で書体を作り直します。

## 操作

スマートフォンは左のスティックで移動、右側をなぞって視点、右下のボタンで攻撃・ジャンプ・回避・道具。キーボードはWASDで移動、J攻撃・K跳ぶ・L回避・F道具・E拾う・P一時停止。競技場ではF（右クリック）魔法、Q奥義、R狙う相手の切り替え。右側を軽くたたいても相手を切り替えられます。

## 使用しているもの

- [three.js](https://threejs.org/)（MIT）
- [Poly Haven](https://polyhaven.com/) の地面・岩・草木・小物・空・石壁・金属板（CC0）
- [Quaternius](https://quaternius.com/) Universal Animation Library の動き（CC0）
- [MakeHuman](http://www.makehumancommunity.org/) の人体（CC0）。観客の絵もこの人体から作成
- BIZ UDPGothic、Barlow Condensed（SIL Open Font License 1.1、`fonts/OFL.txt`）
- 素材の加工に meshoptimizer、xatlas（MIT）
