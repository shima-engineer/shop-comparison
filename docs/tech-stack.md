# 飲食店検索・比較・投票サービス 技術選定書

- ステータス: **承認済み（2026-12-01 技術選定完了）**
- 変更履歴: 2026-12-02 T3 管理トークンのブラウザ保存先をHttpOnly Cookieに変更（ユーザー承認）／2026-12-02 T3の照合方式の記述を基本設計・DB設計に合わせて修正（ハッシュ値によるDB検索。定数時間比較は `CRON_SECRET` に使用）／2026-12-23 T2 レビュー用のプレビュー環境に Render を追加（本番は Vercel のまま。ユーザー承認 #22）
- 前提文書: [requirements.md](./requirements.md) / [specifications.md](./specifications.md) / [screen-design.md](./screen-design.md) / [wireframes/](./wireframes/)（いずれも承認済み）
- 凡例: ✅ 決定 / 🟡 提案（未合意） / ❓ 未決定 / 🔬 技術検証待ち

## 0. 検討項目と順序

技術的リスクの高い順に検討する。

| 順 | 項目 | リスク | 主な論点 |
|---|---|---|---|
| T1 | 飲食店検索API | 高 | 取得項目（電話番号・住所・席数）、店舗ID一括取得、エリアマスタ、規約（保存・再表示・画像・クレジット）、制限、APIキー管理 |
| T2 | ホスティング・DB | 中〜高 | 無料枠の制限（休止・容量・実行時間）、90日削除の定期実行、0円運用 |
| T3 | ログイン不要の識別・権限 | 中 | トークン生成・保存方法（Cookie／localStorage）、サーバー側の権限判定、作成の連続実行制限、LINE内ブラウザとの互換性 |
| T4 | LINE共有・クリップボード | 中 | `line.me/R/share`、Clipboard API、Web Share API要否、LINE内ブラウザ・iOS/Android/PC |
| T5 | フロントエンド | 低 | Next.js（App Router）、TypeScript、Tailwind CSS、shadcn/ui、React Hook Form、Zod、状態管理 |
| T6 | バックエンド実装方式・DBアクセス | 低〜中 | Route Handlers／Server Actions、Prisma／Supabaseクライアント |
| T7 | 運用（環境変数・ログ・監視・CI/CD） | 低 | |
| T8 | テスト・開発環境 | 低 | Vitest、React Testing Library、Playwright、パッケージマネージャー、Linter/Formatter |
| T9 | 運用コスト試算 | — | T1〜T7の結果から算出 |

## T1. 飲食店検索API ✅

### 採用案: ホットペッパーグルメ Webサービス（グルメサーチAPI）
比較（Google Places API、食べログ等）と不採用理由は要件定義書9.1のとおり。評価・口コミはGoogleマップへのリンクで代替（要件F7）。

### 技術検証の結果（2026-12-01 実施）
- 方法: 検証スクリプト（`spikes/hotpepper/check.mjs`）を GitHub Actions（手動実行のワークフロー）で実行。APIキーはリポジトリのSecretから渡し、作業環境・チャットには渡していない。スクリプトとワークフローは検証後に削除済み（コミット `61d603a`・`20e6c76` の履歴で参照可能）。

| 確認項目 | 結果 | 仕様への影響 |
|---|---|---|
| 大エリア「東京」 | `Z011` | — |
| 東京の中エリア数 | **48件**（23区外を含む） | M-01は一覧のみで足り、検索欄は不要 |
| ジャンル／予算マスタ | 17件／17件 | SP1のとおり |
| 中エリア複数指定＋count=100 | 2エリアで3,727件ヒット、100件返却。応答約0.3秒 | SP1のとおり実現可能 |
| **電話番号（tel）** | **レスポンスに項目なし（0/100）** | SP8は「取得できない場合」の表示に確定 |
| 住所（address） | 100/100 | Googleマップリンク（SP2）に使用可 |
| 総席数（capacity） | 100/100 | 席数順（SP1）に使用可 |
| 禁煙（non_smoking） | 全面禁煙／一部禁煙／禁煙席なし | SP2のとおり |
| lunch／course | あり／なし | SP2のとおり（courseは97%が「あり」） |
| private_room／free_drink | 「あり」「なし」＋自由記述（例「あり ：2名～20名様の個室…」） | 先頭の「あり／なし」で判定する |
| 予算（budget） | code・name・average（例「ディナー3500円/ランチ1500円」） | SP2のとおり（name を表示） |
| 写真（photo.mobile.l 等） | 100/100 | SP2のとおり |
| 営業時間（open） | 自由記述。L.O.表記が括弧内に混在、「11:00～15:0017:00～23:00」のように区切りなしの連結、「翌3:30」表記あり | 夜営業判定は「括弧内を除去→`HH:MM～(翌)HH:MM` を抽出」で実装可能 |
| **店舗ID一括取得** | **5件・20件とも全件取得（約0.1秒）** | SP3・SP6・SP7の前提を満たす |
| 絞り込み | non_smoking・lunch・course・private_room・free_drink・budget すべて有効 | F5（個室・飲み放題）も実装可能 |
| 存在しないID | エラーなしで0件 | SP3・SP6の「取得できない店舗」として扱う |
| 数値の型 | results_returned 等が文字列で返る | 実装時に数値へ変換 |

