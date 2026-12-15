# AyuServer 公式ドキュメント

`docs/` の Markdown をもとに、Docusaurus で AyuServer 全体概要・AyuServer ID（ASID）新規登録〜連携手順・JackPot プレイガイドの日本語ドキュメントを生成します。

## 更新する

1. `npm ci` で `package-lock.json` の依存関係を入れます。
2. `npm start` で編集対象を確認します。
3. `npm run build` でビルドします。静的配信物は `build/` に出力されます。

ページは `docs/ayuserver/`、`docs/account/`、`docs/jackpot/`、`docs/help/` の該当カテゴリに追加・編集します。順番は Markdown の `sidebar_position`、カテゴリ見出しと一覧ページは `_category_.json` で管理します。ページ間のリンクは相対 Markdown リンクを使い、ビルド時にリンク・アンカー・URL 重複を検査します。

公開済みの URL を変更する場合は `legacy-redirects.js` に旧 URL を追加し、ビルド済みファイルを静的配信して確認します。旧パッチノートの URL と `/blog` は現行の更新案内につながります。

## 旧版

移行前の Docs と Blog の原本は Git の `114daf0` にあります。別保全の照合と移行経緯はワークスペースの作業記録を参照してください。
