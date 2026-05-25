# tetris

[![Demo](https://img.shields.io/badge/demo-sen.ltd%2Fportfolio%2Ftetris-7cc4ff)](https://sen.ltd/portfolio/tetris/)

Tetris-style falling-block puzzle. SRS rotation system, 7-bag randomizer, ghost piece, level-up gravity, NES-style scoring. Pure game logic separated from canvas rendering.

**Live demo**: https://sen.ltd/portfolio/tetris/

![Screenshot](./assets/screenshot.png)

## 特徴

- Standard 10×20 playfield + 2 hidden spawn rows
- 7 tetrominoes (I/O/T/S/Z/J/L) with the **SRS (Super Rotation System) wall-kick** table
- **7-bag randomizer** — each piece appears once per bag of 7, no streaks
- Ghost piece showing the landing position
- Hard drop, soft drop, both scored
- NES-style scoring: 40 / 100 / 300 / 1200 per cleared 1/2/3/4 lines, scaled by level
- Level-up every 10 lines with gravity speed table
- DAS (delayed auto-shift) key repeat — feels right, not the OS default
- Pause, restart, persistent best score (localStorage)
- 23 unit tests covering the pure board engine (fits / move / rotate-with-kicks / clearLines / scoring / 7-bag)
- Zero dependencies, no build step

## ローカル起動

```sh
npm run serve
# → http://localhost:8080
```

## テスト

```sh
npm test
```

## アーキテクチャ

```
pieces.js   ← 7 テトロミノの形状、SRS wall-kick テーブル、7-bag ランダマイザ
board.js    ← ボードロジック（fits / move / rotate / hardDrop / clearLines / scoring）
render.js   ← Canvas レンダラ（pieces.js と board.js だけに依存）
app.js      ← UI グルー（入力 DAS、ゲームループ、HUD）
```

`pieces.js` と `board.js` は DOM も Canvas も使わない pure module。Node の組み込みテストランナーで 23 件のケースを検証している。`render.js` は描画責任だけを持ち、`app.js` がキー入力 (DAS) とゲームループ (`requestAnimationFrame`) を担当する。

## 操作

| キー | 動作 |
|---|---|
| ← → / A D | 左右移動 |
| ↓ / S | ソフトドロップ |
| ↑ / W / X | 右回転 |
| Z | 左回転 |
| Space | ハードドロップ |
| P | ポーズ |

## ライセンス

MIT. See [LICENSE](./LICENSE).

<!-- sen-publish:links -->
## Links

- 🌐 Demo: https://sen.ltd/portfolio/tetris/
- 📝 記事: https://qiita.com/sen-ltd/items/5906dadfcc24e5efe280
- 📝 dev.to: https://dev.to/sendotltd/tetris-in-vanilla-js-srs-rotation-7-bag-randomizer-and-why-you-should-separate-game-logic-from-4d25
<!-- /sen-publish:links -->
