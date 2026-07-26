# AyuServer Docs

AyuServer の公式ドキュメントサイトです。[Docusaurus](https://docusaurus.io/) を使用して構築されています。

### インストール

```
$ yarn
```

### ローカル開発

```
$ yarn start
```

ローカル開発サーバーを起動し、ブラウザでプレビューできます。ほとんどの変更はサーバーを再起動せずにリアルタイムで反映されます。

### ビルド

```
$ yarn build
```

`build` ディレクトリに静的ファイルを生成します。生成されたファイルは任意の静的ホスティングサービスで配信できます。

### デプロイ

SSH を使用する場合:

```
$ USE_SSH=true yarn deploy
```

SSH を使用しない場合:

```
$ GIT_USER=<GitHubユーザー名> yarn deploy
```

GitHub Pages を使用している場合、このコマンドでビルドと `gh-pages` ブランチへのプッシュを一括で行えます。