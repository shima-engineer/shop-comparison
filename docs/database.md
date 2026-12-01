# 飲食店検索・比較・投票サービス DB設計書

- ステータス: **ドラフト（テーブル構成の合意待ち）**
- 前提文書（いずれも承認済み）: [requirements.md](./requirements.md) / [specifications.md](./specifications.md) / [tech-stack.md](./tech-stack.md) / [architecture.md](./architecture.md)（8章: データの種類・整合性の要求）/ [README](../README.md)
- DB: PostgreSQL（本番 Neon／開発・テスト Docker）、ORM: Prisma
- 凡例: ✅ 決定 / 🟡 提案（未合意） / ❓ 未決定 / ⚠ 設計上の制約

## 0. DB設計方針 ✅
- 整合性は**可能な限りDBの制約（主キー・外部キー・UNIQUE・CHECK）で保証**し、行をまたぐルール（候補数・回答上限・状態遷移）はアプリのトランザクションで保証する。
- 店舗情報は保存せず、ホットペッパーの店舗IDのみ保存する（規約: tech-stack.md T1）。
- トークン・IPは元の値を保存せず、ハッシュのみ保存する（architecture.md 3章）。
- 論理削除は使わず、期限切れは物理削除する。
- Prismaの標準機能で表現し、表現できないCHECK制約のみマイグレーションに手書きのSQLを追加する。

## 1. 保存するデータの整理 ✅

| 区分 | データ | 保存先・扱い |
|---|---|---|
| **DBに永続化** | 投票ページ（タイトル、参加予定人数、状態、決定した店舗ID、有効期限） | `polls` |
| | 管理権限（管理トークンの**ハッシュ**） | `polls` の1カラム（投票ページと1対1のため別テーブルにしない） |
| | 候補店舗（店舗IDと表示順のみ） | `poll_candidates` |
| | 投票参加者と投票内容（ニックネーム、時間帯、選んだ店舗、回答者トークンの**ハッシュ**） | `answers`（1人1票のため参加者と投票内容を1行にまとめる） |
| | 決定した店舗 | 🟡 `poll_decisions`（2章の論点） |
| | 作成回数の制限用の記録（IPの**ハッシュ**、日時） | `poll_creation_logs` |
| | 利用計測（種類、日時） | `usage_events` |
| **一時的に保持（ブラウザ）** | 候補の選択、検索条件・結果、投票の入力途中、作成完了情報、最近作った投票 | `localStorage`／`sessionStorage`（architecture.md 9章） |
| **一時的に保持（サーバー）** | エリア・ジャンル・予算のマスタ | Next.jsのキャッシュ（最大24時間）。DBには保存しない |
| **外部APIから都度取得** | 店名、写真、ジャンル、予算、最寄駅、住所、禁煙、ランチ、コース、営業時間、定休日、席数、個室・飲み放題、掲載ページURL | 表示のたびにホットペッパーAPIから取得。**DBには保存しない**（規約: tech-stack.md T1） |
| **他のデータから算出** | 回答人数、店ごとの票数、時間帯の集計、参加できない可能性がある人数、同票、夜営業の判定、期限切れ（`expires_at` と現在時刻） | 取得時に計算（保存しない） |
| **保存しない** | 管理トークン・回答者トークンの元の値、生のIPアドレス、検索履歴、共有文、電話番号（APIにない） | — |

## 2. テーブル構成とER図

| テーブル | 目的 | 1行の単位 |
|---|---|---|
| `polls` | 投票ページ本体（公開ID・管理トークンのハッシュ・受付状態・期限） | 投票ページ1件 |
| `poll_candidates` | 候補店舗（2〜5件） | 候補1店 |
| `answers` | 参加者の回答 | 参加者1人 |
| `poll_decisions` | 🟡 決定した店舗（決定前は行なし、決め直しは更新） | 投票ページ1件につき0〜1行 |
| `poll_creation_logs` | 作成回数の制限（1時間20件）の判定 | 作成1回 |
| `usage_events` | 成功指標の計測 | イベント1件 |

