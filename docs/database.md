# 飲食店検索・比較・投票サービス DB設計書

- ステータス: **承認済み（2026-12-01 DB設計完了）**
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
| | 決定した店舗 | `poll_decisions` |
| | 作成回数の制限用の記録（IPの**ハッシュ**、日時） | `poll_creation_logs` |
| | 利用計測（種類、日時） | `usage_events` |
| **一時的に保持（ブラウザ）** | 候補の選択、検索条件・結果、投票の入力途中、作成完了の目印 | `localStorage`／`sessionStorage`（architecture.md 9章） |
| | 回答者トークン、この端末で作成した管理トークン（最大10件） | HttpOnly Cookie（JavaScriptから読めない。DBにはハッシュのみ） |
| **一時的に保持（サーバー）** | エリア・ジャンル・予算のマスタ | Next.jsのキャッシュ（最大24時間）。DBには保存しない |
| **外部APIから都度取得** | 店名、写真、ジャンル、予算、最寄駅、住所、禁煙、ランチ、コース、営業時間、定休日、席数、個室・飲み放題、掲載ページURL | 表示のたびにホットペッパーAPIから取得。**DBには保存しない**（規約: tech-stack.md T1） |
| **他のデータから算出** | 回答人数、店ごとの票数、時間帯の集計、参加できない可能性がある人数、同票、夜営業の判定、期限切れ（`expires_at` と現在時刻） | 取得時に計算（保存しない） |
| **保存しない** | 管理トークン・回答者トークンの元の値、生のIPアドレス、検索履歴、共有文、電話番号（APIにない） | — |

## 2. テーブル構成とER図 ✅

| テーブル | 目的 | 1行の単位 |
|---|---|---|
| `polls` | 投票ページ本体（公開ID・管理トークンのハッシュ・受付状態・期限） | 投票ページ1件 |
| `poll_candidates` | 候補店舗（2〜5件） | 候補1店 |
| `answers` | 参加者の回答 | 参加者1人 |
| `poll_decisions` | 決定した店舗（決定前は行なし、決め直しは更新） | 投票ページ1件につき0〜1行 |
| `poll_creation_logs` | 作成回数の制限（1時間20件）の判定 | 作成1回 |
| `usage_events` | 成功指標の計測 | イベント1件 |

### `poll_decisions` を追加した理由（✅ ユーザー承認済み）
当初の構成では「決定した店舗ID」を `polls` の列にする予定だった。詳細設計の結果、次の理由で**別テーブルに分ける**ことを提案する。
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

## 3. テーブル定義 ✅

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

- **ニックネームの正規化** ✅: Unicode正規化（NFKC）→前後の空白除去→連続する空白を1つに→英字を小文字化。例: 「Ｔａｒｏ」「taro 」は同じ名前とみなす。ひらがなとカタカナは区別する。

### 3.5 `poll_decisions`（決定した店舗）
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

## 4. リレーションと削除方針 ✅

| 親 | 子 | 関係 | 外部キー | 親の削除時 |
|---|---|---|---|---|
| `polls` | `poll_candidates` | 1対多（2〜5） | `poll_id` | CASCADE |
| `polls` | `answers` | 1対多（0〜30） | `poll_id` | CASCADE |
| `polls` | `poll_decisions` | 1対0..1 | `poll_id` | CASCADE |
| `poll_candidates` | `answers` | 1対多 | （`poll_id`, `shop_id`） | CASCADE（候補は投票ページと一緒にしか削除されない） |
| `poll_candidates` | `poll_decisions` | 1対0..1 | （`poll_id`, `shop_id`） | CASCADE（同上） |

- 多対多の関係はなく、中間テーブルは不要（`poll_candidates` は店舗が外部APIにあるため、投票ページに属する子テーブルとして扱う）。
- 投票ページを削除すると、候補・回答・決定がまとめて削除される（90日削除）。

## 5. インデックス ✅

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

## 6. 整合性の保証 ✅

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

