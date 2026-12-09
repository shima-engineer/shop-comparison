# CLAUDE.md

複数人の食事のお店決め（条件検索 → 候補選択 → LINE共有 → ログイン不要の投票 → 決定）を行うWebサービス。個人開発・1ヶ月でMVPを公開し、ポートフォリオとして使う。

## 1. 設計書（詳細は転載しない。作業前に該当箇所を読む）

| 文書 | 内容 | 主に読む場面 |
|---|---|---|
| `docs/requirements.md` | 要件・MVP範囲（11章）・非機能要件 | 範囲の判断 |
| `docs/specifications.md` | 機能仕様 SP1〜SP9、受け入れ条件（AC） | **すべての実装・テスト** |
| `docs/screen-design.md`・`docs/wireframes/` | 画面 SC-01〜07・M-01〜02 | 画面の実装 |
| `docs/tech-stack.md` | 採用技術、ホットペッパーAPIの規約（T1） | ライブラリ・外部API |
| `docs/architecture.md` | 構成・ディレクトリ・ルーティング・サーバー処理・セキュリティ・テスト方針 | **すべての実装** |
| `docs/database.md` | テーブル・制約・トランザクション | DB・データ取得 |
| `README.md` | ログイン不要の仕組み（3種類のトークン） | 権限・トークン |

技術: Next.js（App Router）/ TypeScript / Tailwind CSS / shadcn/ui / React Hook Form / Zod / Prisma / PostgreSQL（Neon）/ Vercel / Vitest / React Testing Library / Playwright / pnpm / Node.js 24

### 開発コマンド（pnpm・Node.js 24）
| コマンド | 内容 |
|---|---|
| `pnpm dev` | 開発サーバー（http://localhost:3000） |
| `pnpm build` | 本番ビルド |
| `pnpm lint` / `pnpm format` / `pnpm format:check` | ESLint／Prettierで整形／整形の確認 |
| `pnpm typecheck` | ルートの型を生成して型チェック（`next typegen && tsc --noEmit`） |
| `pnpm test` / `pnpm test:watch` | Vitest（単体・コンポーネント） |
| `pnpm test:integration` | Vitest（結合。テスト用DB `shop_test` を毎回空にする。`INTEGRATION_DATABASE_URL` で接続先を変更可） |
| `pnpm db:migrate` / `pnpm db:deploy` / `pnpm db:generate` | マイグレーションの作成・適用（開発）／適用のみ／Prismaクライアントの生成 |
| `docker compose up -d` | ローカルのPostgreSQL（`shop`・`shop_test`）を起動 |
| `pnpm test:e2e` | Playwright（`tests/e2e/`、スマホ表示）。手元のブラウザの版が合わない場合は `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` で実行ファイルを指定 |

完了報告の前に `pnpm format:check && pnpm lint && pnpm typecheck && pnpm test` を実行する（DBを扱った場合は `pnpm test:integration`、画面を変えた場合は `pnpm test:e2e` も）。

## 2. 開発方針
- 設計書が正。仕様・設計を独自に変更・拡張しない。設計書にないものを作らない。
- シンプルさ優先。過剰な抽象化・先回りの共通化・不要なリファクタリングをしない。
- 既存の実装パターンに合わせる。迷ったら似た既存コードを探してから書く。
- Next.js（16.4）のAPIを使うときは、学習済みの知識に頼らず `node_modules/next/dist/docs/` の該当ガイドを確認する（`AGENTS.md`）。
- 不明点・矛盾・仮定は、推測で埋めずに質問するか、報告に明記する。

## 3. 作業フロー（1 Issue ＝ 1ブランチ ＝ 1 PR）
1. Issue（目的・参照設計書・受け入れ条件・対象外）と関連する設計書を読む（`gh api repos/{owner}/{repo}/issues/{n}`）。
2. 既存コードと影響範囲を調べる。
3. **実装方針と変更予定のファイルを短く提示し、承認を待つ。**
4. 承認後に実装する（Issueの範囲内のみ）。
5. セルフレビュー（8章）→ テスト・型チェック・Lintを実行（7章）。
6. 完了報告（10章）→ ユーザーのレビュー。
- 中断・セッション終了時は、Issueに引き継ぎコメント（やったこと／次にやること／判断したこと／未解決）を残す。再開時はIssueとコメントを先に読む。

## 4. 人間の承認が必要な操作

