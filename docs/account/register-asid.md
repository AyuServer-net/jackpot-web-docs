---
title: AyuServer ID 新規登録・連携ガイド
sidebar_label: 新規登録から連携まで
sidebar_position: 1
slug: /register-asid
description: はじめてAyuServer IDを作る方向けに、Minecraft・Discord認証からアカウント作成、ログイン、各種サービスとの連携までを解説します。
---

import AsidRegisterCompanion from '@site/src/components/AsidRegisterCompanion';

# AyuServer ID 新規登録・連携ガイド

初めて AyuServer を利用する際は、まだ **AyuServer ID（ASID）** を持っていないため、最初に各 Web サイトへログインすることはできません。  
このページでは、**ゼロからアカウントを新規作成し、Minecraft と Discord を連携してログインできるようになるまで** の手順を順番にまとめています。

<AsidRegisterCompanion />

:::tip ドキュメントを見ながら進めるには
上のボタンから **Discord** や **新規登録ページ** を**新しいタブ**で開き、このページを手元に表示したまま Step 1〜5 を進めてください。画面下・上部のチェックリストで現在地を記録できます。
:::

## 事前準備

登録を始める前に、次の 2 つが手元にあることを確認してください。

- **Minecraft Java Edition** のアカウント（サーバーに接続できる状態）
- **Discord アカウント**（[AyuServer Discord](https://dc.ayuserver.net/) に参加している状態）

**メールアドレスの登録は不要**です。セキュリティ通知やパスワード再設定の案内は、連携した Discord 宛てに届きます。

---

## Step 1 · Minecraft サーバー内で登録コードを発行する

自己登録は「本人自身の Minecraft アカウントであること」を確認するところから始まります。

1. Minecraft Java Edition で AyuServer に接続します（[Minecraft から参加する](/docs/join)）。
2. ゲーム内のチャットで次のコマンドを実行します。

```text
/asid register
```

3. チャット欄に表示された**登録コード**（英数字の短いコード）をメモするかクリックしてコピーします。

:::caution 注意
登録コードやこのあと受け取る登録 URL は**本人専用**です。スクリーンショットやテキストを他人に共有しないでください。
:::

---

## Step 2 · Discord の登録パネルにコードを入力する

次に、あなたの Discord アカウントと先ほどの Minecraft 登録コードを結び付けます。

1. [AyuServer Discord](https://dc.ayuserver.net/) を開きます。
2. 運営が案内している **ASID 新規登録パネル**（案内チャンネル）を開き、登録ボタンをクリックします。
3. 表示された入力ウィンドウ（モーダル）に、Step 1 で取得した登録コードを入力して送信します。
4. Bot から**あなた専用の登録リンク**（`https://id.ayuserver.net/register?...`）が届きます。

---

## Step 3 · 登録リンクを開いて Discord 本人確認を行う

1. Step 2 で受け取った登録リンクを開きます（このガイドを見ながら進める場合は新しいタブで開いてください）。
2. 登録画面の内容を確認し、**「Discord で本人確認して登録へ進む」** ボタンをクリックします。
3. Discord の公式認可画面が開いたら、ログイン中の Discord アカウントに間違いがないか確認して許可します。
4. 認可が完了すると、**Minecraft 名** と **Discord アカウント** が紐付いた作成フォームへ進みます。

:::info 登録画面が「準備中」または「停止中」と表示される場合
運用状況・メンテナンス等により一般自己登録を一時的に閉じている場合があります。  
`/asid register` が使えない、または登録ページが閉鎖と表示されるときは、[AyuServer Discord](https://dc.ayuserver.net/) の告知やサポート窓口へお問い合わせください。運営によりアカウントが発行された場合は、[既存アカウントの連携手順](/docs/login) に進めます。
:::

---

## Step 4 · アカウント情報を設定して作成を完了する

本人確認後の画面で、表示されている **Minecraft 名** と **Discord アカウント** が自分のものであることを確かめてから、次の項目を入力します。

| 入力項目 | ルール・仕様 |
| --- | --- |
| **ログイン ID** | **半角英数字とアンダースコア（`_`）で 3〜32 文字**。初期値として Minecraft 名が入りますが、作成後は Minecraft 名を変更してもログイン ID は変わりません（大文字・小文字の違いだけで別アカウントにはなりません）。 |
| **表示名** | 1〜64 文字。PlayerPortal や Hub などで表示される名前です。 |
| **パスワード** | **8 文字以上**（空白文字のみのパスワードは不可。文字種や記号の強制はありません）。 |
| **規約への同意** | 利用規約およびプライバシーポリシーを確認してチェックを入れます。 |

入力内容を確認して作成ボタンを押すと、**AyuServer ID の作成** と同時に **Minecraft・Discord の初回連携** が一括で完了します。

---

## Step 5 · ログインとサービス連携を確認する

アカウントを作成できたら、通常のログイン方法で各サービスを利用できるようになります。

1. [AyuServer ID ログイン](https://id.ayuserver.net/login) または利用したいサービス（[PlayerPortal](https://portal.ayuserver.net/)・[AyuServer Hub](https://hub.ayuserver.net/) など）の「ログイン」を押します。
2. Step 4 で設定した **ログイン ID ＋ パスワード**、または有効化されている場合は **Discord でログイン** からサインインします。
3. 他サービス（PlayerPortal 等）へ遷移する際、最初の確認画面が出たら渡される情報を確認して許可します。
4. [AyuServer ID の連携管理](https://id.ayuserver.net/connections) を開き、**Minecraft Java Edition** と **Discord** がどちらも「連携済み」になっていることを確認してください。

---

## すでにアカウントがある場合（後から連携したい場合）

すでに運営から ID・パスワードを受け取って作成済みのアカウントを持っており、Minecraft や Discord を後から紐付けたい場合は、新規登録ではなく **[既存アカウントの連携手順](/docs/login)** を行ってください。

- **Minecraft の後付け連携**：[AyuServer ID の連携画面](https://id.ayuserver.net/connections) で 10 分間有効な連携コードを発行し、ゲーム内で `/asid link <コード>` を実行します。
- **Discord の後付け連携**：同じ連携画面で現在の ASID パスワードを入力し、Discord の OAuth 画面から連携します。

手順の途中でエラーが出た場合は、[困ったとき・FAQ](/docs/question) をご確認ください。
