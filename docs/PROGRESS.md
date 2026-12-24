# 進行メモ（自動再開用）
- 企画: スマホ向け3Dアリーナ格闘『面影』。ユーザー要望により「奥行きのある3Dで歩き回るバトル」へ変更済み。
- 構成: js/gfx(描画) js/fight(シミュレーション・AI・アニメ) js/data(キャラ・技) js/game(進行) js/ui(操作・画面) js/core(音・保存)
- 確認: `node tools/serve.mjs 8123` → tools/*.html, `node tools/sim.mjs` でAI対戦バランス検証
- 全モード実装済み。`node tools/play.mjs 出力先 幅 高さ シナリオ` で通し確認（menu, fight, land, tut, lessons, story, surv, autostory, autosurv, ctl, sup1, sup2）
- 台詞や文言を変えたら `node tools/fonts.mjs` で字形を作り直す