**着手前に止めて承認を求める:**
- 仕様・設計書と異なる振る舞い、設計書にない機能・画面・テーブル・カラムの追加
- DBスキーマ（`prisma/schema.prisma`・マイグレーション）の変更
- ライブラリの追加・削除・メジャー更新
- 共通部分（`src/server/`・`src/lib/`・`src/components/ui/`）の変更、新しい共通化
- セキュリティに関わる変更（トークン・Cookie・権限確認・HTTPヘッダー・環境変数）
- 設定ファイル（`tsconfig`・ESLint・Prettier・`next.config`・`vercel.json`・CI）の変更
- ファイル・テストの削除、テストのスキップ、テストの期待値の変更
- Issueの範囲外の変更

**自律的に進めてよい（完了報告で伝える）:** Issueの範囲内で設計書どおりの実装、テストの追加、同じIssue内で出た型エラー・Lint・テスト失敗の修正（原因を調べてから）。

**Git:** Issueの実装方針が承認されたら、その作業ブランチへのコミット・プッシュ・下書きPRの作成までは許可済みとみなす。**マージ、`main` への操作、ブランチの削除、本番環境（Vercel・Neon本番ブランチ）の操作・データ変更は、毎回明示的な許可が必要。**

## 5. コーディング規約
- **言語**: 識別子は英語。コメント・コミット・Issue・PRは日本語。コメントは「なぜ」だけを書く（処理の説明・コメントアウトしたコードは残さない）。`TODO` には Issue 番号を付ける。
- **ファイル名**（Next.js・Reactの一般的な慣習に従う）:
  - コンポーネントのファイルは PascalCase（`ShopCard.tsx`）、それ以外（関数・フック・スキーマ等）は camelCase（`judgeNightOpen.ts`・`useCandidates.ts`）。テストは対象と同名（`ShopCard.test.tsx`）。
  - Next.js の予約ファイル（`page.tsx`・`layout.tsx`・`loading.tsx`・`error.tsx`・`not-found.tsx`・`route.ts`）と、機能ディレクトリ内の決まった名前（`actions.ts`・`queries.ts`・`schema.ts`）はそのまま使う。
  - ディレクトリ名は小文字（複数語は kebab-case。URLになる `src/app/` 配下も同じ）。動的ルートは `[pollId]` の形。
  - shadcn/ui が生成するファイル（`src/components/ui/`）は生成された名前のまま変更しない。
- **命名**: コンポーネント・型は PascalCase。変数・関数は camelCase。フックは `useXxx`。真偽値は `is`/`has`/`can`。Server Actions は動詞（`createPoll`・`submitVote`）、データ取得は `getXxx`。
- **export**: 名前付き export。default export は Next.js が要求するファイル（`page`・`layout` 等）のみ。
- **型**: TypeScript strict。`any` 禁止（外部入力は `unknown` → Zod で検証）。`as` による型の断定と非nullアサーション（`!`）は原則禁止。入力の型は Zod から `z.infer` で作る。ホットペッパーの型は `src/server/hotpepper/` の外に出さない（アプリ内は自前の店舗型）。
- **コンポーネント**: Server Components が基本。`'use client'` は操作が必要な末端だけ。1ファイル1コンポーネント。表示切替のための真偽値 props を増やさず、異なる部分は外から差し込む。
- **関数**: 業務ルール（判定・集計・文面生成）は `domain/` の副作用のない関数にする。1関数1責務。早期 return。
- **共通化**: 同じ処理が3か所で必要になるまで共通化しない。空のファイル・フォルダを作らない。
- **エラー**: Server Actions は例外を投げず `{ ok: true, data }` / `{ ok: false, error: { code, message, fieldErrors? } }` を返す。エラーコードは `architecture.md` 7章の8種類のみ。想定外の例外はサーバーでログに残し、画面には汎用メッセージのみ。例外を握りつぶさない。
- **バリデーション**: 機能ごとの `schema.ts`（Zod）を画面とサーバーで共用。サーバー側の検証が正で、すべての Server Action の入力を検証する。
- **非同期**: Promise は必ず `await` する（放置しない）。独立した処理は `Promise.all`。
- **整形**: ESLint・Prettier に従い、警告を残さない。

