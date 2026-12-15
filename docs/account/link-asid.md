---
title: 既存アカウントと Minecraft / Discord を連携する
sidebar_label: ログインとアカウント連携
sidebar_position: 2
slug: /login
---

# 既存アカウントと Minecraft / Discord を連携する

:::tip まだ AyuServer ID を持っていない方へ
これから初めてアカウントを作る場合は、この手順ではなく **[AyuServer ID 新規登録・連携ガイド](/docs/register-asid)** から登録してください（作成と同時に Minecraft・Discord 連携が完了します）。
:::

自分のプロフィールを PlayerPortal で見るには、ゲームで使う Minecraft アカウントと AyuServer ID（ASID）を連携します。

## Minecraft Java Edition を後から連携する

1. [AyuServer ID](https://id.ayuserver.net/) にログインします。
2. 左メニューの **「連携」**（`/connections`）を開き、Minecraft の連携コードを発行します（コードの有効期限は **10 分間**、新しいコードを発行すると古いコードは無効になります）。
3. 連携したい Minecraft アカウントでサーバーに入り、チャットに次のように入力します。`<コード>` は発行された 8 桁のコードに置き換えます。

```text
/asid link <コード>
```

4. Web 上の「連携」画面に自分の Minecraft 名が表示されたら、[PlayerPortal](https://portal.ayuserver.net/) を開いてプロフィールを確認できます。

## Discord を後から連携する

1. [AyuServer ID の連携画面](https://id.ayuserver.net/connections) を開きます。
2. **Discord** セクションに現在の ASID パスワードを入力して「Discord と連携」を押します。
3. Discord の公式確認画面で対象アカウントを確認し、認可を完了します。

:::caution 連携コードの取り扱い
連携コードは本人だけが使います。Discord、申請フォーム、スクリーンショットなどで他人へ共有しないでください。
:::

コードを発行できない場合や、すでに別のアカウントに連携済みのエラーが出る場合は、エラー文面を控えて [運営に相談](../help/troubleshooting.md#運営に相談する) してください。
