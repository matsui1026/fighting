# 進行メモ（自動再開用）
- 企画: スマホ向け3Dアリーナ格闘『面影』。ユーザー要望により「奥行きのある3Dで歩き回るバトル」へ変更済み。
- 構成: js/gfx(描画) js/fight(シミュレーション・AI・アニメ) js/data(キャラ・技) js/game(進行) js/ui(操作・画面) js/core(音・保存)
- 確認: `node tools/serve.mjs 8123` → tools/*.html, `node tools/sim.mjs` でAI対戦バランス検証
- 残作業: 3D化 → UI/モード → 実機サイズ検証 → Artifact公開(publish_files) → 自動再開タスク trig_01EJmsDLcVh9Ce4u5KpYWyBH を削除
