# fighting

スマートフォンで遊ぶ3Dアリーナ格闘『面影 OMOKAGE』。円い土俵の上を自由に歩き、相手の面を割れば勝ち。ビルド不要の静的サイトです。

## 動かす

```
node tools/serve.mjs 8123   # http://localhost:8123/index.html
```

## 構成

| 場所 | 役割 |
| --- | --- |
| `js/fight` | 60Hz固定の戦闘計算、AI、動き |
| `js/gfx` | 描画、カメラ、舞台、効果 |
| `js/game` | 試合の進行と各モード |
| `js/ui` | 画面とタッチ操作（キーボード、ゲームパッドにも対応） |
| `js/data` | キャラクター、技、物語、手ほどき |
| `js/core` | 音（すべて合成）、保存 |
| `tools` | 検証用。`sim.mjs` はAI同士の対戦、`play.mjs` は自動操作と画面撮影、`fonts.mjs` は使う文字だけのフォント生成 |

キーボード: WASDで移動、J弱・K強・L技・I奥義・U投げ、Shift守り、Space跳ぶ、方向キー二度押しでかわす。

## 使用しているもの

- [three.js](https://threejs.org/)（MIT）
- Yuji Boku、Zen Antique、Zen Kaku Gothic New（SIL Open Font License 1.1、`fonts/OFL.txt`）