### 利用規約・制限（2026-12-01 ユーザーが利用規約とご利用案内の全文を共有。出典 [R8]・[T-R9]）

| 規約の定め | 本サービスへの影響 | 判断 |
|---|---|---|
| 料金・登録: メールアドレスでアカウント登録しAPIキーを取得 | — | 無料で利用可 |
| **更新の義務**: 常に最新の情報を表示。キャッシュは個別規定がなければ**24時間以内に更新** | 店舗情報は表示時に都度取得（保存・キャッシュなし）。マスタは最大24時間キャッシュ | ✅ 適合 |
| **禁止行為**: 取得情報を「第三者のデータベースに複製保存」すること、許諾外の用途でのコンパイル・利用 | 自サービスのDBに保存するのは**店舗IDのみ**。店舗情報の内容は保存しない | ✅ 適合（保守的に運用） |
| **権利関係**: APIおよびリクルートの知的財産を「編集、加工、翻案その他の変更、再配信」することの禁止 | 夜営業の判定（○✕）、個室・飲み放題の「あり／なし」抽出、共有文への店名等の記載 | 🟡 グレー（下記） |
| 誤認混同・提携の印象を与える利用の禁止 | サービス名・画面でホットペッパーと誤認させない | ✅ 設計で配慮済み（SP9） |
| 提供元の表示義務、クレジットの除去・改変禁止。ご利用案内で画像形式（小・中）またはテキスト形式のHTMLを指定 | **テキスト形式**を全ページのフッターに改変せず表示（画像形式は画像URLがhttpで、httpsのページでは混在コンテンツになるため不採用） | ✅ 適合（SP9） |
| ご利用案内: 画像利用時は「画像提供：ホットペッパー グルメ」を明記 | 写真を表示する画面に表示（SP9）。画像の大きさ等の制限は記載なし | ✅ 適合 |
| ご利用案内: APIはバージョン別に管理され、構造が変わることがある | URLのバージョン（`v1`）を固定し、レスポンスはZodで検証して想定外の構造を検知 | ✅ 対応 |
| 提供停止・アクセス回数等の制限を予告なく設けられる | 回数上限の数値は規約にない | リスクTR1 |
| 利用規約: APIの利用・提供から収入を得ることは書面の承諾なしに不可。**ただし利用規約の一部を構成するご利用案内で「アフィリエイトにより収入を得ることは問題ありません」と明記**。飲食店から対価を得るビジネスでの利用、店舗情報の再販は禁止 | MVPは収入なし | ✅ 適合。将来アフィリエイトは可（Vercel Proへの移行が前提）。それ以外の収益化は書面承諾が必要 |
| 無保証・免責 | 情報の正確性は保証されない | SC-06で利用者に明示済み |

**グレーな点（加工の禁止）への対応方針 ✅**
- 夜営業の○✕は、**本サービス独自の判定**として「夜: ○（目安）」と表示し、詳細に判定の注記と元の営業時間の全文を表示する（✅ ユーザー承認、SP2に反映）。
- 個室・飲み放題は値の先頭（あり／なし）のみ表示し、付随する宣伝文は表示しない（内容を変えず省略するのみ）。
- 共有文に含める店舗情報は店名・ジャンル・予算・最寄駅に限る（掲載ページへの誘導として最小限）。
- 法的な解釈に確信が持てない場合は、提供元への問い合わせを検討する（本書の作成者は法律の専門家ではない）。

