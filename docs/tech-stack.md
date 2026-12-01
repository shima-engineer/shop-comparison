# 飲食店検索・比較・投票サービス 技術選定書

- ステータス: **ドラフト（議論中）**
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

## 未決定事項
（議論に応じて追記）