### 🟡 テーブル追加の提案: `poll_decisions`
承認済みの構成では「決定した店舗ID」を `polls` の列にする予定だった。詳細設計の結果、次の理由で**別テーブルに分ける**ことを提案する。
- 「決定した店はその投票の候補であること」をDBで保証するには、（投票ID・店舗ID）の組で候補を参照する外部キーが必要。`polls` の任意の列にすると、Prismaでは「投票ID（必須）＋決定店舗ID（任意）」の組を参照する関係を定義できない（関係の列に必須と任意が混在できないため）。
- 別テーブルなら全列が必須になり、Prismaの標準機能だけで外部キーを張れる。決定前は行がないため「決定済みなのに店がない」状態も起きない。
- 影響: 「決定済み」の状態は `poll_decisions` の行の有無で判定する（`polls.status` は「受付中／締切」の2値になる）。機能仕様の状態（受付中・締切・決定済み）と画面の表示は変わらない。

```mermaid
erDiagram
  polls ||--|{ poll_candidates : "候補 2〜5件"
  polls ||--o{ answers : "回答 0〜30件"
  polls ||--o| poll_decisions : "決定 0〜1件"
  poll_candidates ||--o{ answers : "選ばれる（投票ID＋店舗IDで参照）"
  poll_candidates ||--o{ poll_decisions : "決定される（投票ID＋店舗IDで参照）"

  polls {
    text id PK "公開用の投票ID"
    text admin_token_hash UK
    text title
    int expected_participants "NULL可"
    PollStatus status "OPEN/CLOSED"
    timestamptz created_at
    timestamptz updated_at
    timestamptz expires_at
  }
  poll_candidates {
    text poll_id PK "FK"
    text shop_id PK
    smallint position
  }
  answers {
    int id PK
    text poll_id FK
    text shop_id FK
    text nickname
    text nickname_normalized
    TimeBand time_band
    text voter_token_hash
    timestamptz created_at
    timestamptz updated_at
  }
  poll_decisions {
    text poll_id PK "FK"
    text shop_id FK
    timestamptz decided_at
  }
  poll_creation_logs {
    int id PK
    text ip_hash
    timestamptz created_at
  }
  usage_events {
    int id PK
    UsageEventType type
    timestamptz occurred_at
  }
```

## 3. テーブル定義 🟡

共通: 日時はすべて `timestamptz`（UTCで保存し、画面では日本時間で表示）。文字数は `char_length`（文字単位）で判定する。

### 3.1 列挙型
| 型 | 値 | 対応する仕様 |
|---|---|---|
| `PollStatus` | `OPEN`（受付中）、`CLOSED`（締切） | SP7。決定済みは `poll_decisions` の行の有無で判定 |
| `TimeBand` | `LUNCH_ONLY`（昼しか行けない）、`PREFER_LUNCH`（昼がいい）、`EITHER`（どちらでもいい）、`PREFER_DINNER`（夜がいい）、`DINNER_ONLY`（夜しか行けない） | SP6 |
| `UsageEventType` | `POLL_CREATED`、`ANSWER_CREATED`、`POLL_DECIDED` | SP9・要件12章 |

### 3.2 `polls`（投票ページ）
| カラム | 型 | NULL | 既定値 | 制約 | 用途 |
|---|---|---|---|---|---|
| `id` | text | 不可 | アプリで生成 | **PK**、CHECK 22文字 | 公開用の投票ID（URL）。128bitのランダム値をbase64url化 |
| `admin_token_hash` | text | 不可 | — | **UNIQUE**、CHECK 64文字 | 管理トークンのSHA-256（16進） |
| `title` | text | 不可 | — | CHECK 1〜30文字 | タイトル（未入力時はアプリで「お店決めの投票」を設定） |
| `expected_participants` | integer | 可 | NULL | CHECK 2〜30 | 参加予定人数（任意） |
| `status` | PollStatus | 不可 | `OPEN` | — | 受付状態 |
| `created_at` | timestamptz | 不可 | `now()` | — | 作成日時 |
| `updated_at` | timestamptz | 不可 | `now()`（更新時はPrismaが設定） | — | 更新日時 |
| `expires_at` | timestamptz | 不可 | アプリで作成日時＋90日を設定 | CHECK `expires_at > created_at` | 有効期限 |

### 3.3 `poll_candidates`（候補店舗）
| カラム | 型 | NULL | 制約 | 用途 |
|---|---|---|---|---|
| `poll_id` | text | 不可 | **PK（複合）**、FK→`polls.id`（削除時CASCADE） | 投票ページ |
| `shop_id` | text | 不可 | **PK（複合）**、CHECK 1〜20文字 | ホットペッパーの店舗ID |
| `position` | smallint | 不可 | CHECK 1〜5、**UNIQUE（`poll_id`, `position`）** | 表示順（選択した順） |