### APIキーの管理
- キーはURLのクエリに含める方式のため、**ブラウザから直接呼ばず、必ずサーバー側（Next.jsのサーバー処理）から呼ぶ**。キーはVercelの環境変数に保存し、リポジトリに含めない。
- 規約上、APIキーの不正使用による損害は利用者の責任となるため、漏えい時はただちに再発行する。

## T2. ホスティング・DB ✅（Vercel Hobby＋Neon Free）

### ホスティング
| 候補 | 費用 | 評価 |
|---|---|---|
| **Vercel Hobby（推奨）** | 0円。関数実行100万回/月、関数最大300秒、Cron（1日1回まで・指定時刻の1時間内で起動）[T-R3][T-R4] | Next.jsの開発元で設定がほぼ不要。**利用規約上、個人・非商用に限る**[T-R5]。本サービスは収益なしのポートフォリオのため該当。将来アフィリエイトを導入する場合はPro（有料）への移行が必要 |
| Cloudflare Workers / Netlify | 無料枠あり | Next.jsの全機能を使うには追加設定が必要で、学習コストに見合わない |

### データベース（PostgreSQL）
| 候補 | 無料枠 | 低アクセス時の挙動 | 評価 |
|---|---|---|---|
| Supabase Free | 500MB／プロジェクト、2プロジェクト [T-R1] | **1週間アクセスが少ないとプロジェクトが一時停止し、ダッシュボードから手動で再開が必要** [T-R2] | 経験あり。ただし本サービスは利用頻度が低く（要件12章）、停止中に参加者がURLを開くと使えない |
| **Neon Free（推奨）** | 1GB／プロジェクト、100 CU時間/月（0.25CUで約400時間）[T-R6] | 5分無操作で休止し、**次のアクセスで数百ミリ秒で自動復帰** [T-R6] | 素のPostgreSQLで、Prismaからの使い方はSupabaseと同じ。認証・ストレージ等のSupabase固有機能は本サービスで使わない |

- 想定データ量: 投票ページ1件あたり数KB（店舗ID・回答のみ）。90日で削除するため、1GBに対して十分小さい（🟡 試算はT9）。

### 90日削除の定期実行
- Vercel Cron（1日1回）からNext.jsのAPIを呼び、期限切れの投票データを削除する。呼び出しは秘密の値（`CRON_SECRET`）で保護する [T-R3]。
- レビュー用のプレビューは Render（無料プラン・`next start`）で動かす。DBは Neon の開発用ブランチ、ホットペッパーは固定データ（`HOTPEPPER_MODE=mock`）を使い、本番のデータ・APIキーは使わない（2026-12-23 追加）。
- 期限切れの判定は表示時にも行うため、削除が数時間遅れても仕様（SP9）を満たす。

## T3. ログイン不要の識別・権限 ✅