## 6. アーキテクチャの遵守（詳細は `architecture.md` 2・5・7・9章）
- `src/app/` はルーティングと画面の組み立てのみ。業務ロジック・DBアクセスを書かない。
- 機能は `src/features/<機能>/` にまとめ、中は `components/`・`actions.ts`・`queries.ts`・`domain/`・`schema.ts`・`hooks/`（カスタムフック）の名前で統一する。
- 機能間の直接参照は共有機能（`shop`・`poll`・`share`）への依存のみ。
- DB・ホットペッパーAPI・トークン処理は `src/server/`（`server-only`）からのみ行う。クライアントへは画面に必要な最小限のデータを用途別の型に詰め替えて渡す（DBの行をそのまま渡さない）。
- 参加者向けと幹事向けのデータ取得関数を分ける。参加者向けで票数・回答者名・ハッシュ値を取得しない。
- 状態管理ライブラリ・データ取得ライブラリを使わない。ブラウザ保存は秘密でない情報のみ（`architecture.md` 9章）。
- 店舗写真は `<img>`（`next/image` は使わない）。店舗情報はキャッシュしない（`no-store`）。マスタのみ24時間。

## 7. テスト（詳細は `architecture.md` 12章）
- テストは実装と同じPRに含める。`domain/` の関数には必ず単体テストを付ける。
- 配置: 単体・コンポーネントは対象の隣に `*.test.ts(x)`、結合は `tests/integration/`、E2Eは `tests/e2e/*.spec.ts`。
- テスト名に受け入れ条件の番号を入れる（例: `AC6-2 同じ名前は登録できない`）。正常系・異常系・境界値（候補2/5店、回答30件、30文字 等）を確認する。
- 同じことを複数のレベルで重複して検証しない（ロジックは単体、権限・DB整合性は結合、画面の流れはE2E）。
- ホットペッパーAPIは `HOTPEPPER_MODE=mock` の固定データを使う。固定データは**架空の店舗**で作る（実際のレスポンスを保存しない）。本番DB・本番APIキーをテストに使わない。
- 不具合修正は、再現するテストを先に書いてから直す。
- 仕様をテストに合わせて変えない。失敗するテストを無断で削除・スキップしない。
- **実行していないテストを成功と報告しない。** 実行したコマンドと結果をそのまま報告する。
- 同じエラーに場当たり的な修正を繰り返さない。2回直して解決しなければ、原因の仮説と調査結果を報告して相談する。

## 8. セルフレビュー（完了報告の前に必ず行う）
観点: 仕様・受け入れ条件との一致／設計書（基本設計・DB設計）との一致／本ファイルの規約／バグ・考慮漏れ（空・エラー・読み込み中の状態を含む）／セキュリティ（9章）／データの整合性／可読性／パフォーマンス／アクセシビリティ（ラベル・フォーカス）／エラー処理／テストの十分さ／不要なコード・無関係な変更の混入。
- 指摘は **[必須]**（直してから報告）と **[推奨]**（報告に記載のみ）に分ける。
- セキュリティに関わるPRでは `/security-review` も実行する。

## 9. セキュリティ
- APIキー・接続文字列・`CRON_SECRET`・`IP_HASH_SECRET` はコード・Git・ログ・チャットに含めない。`.env.local` はコミットしない（`.env.example` は値なし）。環境変数は `src/lib/env` で検証して `src/server/` からのみ使う。
- クライアントからの値はすべて信用しない。Zod で検証し、候補ID等は「その投票に属するか」まで確認する。
- 権限確認は必ずサーバー側で行う（管理トークン・回答者トークンをハッシュ化してDB照合。`README.md`）。トークンの元の値をDBに保存しない。管理トークンを `localStorage`/`sessionStorage`・ログに出さない。
- 回答の登録・締切・決定は投票ページの行ロック内で状態・期限・件数を確認する（`database.md` 6章）。
- ホットペッパーの規約: 店舗IDのみ保存、店舗情報をキャッシュしない、クレジット表示を改変しない、夜営業は「（目安）」付きの独自判定として表示（`tech-stack.md` T1）。
- 保存する個人情報はニックネームと回答のみ。ログにニックネーム・トークン・IPを出さない。

## 10. ドキュメントの管理
- 設計書と実装・Issueが矛盾したら、独自に判断して変更せず報告する。
- 仕様・設計の変更が承認されたら、同じPRで該当文書を更新し、冒頭の「変更履歴」に日付・内容・承認の旨を追記する。
- 本ファイルの変更もユーザーの承認を得てから行う。

## 11. 完了報告の書式
```
## 完了報告: #<Issue番号> <タイトル>
- 実装内容:
- 主な変更ファイル:
- 判断とその理由:
- 実行した確認: （コマンドと結果。例: pnpm test → 42 passed）
- セルフレビュー: [必須] 対応済みの内容 / [推奨] 未対応の提案
- 未確認事項・仮定:
- 残課題:
- 設計書への影響: （なし／あり: 内容）
```
