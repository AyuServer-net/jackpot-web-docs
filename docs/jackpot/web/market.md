---
title: Market の使い方
sidebar_label: Market
sidebar_position: 3
---

# Market の使い方

**現在、ゲーム内と PlayerPortal での購入は停止中です。** [PlayerPortal の Market](https://portal.ayuserver.net/market) では受取場所と手順を案内しています。商品一覧は取引開始後に表示されます。

## 取引開始後の利用場所

常設の窓口は **Public** です。どこで購入しても、アイテムは Public で受け取ります。

| 操作 | 場所 |
| --- | --- |
| 出品・出品の取消 | Public のみ |
| 購入品・取消品の受取 | Public のみ |
| 出品一覧や自分の受取待ちの確認 | Public・Life・Resource |
| 購入（取引開始後） | Public・Life・Resource |

出品するときは Public でアイテムを 1 スタック単位で預け、価格を正の整数で指定します。出品を取り消した場合も、Public でアイテムを受け取ってください。

Lobby での売買は練習です。実際の所持品や残高は変わりません。

## 取引開始後の買い方と受け取り方

1. `/market` で商品を選び、アイテム・価格・受取先を確認します。
2. [財布](../play/economy.md)の残高を確認して購入を確定します。残高が足りないときは、先に ATM でお金を引き出してください。
3. `/market receipts` で受取待ちを確認します。Public に移動し、所持品に空きを作って `/market receive` で受け取ります。

操作中に接続が切れたら、再購入する前に受取待ちを確認してください。残高が減ったのに商品を受け取れない場合は、注文日時、商品名、表示されている場合は注文番号も控えて[不具合を報告](https://portal.ayuserver.net/support)してください。