> 仕組みの図解は [README](../README.md#ログインなしで誰が何をできるかを見分ける仕組み) を参照。

ライブラリ・外部認証サービスは使わず、Node.js標準の `crypto` とDBで実現する。

| 対象 | 方式 |
|---|---|
| 投票ID（参加者用URL） | `crypto.randomBytes(16)` をbase64url化（128bit、22文字） |
| 管理トークン（管理URL） | `crypto.randomBytes(32)` をbase64url化（256bit）。**DBにはSHA-256ハッシュのみ保存**し、照合は受け取ったトークンのハッシュ値でDBを検索する（アプリ内で秘密どうしを直接比較しない）。DBが漏えいしても管理URLは復元できない |
| 回答者トークン | `crypto.randomBytes(32)`。DBにはハッシュのみ保存。ブラウザ側は **HttpOnly Cookie**（`Secure`、`SameSite=Lax`、`Path=/p/{投票ID}`、有効期限90日）に保存 |
| ニックネーム重複 | DBの一意制約（投票ID＋正規化したニックネーム） |
| 権限判定 | すべてサーバー側で行う。集計・回答者名・締切・決定は管理トークンが一致した場合のみ処理・返却。参加者向けの処理は票数・回答者名を返さない（AC4-4・AC6-5） |
| 作成の連続実行制限 | DBに「IPアドレスのハッシュ＋作成時刻」を記録し、同一IPから1時間に20件を超える作成を拒否。外部サービスは使わない |
| 回答数上限 | 1投票30件をサーバー側で判定 |
| CSRF対策 | 更新操作はNext.jsのServer Actions（送信元Originの検証が組み込み）で実装（T6） |
| 秘密値の直接比較 | `CRON_SECRET` の照合は `crypto.timingSafeEqual`（定数時間比較）で行い、タイミング攻撃を防ぐ |
| 端末内の保存 | 管理トークン（作成完了画面・最近作った投票）＝**HttpOnly Cookie `admin_tokens`**（最大10件・90日。JavaScriptから読めない）、作成完了の目印＝`sessionStorage`、入力途中の内容・候補の選択＝`localStorage`（いずれも秘密でない情報のみ） |

- LINE内ブラウザ: Cookie・`localStorage`ともLINE内で保持されるが、Safari／Chromeとは共有されない前提（要件10.1）。開発初期に実機確認する。

## T4. LINE共有・クリップボード ✅

ライブラリは使わず、ブラウザ標準機能で実装する。

| 機能 | 方式 |
|---|---|
| LINEで送る | `https://line.me/R/share?text={UTF-8でパーセントエンコードした本文}` への通常リンク（`<a href>`）[S2]。`window.open` は使わない（アプリ内ブラウザで阻止されやすいため） |
| コピー | ① `navigator.clipboard.writeText`（タップ操作の中で実行）→ ② 失敗したらテキスト欄を全選択して `document.execCommand('copy')` → ③ それも失敗したら全選択状態で「長押しでコピーしてください」（SP5） |
| Web Share API | **採用しない**。仕様で求めていない／LINE内ブラウザでの対応が不確実で、LINE共有とコピーで要件を満たすため |
| PC | LINEアプリがない場合の`line.me/R/share`の挙動は端末依存（🔬）。コピーを代替手段とする |

- 🔬 開発初期の実機確認: iOS／AndroidのLINE内ブラウザ・Safari・Chromeで、①コピー、②LINEで送る、③文字数の多い本文（1,000文字）の送信。

## T5. フロントエンド ✅

| 分類 | 採用 | 用途・理由 |
|---|---|---|
| 言語 | TypeScript | 経験あり。型でAPIレスポンス（文字列で返る数値など）の扱いを安全にする |
| フレームワーク | Next.js（App Router） | 経験あり。画面とサーバー処理（APIキーを隠したAPI呼び出し）を1つで書ける。Vercelと相性が最良 |
| スタイリング | Tailwind CSS | 経験あり。スマホ1カラムの画面をすばやく作れる |
| UIコンポーネント | shadcn/ui | 経験あり。必要な部品だけをコピーして使う方式で、M-01（Sheet）・M-02（AlertDialog）・トースト（Sonner）・Skeleton等が揃う |
| フォーム管理 | React Hook Form | 経験あり。SP6の「未入力項目へスクロールしてエラー表示」を簡潔に書ける |
| バリデーション | Zod | 経験あり。同じスキーマを画面とサーバーの両方で使い、検証漏れを防ぐ |
| 状態管理 | **ライブラリなし**（Reactの状態＋`localStorage`/`sessionStorage`） | 画面間で共有する状態は候補の選択程度で、専用ライブラリは過剰 |
| データ取得 | **ライブラリなし**（Server Components／Server Actions） | 自動更新しない仕様（SP7）のため、TanStack Query等のキャッシュ機構は不要 |

- 外部APIの店舗情報はNext.jsのデータキャッシュに保存しない（`no-store`）。マスタ（エリア・ジャンル・予算）は最大24時間キャッシュする（規約「更新の義務」の24時間以内に適合）。

## T6. バックエンド・DBアクセス ✅

| 分類 | 採用 | 用途・理由 |
|---|---|---|
| 実行環境 | Next.jsのサーバー処理（**Node.jsランタイム**、Vercel Functions） | `crypto`・Prismaを制限なく使える。Edgeランタイムは使わない |
| API実装方式 | **Server Actions**（検索・作成・投票・締切・決定）＋ **Route Handler**（90日削除のCron用1本のみ） | 独自のREST APIを設計する必要がなく、CSRF対策も組み込み（T3） |
| データベース | PostgreSQL（Neon） | T2 |
| ORM | **Prisma**＋Neonアダプター（`@prisma/adapter-neon`）[T-R8] | 経験あり。型安全・マイグレーション管理。サーバーレス環境向けの公式アダプターがある |
| ローカル・テスト用DB | Docker の PostgreSQL | 無料枠（Neonの計算時間）を開発・テストで消費しない。Prismaのアダプターを環境変数で切り替える |

不採用: Drizzle ORM（学習コストに見合う利点がない）、Supabaseクライアント（T2でNeonを採用）、tRPC／GraphQL（Server Actionsで足りる）。

## T7. 運用（環境変数・ログ・CI/CD） ✅

| 分類 | 採用 | 備考 |
|---|---|---|
| 環境変数・秘密情報 | Vercelの環境変数（本番・プレビュー）、ローカルは `.env.local`（Git管理外） | `HOTPEPPER_API_KEY`、`DATABASE_URL`、`CRON_SECRET`、IPハッシュ用の秘密値。リポジトリには `.env.example`（値なし）のみ |
| ログ | Vercelの実行ログ | エラー監視サービス（Sentry等）はMVPでは使わない（利用者が少なく個別確認で足りるため。将来検討） |
| 利用計測 | 自前のDBテーブル（作成・回答・決定の件数と日時） | 機能仕様SP9。外部の解析サービスは使わない |
| CI | GitHub Actions: Lint・型チェック・単体/コンポーネントテスト・ビルド（push時）、E2E（PR時） | |
| CD | VercelのGit連携（ブランチごとのプレビュー、mainへのマージで本番） | |

## T8. テスト・開発環境 ✅

| 分類 | 採用 | 対象 |
|---|---|---|
| 単体テスト | Vitest | 夜営業判定、行けない人数、並び替え、バリデーション、共有文生成 |
| コンポーネントテスト | Vitest＋React Testing Library | 店舗カードの「未確認」表示、投票フォームのエラー表示 |
| 結合テスト | Vitest＋Docker PostgreSQL | Server Actionsの権限判定（AC4-4・AC6-5・AC7-8）、重複ニックネーム、回答上限 |
| E2Eテスト | Playwright | 幹事・参加者の主要フロー。ホットペッパーAPIはテスト用の固定データに差し替える |
| パッケージ管理 | pnpm | 高速・依存関係が厳密 |
| Linter／Formatter | ESLint＋Prettier | 経験のある組み合わせ |
| Node.js | 24系（LTS） | Vercel・GitHub Actionsとも同じ版を指定 |

## 採用バージョンの方針 ✅
- 開発開始時点の**最新の安定版（LTS）**を採用し、ロックファイルで固定する。Next.jsは16.4系（2026-11時点のActive LTS）[T-R7]、Prismaは開発開始時の最新安定版（Neonアダプターの公式手順に従う）[T-R8]。
- セキュリティ修正（パッチ版）は随時適用する。メジャーバージョンの更新はMVP公開後に検討する。

## 採用バージョン（2026-12-02 #1 開発環境の構築で確定）

| 分類 | パッケージ | バージョン |
|---|---|---|
| 実行環境 | Node.js（`.nvmrc`・`engines`）／pnpm（`packageManager`） | 24系／10.28.0 |
| フレームワーク | next／react・react-dom | 16.4.6／19.3.0 |
| 言語 | typescript | 5.9.3（create-next-appの指定。7系はNext.js 16.4での正式対応を確認できないため見送り） |
| スタイル | tailwindcss・@tailwindcss/turbopack／tw-animate-css | 4.3.3／1.4.0 |
| UI（shadcn/ui の初期化で導入） | shadcn（スタイル `radix-nova`）／radix-ui／lucide-react／class-variance-authority／cn | 4.23.1／1.8.1／1.85.0／0.7.1／0.5.2 |
| バリデーション | zod | 4.6.7 |
| サーバー専用の保護 | server-only | 0.0.1 |
| Lint・整形 | eslint・eslint-config-next／eslint-config-prettier／prettier・prettier-plugin-tailwindcss | 9.39.5・16.4.6／10.1.9／3.10.1・0.8.1 |
| テスト | vitest・@vitejs/plugin-react・jsdom | 5.1.2・6.3.0・31.0.1 |
| テスト | @testing-library/react・dom・jest-dom・user-event | 16.3.3・10.4.2・8.0.0・14.6.14 |
| E2E | @playwright/test | 1.65.2 |
| 型定義 | @types/node・@types/react・@types/react-dom | 24.19.4・19.3.3・19.3.0 |

| DB・ORM（#3） | prisma・@prisma/client・@prisma/adapter-pg・@prisma/adapter-neon／dotenv | 7.10.1（8.0はRC版のため見送り）／18.0.10 |
| DB | PostgreSQL（ローカル: docker compose の postgres:17、CI: サービスコンテナ postgres:17、本番・プレビュー: Neon） | 17 |

- 以降のタスクで導入するもの（React Hook Form 等）は、導入したタスクで本表に追記する。
- Next.js 16.4の初期設定である `cacheComponents: true` を維持する（データ取得は既定で動的。マスタのみ `use cache` でキャッシュする方針と整合）。

## 採用技術一覧（まとめ）

| 分類 | 採用技術 |
|---|---|
| 言語・フレームワーク | TypeScript、Next.js（App Router、Node.jsランタイム）、React |
| UI | Tailwind CSS、shadcn/ui |
| フォーム・検証 | React Hook Form、Zod |
| サーバー処理 | Server Actions、Route Handler（Cron用のみ） |
| DB・ORM | PostgreSQL（本番: Neon Free／開発・テスト: Docker）、Prisma＋`@prisma/adapter-neon` |
| 識別・権限 | Node.js `crypto`（トークン生成・SHA-256）、HttpOnly Cookie、`localStorage`/`sessionStorage` |
| 外部API・連携 | ホットペッパーグルメ グルメサーチAPI、LINE URLスキーム（`line.me/R/share`）、Google Maps URLs、Clipboard API |
| ホスティング・定期実行 | Vercel Hobby、Vercel Cron（1日1回） |
| CI/CD | GitHub Actions、Vercel Git連携 |
| テスト | Vitest、React Testing Library、Playwright |
| 開発環境 | pnpm、Node.js 24、ESLint、Prettier |

**採用技術間の互換性**: Next.js（Node.jsランタイム）＋Prisma＋Neonアダプターの組み合わせはPrisma公式手順で案内されている [T-R8]。shadcn/uiはTailwind CSSとReactを前提とし、Next.js App Routerに対応。Vercel CronはNext.jsのRoute Handlerを呼び出す方式 [T-R3]。

## 機能要件・非機能要件との整合性

| 要件 | 対応 |
|---|---|
| 検索・店舗情報（F1〜F10） | T1の検証で全項目の実現可能性を確認（電話番号のみ不可→掲載元リンクで代替、仕様SP8に反映済み） |
| 投票ページ・投票・集計（F11〜F19） | Server Actions＋Prisma＋Neon（T6）、権限はT3 |
| LINE共有（F13・F19） | T4 |
| ログイン不要（要件10章） | T3 |
| スマホ・LINE内ブラウザ優先 | Tailwind CSSで1カラム、標準APIのみ使用。実機確認は開発初期 |
| 性能（3秒以内） | API応答0.1〜0.6秒（T1検証）、Neon復帰は数百ミリ秒 [T-R6] |
| 費用0円 | T9 |
| 90日削除 | Vercel Cron（T2） |
| 秘密情報をリポジトリに含めない | T7 |
| GitHub公開・テスト・CI | T7・T8 |

## T9. 想定運用コスト

### 前提（🟡 仮定。要件12章のとおり利用頻度は低い）
- 月10件の投票ページ作成、1件あたり参加者6人、幹事は1件あたり検索10回・管理画面10回表示、参加者は1人3回表示。

| サービス | 想定利用量／月 | 無料枠 | 費用 |
|---|---|---|---|
| ホットペッパーAPI | 約400回（検索100＋投票画面180＋管理画面100＋マスタ） | 無料（上限非公表） | 0円 |
| Vercel Hobby | 関数実行 約1,000〜2,000回、Cron 30回 | 関数実行100万回 [T-R4] | 0円 |
| Neon Free | 計算 数CU時間、保存 数MB | 100 CU時間、1GB [T-R6] | 0円 |
| ドメイン | Vercelの無料ドメイン | — | 0円 |
| **合計** | | | **0円** |

- 想定の100倍（月1,000件）でも、Vercel・Neonは無料枠内に収まる見込み（関数実行 約15万回、計算 数十CU時間）。
- **無料枠を超えた場合**: Vercel Hobbyは課金されず、その機能が一定期間使えなくなる [T-R4]。Neon Freeも課金されず、翌月まで計算資源が停止する [T-R6]。**想定外の請求は発生しないが、サービス停止のリスクがある**。
- 有料化する場合の目安: Vercel Pro（月額制）、Neon Launch（従量制、0.106ドル/CU時間）[T-R6]。

## 技術的なリスク・制約

| # | リスク | 対応 |
|---|---|---|
| TR1 | ホットペッパーAPIの停止・制限・規約変更（上限非公表） | API呼び出しを1つのモジュールに集約し差し替え可能にする。キャッシュしない方針のため、呼び出し回数は少なく保つ |
| TR2 | Vercel Hobbyは非商用限定 | アフィリエイト等で収益化する前にVercel Proへ移行（ホットペッパーはアフィリエイト可、その他の収益化は書面承諾が必要） |
| TR3 | 無料枠超過時の停止（Vercel・Neon） | T9の試算で余裕あり。ダッシュボードで利用量を月1回確認 |
| TR4 | LINE内ブラウザでのCookie・コピー・共有リンクの挙動 | 開発初期に実機確認（T3・T4）。問題があれば仕様変更案を提示 |
| TR5 | Next.jsのキャッシュの初期設定で、店舗情報が意図せず保存される | 店舗情報の取得は `no-store` を明示し、テストで確認 |
| TR6 | Next.js・Prismaのセキュリティ修正・メジャー更新 | パッチは随時適用。Prismaのメジャー版は開発開始時に決めて固定 |
| TR7 | IPアドレスの扱い（連続作成制限） | IPは秘密の値を加えたハッシュのみ保存し、生のIPは保存しない |

## 未決定事項

開発を妨げる重大な未決定事項はない。

| 項目 | 決定タイミング |
|---|---|
| LINE内ブラウザの実機確認（TR4） | 開発初期 |

## 完了条件

- [x] MVPの開発に必要な技術が決まっている
- [x] 各技術の用途・採用理由が明確になっている
- [x] 採用技術間の互換性が確認されている
- [x] 飲食店検索APIの実現可能性が確認されている（T1、実APIで検証）
- [x] 外部APIの利用料金・利用規約・利用制限が確認されている（規約全文はユーザー確認）
- [x] ログイン不要での投票・権限管理を実現できる技術が決まっている（T3）
- [x] LINE共有を実現できる技術が決まっている（T4）
- [x] 機能要件・非機能要件を満たせる見込みがある
- [x] 想定運用コストが許容範囲内に収まっている（T9: 0円）
- [x] 1ヶ月以内に開発できる技術構成になっている（経験のある技術が中心、新規はNeonのみ）
- [x] 開発を妨げる重大な技術的課題が解消されている
- [x] docs/tech-stack.md が作成されている
- [x] ユーザーが技術選定書をレビューし、承認している（2026-12-01）

## 参考資料（確認日: 2026-12-01）
- [T-R1] Supabase Pricing https://supabase.com/pricing ／ Billing https://supabase.com/docs/guides/platform/billing-on-supabase
- [T-R2] Supabase「Do Supabase projects pause when they're inactive?」 https://supabase.com/kb/faqs/platform/free-project-pausing
- [T-R3] Vercel Cron Jobs Usage & Pricing https://vercel.com/docs/cron-jobs/usage-and-pricing ／ Managing Cron Jobs https://vercel.com/docs/cron-jobs/manage-cron-jobs
- [T-R4] Vercel Limits https://vercel.com/docs/limits ／ Hobby Plan https://vercel.com/docs/plans/hobby
- [T-R5] Vercel Terms of Service https://vercel.com/legal/terms ／ Fair use guidelines https://vercel.com/docs/limits/fair-use-guidelines
- [T-R9] ホットペッパーグルメ Webサービス ご利用案内（クレジット表示・利用条件・バージョン管理） https://webservice.recruit.co.jp/doc/hotpepper/guideline.html （2026-12-01 ユーザーが全文を共有）
- [T-R7] Next.js Blog（16.4、November 2026 Security Release） https://nextjs.org/blog/next-16-4 , https://nextjs.org/blog/november-2026-security-release
- [T-R8] Prisma「PostgreSQL with Prisma ORM: Neon」 https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql
- [T-R6] Neon Free plan limits https://neon.com/faqs/free-plan-limits-and-quotas ／ Pricing https://neon.com/pricing