- 主キー（`poll_id`, `shop_id`）で**同じ投票への同じ店舗の重複登録を防ぐ**。
- 候補数2〜5件はアプリで保証（作成時のみ登録し、以後は変更しない）。

### 3.4 `answers`（回答）
| カラム | 型 | NULL | 既定値 | 制約 | 用途 |
|---|---|---|---|---|---|
| `id` | integer | 不可 | 自動採番 | **PK** | 内部用（外部に出さない） |
| `poll_id` | text | 不可 | — | FK→`polls.id`（CASCADE） | 投票ページ |
| `shop_id` | text | 不可 | — | **複合FK（`poll_id`, `shop_id`）→`poll_candidates`**（CASCADE） | 選んだ店。**他の投票ページの候補・存在しない候補は登録できない** |
| `nickname` | text | 不可 | — | CHECK 1〜10文字 | 表示用のニックネーム |
| `nickname_normalized` | text | 不可 | — | **UNIQUE（`poll_id`, `nickname_normalized`）** | 重複判定用（下記の正規化後の値） |
| `time_band` | TimeBand | 不可 | — | — | 時間帯 |
| `voter_token_hash` | text | 不可 | — | **UNIQUE（`poll_id`, `voter_token_hash`）**、CHECK 64文字 | 回答者トークンのSHA-256（16進） |
| `created_at` | timestamptz | 不可 | `now()` | — | 回答日時 |
| `updated_at` | timestamptz | 不可 | `now()`（更新時はPrismaが設定） | — | 変更日時 |

- **ニックネームの正規化** 🟡: Unicode正規化（NFKC）→前後の空白除去→連続する空白を1つに→英字を小文字化。例: 「Ｔａｒｏ」「taro 」は同じ名前とみなす。ひらがなとカタカナは区別する。

### 3.5 `poll_decisions`（決定した店舗） 🟡
| カラム | 型 | NULL | 既定値 | 制約 | 用途 |
|---|---|---|---|---|---|
| `poll_id` | text | 不可 | — | **PK**、FK→`polls.id`（CASCADE） | 投票ページ（1件につき最大1行） |
| `shop_id` | text | 不可 | — | **複合FK（`poll_id`, `shop_id`）→`poll_candidates`**（CASCADE） | 決定した店。**候補以外は登録できない** |
| `decided_at` | timestamptz | 不可 | `now()` | — | 決定（決め直し）日時 |

### 3.6 `poll_creation_logs`（作成回数の記録）
| カラム | 型 | NULL | 既定値 | 制約 | 用途 |
|---|---|---|---|---|---|
| `id` | integer | 不可 | 自動採番 | **PK** | 内部用 |
| `ip_hash` | text | 不可 | — | CHECK 64文字 | 秘密値付きハッシュ（HMAC-SHA256）。生のIPは保存しない |
| `created_at` | timestamptz | 不可 | `now()` | — | 作成日時 |

- `polls` とは関連付けない（どの投票ページを誰が作ったか分からないようにする）。

### 3.7 `usage_events`（利用計測）
| カラム | 型 | NULL | 既定値 | 制約 | 用途 |
|---|---|---|---|---|---|
| `id` | integer | 不可 | 自動採番 | **PK** | 内部用 |
| `type` | UsageEventType | 不可 | — | — | 作成・回答（新規のみ）・決定 |
| `occurred_at` | timestamptz | 不可 | `now()` | — | 発生日時 |

- 投票ページ・個人を特定する情報は持たない（投票ページ削除後も残す）。回答率などの投票ページ単位の指標は、`polls`・`answers` が残っている90日以内に算出する。

## 4. リレーションと削除方針

| 親 | 子 | 関係 | 外部キー | 親の削除時 |
|---|---|---|---|---|
| `polls` | `poll_candidates` | 1対多（2〜5） | `poll_id` | CASCADE |
| `polls` | `answers` | 1対多（0〜30） | `poll_id` | CASCADE |
| `polls` | `poll_decisions` | 1対0..1 | `poll_id` | CASCADE |
| `poll_candidates` | `answers` | 1対多 | （`poll_id`, `shop_id`） | CASCADE（候補は投票ページと一緒にしか削除されない） |
| `poll_candidates` | `poll_decisions` | 1対0..1 | （`poll_id`, `shop_id`） | CASCADE（同上） |