## 7. 利用者識別・アクセス制御 ✅

仕組みは [README](../README.md#ログインなしで誰が何をできるかを見分ける仕組み)・[architecture.md 3章](./architecture.md) を参照。DB上の対応は次のとおり。

| 対象 | DB上のデータ | ポイント |
|---|---|---|
| 公開用の投票ID | `polls.id` | URLに含まれる。推測不能な値のため、主キーとして公開してよい |
| 幹事の権限 | `polls.admin_token_hash` | 元のトークンは保存しない。管理URLのトークンをハッシュ化して一致検索 |
| 参加者の識別 | `answers.voter_token_hash` | 元のトークンは保存しない。Cookieのトークンをハッシュ化して照合 |
| 投票者と投票内容 | `answers` の同じ行 | 幹事向けの取得でも、名前と選択内容を組で返さない（architecture.md D4） |
| 作成者 | 保存しない | `poll_creation_logs` は投票ページと結び付けない |

- **ハッシュの方式**: トークンは256bitのランダム値のため、ソルトなしのSHA-256で十分（総当たり不可能）。IPは値の種類が少なく推測できるため、秘密値付きのHMAC-SHA256にする。
- **公開用データに機密情報を含めない**: 参加者向けの取得では `admin_token_hash`・`voter_token_hash`（本人以外）・他人の `nickname` を選択しない（取得する列を明示する）。
- **RLS（行レベルセキュリティ）は使わない**: DBへ接続するのはサーバー（Next.js）だけで、ブラウザからDBへ直接アクセスする経路（NeonのData API等）を使わないため。接続文字列はサーバーの環境変数のみに保存する。権限確認はサーバー側に集約する（architecture.md 3.1）。

## 8. 外部API（ホットペッパー）から取得したデータの扱い ✅

| 項目 | 方針 |
|---|---|
| 保存してよいもの | **店舗ID**（`poll_candidates.shop_id`・`answers.shop_id`・`poll_decisions.shop_id`）のみ |
| 保存しないもの | 店名・写真URL・予算・営業時間・住所など、店舗ID以外のすべて（規約の複製保存の禁止・更新義務。tech-stack.md T1） |
| 再取得 | 投票ページ・管理ページの表示ごとに、店舗IDで一括取得（最大5件を1回。architecture.md 4.2） |
| キャッシュ | 店舗情報はキャッシュしない。マスタのみNext.jsのキャッシュで最大24時間（DBには保存しない） |
| 店舗が掲載終了・削除された場合 | APIから返らない店舗は「取得できないお店」と表示（SP3・SP6・SP7）。DBの行は残し、投票・集計はそのまま有効 |
| 店舗情報が変わった場合 | 都度取得のため常に最新が表示される（集計は店舗IDで行うため影響なし） |
| 投票ページの表示に必要なDBのデータ | 投票ID・タイトル・状態・期限・候補の店舗IDと表示順・回答人数・（決定済みなら）決定店舗ID・本人の回答 |

## 9. 投票結果の集計 ✅
- **都度集計**する（集計済みの値は保存しない）。1投票あたり最大30行のため、`answers` を投票IDで取得して `GROUP BY`（または取得後に純粋関数で集計）すれば十分速い。
- 投票の変更は `answers` の行を更新するだけで、集計に自動的に反映される（二重計上・集計値のずれが起きない）。取り消しは機能なし。
- 同時投票の整合性は6章の行ロックとUNIQUE制約で保証する。

## 10. データのライフサイクル ✅

| データ | 作成 | 更新 | 削除 |
|---|---|---|---|
| `polls` | 作成時 | 締切・再開時（`status`、`updated_at`） | 期限切れ後、日次の削除処理で物理削除 |
| `poll_candidates` | 作成時（同じトランザクション） | しない | `polls` と一緒に削除 |
| `answers` | 初回投票時 | 投票変更時（時間帯・店舗、`updated_at`） | `polls` と一緒に削除（個別の削除なし） |
| `poll_decisions` | 決定時 | 決め直し時（`shop_id`、`decided_at`） | `polls` と一緒に削除 |
| `poll_creation_logs` | 作成時 | しない | 作成から1時間を過ぎたものを日次で削除 |
| `usage_events` | 作成・新規回答・決定時 | しない | 削除しない（個人情報を含まないため） |

- **日時**: すべて `timestamptz` でUTC保存。画面では日本時間（Asia/Tokyo）で表示する。
- **有効期限**: `expires_at` ＝作成日時＋90日。期限を過ぎた投票ページは、削除前でも**読み取り時に存在しない扱い**（`expires_at > now()` を条件に取得）。
- **論理削除は使わない**: 復元の要件がなく、個人情報（ニックネーム）を残さないため物理削除とする。
- **個人情報の保存期間**: ニックネームは最長90日（＋日次削除までの最大1日）。IPのハッシュは最長約1日。

## 11. マイグレーション・テストデータ管理 ✅
- スキーマは `prisma/schema.prisma` で管理し、変更はPrisma Migrateのマイグレーションファイルとしてリポジトリに保存する。
- Prismaで表現できない**CHECK制約は、生成されたマイグレーションファイルにSQLを追記**する（Prismaのマイグレーションの編集機能）。追記したことはファイル内にコメントで残す。
- 環境ごとの適用: ローカル＝`prisma migrate dev`（Docker）、CI＝`prisma migrate deploy`（サービスコンテナ）、プレビュー／本番＝Vercelのビルド時に `prisma migrate deploy`（Neonの開発用／本番ブランチ）。本番DBに手作業でスキーマ変更をしない。
- シードデータ: 開発用に**架空の**投票ページ・回答を作るスクリプトのみ用意する（店舗IDも架空。モードの固定データと対応させる）。本番には投入しない。
- テストデータ: 結合テストはテストごとに必要なデータを作成し、テスト前後に全テーブルを空にする。本番・プレビューのDBは使わない（architecture.md 12章）。

## 12. 主要な設計判断とその理由

| # | 判断 | 理由 |
|---|---|---|
| DB1 | 参加者と投票内容を `answers` 1テーブルにまとめる | 1人1票で常に1対1。分けても結合が増えるだけ |
| DB2 | 公開用の投票IDを `polls` の主キーにする | 推測不能な値で公開して問題ない。内部IDとの変換が不要 |
| DB3 | 候補の主キーを（投票ID・店舗ID）にし、回答・決定から複合FKで参照 | 存在しない候補・他の投票の候補への投票をDBで拒否できる |
| DB4 | 決定を `poll_decisions` に分離し、状態は受付中／締切の2値 | 決定店が候補であることをPrismaの標準機能でDB保証。決定済みなのに店がない状態が起きない |
| DB5 | 店舗情報は保存せず店舗IDのみ | 規約（複製保存の禁止・更新義務） |
| DB6 | トークンはSHA-256、IPはHMAC-SHA256で保存 | DB漏えい時に管理URL・回答者・IPを復元させない |
| DB7 | 回答上限・状態の確認は投票ページの行ロック内で行う | 行をまたぐルールはCHECK制約で表現できないため。同時投票でも整合性を保つ |
| DB8 | 集計値は保存せず都度集計 | 最大30行で十分速く、ずれが起きない |
| DB9 | 物理削除のみ、`usage_events` は投票ページと結び付けない | 個人情報を90日で確実に消しつつ、指標は残す |
| DB10 | RLSを使わない | DBへの接続はサーバーのみで、権限確認はサーバーに集約済み |

## 12.5 環境ごとのDBとNeonのブランチ（#3 で確定）

| 環境 | DB | 備考 |
|---|---|---|
| ローカル開発 | docker compose の PostgreSQL 17（DB `shop`） | `.env.local` の `DATABASE_URL` |
| 結合テスト（ローカル・CI） | PostgreSQL 17（DB `shop_test`） | テストごとに全テーブルを空にする。Neonに対しては `ALLOW_NEON_INTEGRATION_TEST=1` の場合のみ実行可 |
| プレビュー | Neon のブランチ `develop` | Vercel連携後に設定 |
| 本番 | Neon のブランチ `main` | #25で設定 |

- **Neonの「ブランチ」はDBの中身を分ける仕組みで、Gitのブランチとは別物**。Gitは `main`＋作業ブランチの運用で、`develop` ブランチは作らない。
- 接続方式は `src/server/db.ts` が接続文字列のホスト名（`*.neon.tech`）で自動的に切り替える（Neon: WebSocket方式、それ以外: 通常のPostgreSQLドライバ）。

## 13. 設計上の制約・リスク
| # | 内容 | 対応 |
|---|---|---|
| ⚠ R1 | 候補数（2〜5）・回答上限（30）・状態遷移はDB制約で表現できない | アプリのトランザクション＋結合テストで保証（architecture.md 12章） |
| R2（解消） | 行ロックのためNeonアダプターをWebSocket方式で使う必要がある | ✅ **2026-12-02 確認済み**: 手動ワークフロー `neon-check`（[実行記録](https://github.com/shima-engineer/shop-comparison/actions/runs/46823288209)）で、Neonの `develop` ブランチ（接続プーラー経由）にマイグレーションを適用し、結合テスト25件（行ロック2件を含む）がすべて成功。対話型トランザクションと `SELECT … FOR UPDATE` がWebSocket方式で動作することを確認した |
| ⚠ R3 | CHECK制約は手書きSQLのため、Prismaのスキーマからは見えない | マイグレーションファイルにコメントを残し、結合テストで制約違反を確認する |
| R4 | ホットペッパーの店舗IDの形式が変わる可能性 | 長さのCHECKは1〜20文字と緩めにする |
| R5 | `usage_events` は削除しないため件数が増え続ける | 想定規模では数千行/年で容量への影響は無視できる |
| R6 | Neonのプロジェクトがシンガポール（`ap-southeast-1`）に作成されている（当初の想定は東京） | Vercelの関数の実行リージョンをNeonと同じ地域にそろえないと、1回のDBアクセスごとに往復の遅延が大きくなる。#25（本番公開）までに、関数リージョンの設定かNeonの作り直しを決める |

## 未決定事項

実装に影響する重大な未決定事項はない。

| 項目 | 決定タイミング |
|---|---|
| Prismaのメジャーバージョン（7／8）に応じた複合FK・列挙型・`timestamptz` の書き方の確認 | 開発環境構築時 |
| Neonアダプター（WebSocket方式）での対話型トランザクション・行ロックの動作確認（R2） | 開発環境構築時 |

## 完了条件

- [x] 永続化が必要なデータが洗い出されている（1章）
- [x] テーブル構成が決まっている（2章）
- [x] ER図が作成されている（2章）
- [x] 各テーブルのカラム・データ型が決まっている（3章）
- [x] 主キー・外部キー・各種制約が決まっている（3章・4章）
- [x] 必要なインデックスが決まっている（5章）
- [x] データの整合性を保証する方法が決まっている（6章）
- [x] 重複投票への対策が決まっている（6章・7章）
- [x] 幹事の管理権限に関するデータ設計が決まっている（3.2・7章）
- [x] 外部APIの利用規約に沿ったデータ設計になっている（8章）
- [x] 投票結果の集計方法が決まっている（9章）
- [x] データの削除・有効期限の扱いが決まっている（10章）
- [x] マイグレーション・テストデータ管理方針が決まっている（11章）
- [x] 既存の成果物との矛盾がない（`poll_decisions` の追加は承認済みで基本設計書に注記）
- [x] 実装に影響する重大な未決定事項が解消されている
- [x] docs/database.md が作成されている
- [x] ユーザーがDB設計書をレビューし、承認している（2026-12-01）
