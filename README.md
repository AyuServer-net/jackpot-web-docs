# AyuServer 公式ドキュメント

`docs/` の Markdown をもとに、Docusaurus で AyuServer 全体概要・AyuServer ID（ASID）新規登録〜連携手順・JackPot プレイガイドの日本語ドキュメントを生成します。

## 更新する

1. `npm ci` で `package-lock.json` の依存関係を入れます。
2. `npm start` で編集対象を確認します。
3. `npm run build:staging` で本文を検査して `build-staging/` に生成します。`npm run serve:staging` でこの PC のブラウザから確認します。未公開の原稿は公開リポジトリに送らないでください。

## 本文の公開保留中

Cloudflare Pages の `npm run build` は、準備中のページとパッチノートに必要なファイルだけを `build/` に出力します。別のビルドが混ざっていると停止します。空の出力先で実行してください。本文の公開が決まるまでは Pages の出力先を変更せず、本文のビルドを配信しないでください。

ページは `docs/ayuserver/`、`docs/account/`、`docs/jackpot/`、`docs/help/` の該当カテゴリに追加・編集します。順番は Markdown の `sidebar_position`、カテゴリ見出しと一覧ページは `_category_.json` で管理します。ページ間のリンクは相対 Markdown リンクを使い、ビルド時にリンク・アンカー・URL 重複を検査します。

公開済みの URL を変更する場合は `legacy-redirects.js` に旧 URL を追加し、ビルド済みファイルを静的配信して確認します。旧ブログと旧パッチノートの転送は `static/_redirects` で管理します。

## パッチノート

Hub で作成・公開した記事を、Cloudflare Pages Functions が `/patch-notes` と `/patch-notes/<slug>` に表示します。配信時はリポジトリ直下をルートにして、静的出力 `build/` に加えて `functions/` と、その import 先の `patch-notes/html.mjs` を含めます。静的ファイルだけを配布すると記事が表示されません。公開後の記事更新に Docs の再ビルドは不要です。

`node --test tests/patch-notes-*.test.mjs` は Hub の応答を模擬します。配信前には一覧の検索と、公開済みの記事だけが `X-Ayu-Patch-Slug` と `X-Ayu-Patch-Revision` を返すことを確認します。

## 旧版

移行前の Docs と Blog の原本は Git の `114daf0` にあります。別保全の照合と移行経緯はワークスペースの作業記録を参照してください。