- 多対多の関係はなく、中間テーブルは不要（`poll_candidates` は店舗が外部APIにあるため、投票ページに属する子テーブルとして扱う）。
- 投票ページを削除すると、候補・回答・決定がまとめて削除される（90日削除）。

## 5. インデックス

| テーブル | インデックス | 用途 | 採用理由 |
|---|---|---|---|
| `polls` | PK（`id`） | 共有URLからの取得 | 主キーで自動作成 |
| `polls` | UNIQUE（`admin_token_hash`） | 管理URLからの取得 | 一意性の保証と検索を兼ねる |
| `polls` | （`expires_at`） | 90日削除の対象抽出 | 日次の削除で全件走査を避ける（件数が少ないうちは効果は小さいが、コストも小さい） |
| `poll_candidates` | PK（`poll_id`, `shop_id`） | 投票ページの候補取得、FKの参照先 | 主キーで自動作成。`poll_id` 先頭のため投票ページ単位の取得にも使える |
| `poll_candidates` | UNIQUE（`poll_id`, `position`） | 表示順の重複防止 | 制約のため |
| `answers` | UNIQUE（`poll_id`, `nickname_normalized`） | 名前の重複防止、回答人数・集計・回答者名一覧の取得 | `poll_id` 先頭のため投票ページ単位の取得を兼ねる |
| `answers` | UNIQUE（`poll_id`, `voter_token_hash`） | 本人の回答の取得（変更時） | 一意性の保証と検索を兼ねる |
| `poll_decisions` | PK（`poll_id`） | 決定店の取得 | 主キーで自動作成 |
| `poll_creation_logs` | （`ip_hash`, `created_at`） | 1時間以内の作成回数の判定 | 作成のたびに実行されるため |

- 作成しないもの: `answers`（`poll_id`, `shop_id`）（店ごとの集計は最大30行のため不要）、`usage_events` のインデックス（月1回の集計のみ）。

## 6. 整合性の保証

| 観点 | DBの制約で保証 | アプリ（トランザクション）で保証 |
|---|---|---|
| 同じ投票への候補の重複 | PK（`poll_id`, `shop_id`） | — |
| 候補数2〜5件 | — | 作成時に検証し、候補と投票ページを同じトランザクションで登録 |
| 重複投票（同じブラウザ） | UNIQUE（`poll_id`, `voter_token_hash`） | 同じトークンなら更新として扱う |
| 名前の重複 | UNIQUE（`poll_id`, `nickname_normalized`） | 違反時は `NICKNAME_TAKEN` に変換 |
| 存在しない候補・他の投票の候補への投票 | 複合FK（`poll_id`, `shop_id`） | Zodで事前にも検証 |
| 決定店が候補以外 | 複合FK（`poll_decisions`） | 同上 |
| 締切後・期限切れの投票 | — | 下記の行ロック内で状態・期限を確認 |
| 回答30件の上限 | — | 下記の行ロック内で件数を確認 |
| 状態遷移（決定後は再開不可） | — | 締切・再開・決定の処理で行ロック内で確認 |
| 同時リクエストの競合 | UNIQUE制約 | 投票ページの行ロック（下記） |
| 複数テーブル更新の途中失敗 | — | 作成（`polls`＋`poll_candidates`＋`usage_events`）、決定（`poll_decisions`＋`polls`＋`usage_events`）は1トランザクション |
| 値の範囲（文字数・人数・順番） | CHECK制約 | Zodで事前にも検証 |
| 投票の取り消し | — | 機能なし（仕様SP6）。行の削除は90日削除のみ |

### トランザクション方針
- 投票（新規・変更）と、締切・再開・決定は、**最初に対象の投票ページの行を `SELECT … FOR UPDATE` でロック**し、その中で状態・期限・回答件数を確認してから更新する。同じ投票ページへの同時操作は順番に処理されるため、「29件のときに2人が同時に投票して31件になる」「締切と同時に投票が通る」ことを防ぐ。
- 名前の重複は、ロックに加えてUNIQUE制約でも防ぐ（二重の保証）。
- ⚠ Prismaの対話型トランザクションと行ロック（生SQL）を使うため、Neonアダプターは**WebSocket（Pool）方式**で接続する（HTTP方式は対話型トランザクションに対応しない）。開発開始時に動作確認する。

## 未決定事項
- `poll_decisions` の追加（2章）、ニックネームの正規化ルール（3.4）の合意
