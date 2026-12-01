# 飲食店検索・比較・投票サービス DB設計書

- ステータス: **ドラフト（テーブル構成の合意待ち）**
- 前提文書（いずれも承認済み）: [requirements.md](./requirements.md) / [specifications.md](./specifications.md) / [tech-stack.md](./tech-stack.md) / [architecture.md](./architecture.md)（8章: データの種類・整合性の要求）/ [README](../README.md)
- DB: PostgreSQL（本番 Neon／開発・テスト Docker）、ORM: Prisma
- 凡例: ✅ 決定 / 🟡 提案（未合意） / ❓ 未決定 / ⚠ 設計上の制約

## 1. 保存するデータの整理 🟡

| 区分 | データ | 保存先・扱い |
|---|---|---|
| **DBに永続化** | 投票ページ（タイトル、参加予定人数、状態、決定した店舗ID、有効期限） | `polls` |
| | 管理権限（管理トークンの**ハッシュ**） | `polls` の1カラム（投票ページと1対1のため別テーブルにしない） |
| | 候補店舗（店舗IDと表示順のみ） | `poll_candidates` |
| | 投票参加者と投票内容（ニックネーム、時間帯、選んだ店舗、回答者トークンの**ハッシュ**） | `answers`（1人1票のため参加者と投票内容を1行にまとめる） |
| | 作成回数の制限用の記録（IPの**ハッシュ**、日時） | `poll_creation_logs` |
| | 利用計測（種類、日時） | `usage_events` |
| **一時的に保持（ブラウザ）** | 候補の選択、検索条件・結果、投票の入力途中、作成完了情報、最近作った投票 | `localStorage`／`sessionStorage`（architecture.md 9章） |
| **一時的に保持（サーバー）** | エリア・ジャンル・予算のマスタ | Next.jsのキャッシュ（最大24時間）。DBには保存しない |
| **外部APIから都度取得** | 店名、写真、ジャンル、予算、最寄駅、住所、禁煙、ランチ、コース、営業時間、定休日、席数、個室・飲み放題、掲載ページURL | 表示のたびにホットペッパーAPIから取得。**DBには保存しない**（規約: tech-stack.md T1） |
| **他のデータから算出** | 回答人数、店ごとの票数、時間帯の集計、参加できない可能性がある人数、同票、夜営業の判定、期限切れ（`expires_at` と現在時刻） | 取得時に計算（保存しない） |
| **保存しない** | 管理トークン・回答者トークンの元の値、生のIPアドレス、検索履歴、共有文、電話番号（APIにない） | — |

## 2. テーブル構成 🟡

| テーブル | 目的 | 1行の単位 | 主な関係 |
|---|---|---|---|
| `polls` | 投票ページ本体（公開ID・管理トークンのハッシュ・状態・期限） | 投票ページ1件 | — |
| `poll_candidates` | 投票ページの候補店舗（2〜5件） | 候補1店 | `polls` 1対多 |
| `answers` | 参加者の回答（ニックネーム・時間帯・選んだ店） | 参加者1人 | `polls` 1対多、`poll_candidates` 1対多 |
| `poll_creation_logs` | 作成回数の制限（1時間20件）の判定 | 作成1回 | 独立（個人特定につながる結合をしない） |
| `usage_events` | 成功指標の計測（作成・回答・決定） | イベント1件 | 独立（投票ページ削除後も残す） |

```mermaid
erDiagram
  polls ||--|{ poll_candidates : "候補 2〜5件"
  polls ||--o{ answers : "回答 0〜30件"
  poll_candidates ||--o{ answers : "選ばれる"
  poll_candidates |o--o| polls : "決定した店（任意）"

  polls {
    text id PK "公開用の投票ID"
    text admin_token_hash UK "管理トークンのハッシュ"
    text title
    int expected_participants "任意"
    text status "受付中/締切/決定済み"
    text decided_shop_id "任意・候補に含まれること"
    timestamptz created_at
    timestamptz updated_at
    timestamptz expires_at
  }
  poll_candidates {
    text poll_id PK,FK
    text shop_id PK "ホットペッパーの店舗ID"
    int position
  }
  answers {
    bigint id PK
    text poll_id FK
    text shop_id FK "poll_idと組で候補を参照"
    text nickname
    text nickname_normalized
    text time_band
    text voter_token_hash UK
    timestamptz created_at
    timestamptz updated_at
  }
  poll_creation_logs {
    bigint id PK
    text ip_hash
    timestamptz created_at
  }
  usage_events {
    bigint id PK
    text type
    timestamptz occurred_at
  }
```

## 未決定事項
- テーブル構成の合意（2章）
