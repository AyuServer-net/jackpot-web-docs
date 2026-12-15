---
title: AyuServer 全体概要
sidebar_label: ネットワーク概要
sidebar_position: 1
---

# AyuServer 全体概要

**AyuServer** は、Minecraft Java Edition を中心に、生活系サーバー **JackPot**・共通アカウント基盤 **AyuServer ID（ASID）**・Web ポータル群・イベント・Discord コミュニティを組み合わせたネットワークです。

## Minecraft ネットワーク構成

接続とサーバー間の移動は **Proxy（BungeeCord）** が担当します。初めて接続すると Lobby でチュートリアルが始まります。

| サーバー | 役割 |
| --- | --- |
| **Lobby（ロビー）** | 採取・区画保護・売買の練習とロビー釣り。練習では実際の所持品や残高は変わりません。 |
| **Life（生活鯖）** | 家を建てて土地を保護し、生活の拠点を作る場所です。 |
| **Resource（資源鯖）** | 採掘・採集・探索・釣りに出かける場所です。 |
| **Public（公共施設）** | 常設の [Market](../jackpot/web/market.md) で出品・取消・アイテムの受取を行う場所です。 |
| **VeloCITY** | 準備中です。 |
| **JackPot RPG / Labyrinth** | 開発・検証を進めている新コンテンツです。テスト公開や参加案内が出た際に利用できます。 |

対象エディション・推奨環境は **Minecraft Java Edition 1.21.4** 基準です。サーバー接続時に推奨リソースパックのダウンロード確認が出た場合は、接続先が AyuServer であることを確認して許可してください。

## アカウントと Web 連携の仕組み

ゲーム内のアカウント（Minecraft UUID）と Web 上の共通アカウント（**AyuServer ID / ASID**）および Discord を結び付けることで、PlayerPortal で自分のプロフィールを確認したり、Hub でイベントの参加予定を記録したりできます。

- **まだ AyuServer ID を持っていない方**：[AyuServer ID 新規登録・連携ガイド](/docs/register-asid)
- **すでに AyuServer ID を持っている方**：[既存アカウントの連携・ログイン手順](/docs/login)
- **JackPot 生活鯖の詳しい遊び方**：[JackPot ガイド概要](../jackpot/overview.md)
