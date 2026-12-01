# ホットペッパーグルメAPI 技術検証（スパイク）

技術選定（docs/tech-stack.md T1）で、機能仕様の未確認事項（🔬）を実際のAPIで確認するためのスクリプト。本番コードではない。

## 実行方法
1. [リクルートWEBサービス](https://webservice.recruit.co.jp/) で無料登録し、APIキーを取得する
2. Node.js 18 以上で実行する（追加パッケージ不要）
   ```sh
   cd spikes/hotpepper
   HOTPEPPER_API_KEY=取得したキー node check.mjs
   ```
   Windows（PowerShell）: `$env:HOTPEPPER_API_KEY="取得したキー"; node check.mjs`
3. 出力を共有する（APIキーは出力に含まれない）

## 確認内容
大エリア「東京」のコード／中エリア件数／ジャンル・予算マスタ／count=100・中エリア複数指定／レスポンス項目（tel・address・capacity等）／値の分布／営業時間テキスト／店舗ID一括取得（5件・20件）／絞り込み条件（non_smoking・lunch・course・private_room・free_drink・budget）／キーワード併用・存在しないID
