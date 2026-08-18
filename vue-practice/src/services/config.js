/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ 環境ごとに変わる値を1か所に集める、という設計の考え方
 *  ・ Vite の環境変数（import.meta.env）の仕組み
 *  【コース Sec.2】
 */

/**
 * API のベース URL。
 *
 * 【なぜ URL を直書きせず、ここに集約するのか】
 *   将来 AWS + Neon Postgres に移すとき、変更はこの1か所で済む。
 *   コンポーネントや Pinia ストアには一切手を入れなくてよくなる。
 *
 * 【Vite の環境変数】
 *   import.meta.env は Vite がビルド時に埋め込む値。
 *   VITE_ で始まる変数だけがブラウザ側に露出する仕様で、DB のパスワード
 *   などを誤ってバンドルに含めないための安全装置になっている。
 *
 * 【今は .env ファイルを作らない】
 *   開発中は下の既定値 '/api' で足りるため。Vite の proxy が /api を
 *   127.0.0.1:3000 の json-server へ中継する（vite.config.js 参照）。
 *
 * 【将来デプロイするとき】
 *   .env.production に VITE_API_BASE_URL=... を書けば、この行を
 *   触らずに切り替わる。なお CloudFront で /api/* を API Gateway へ、
 *   /* を S3 へ振り分ける構成にすれば、本番でも '/api' のままでよい
 *   （同一オリジンになるので CORS も不要のまま）。
 *   ※ .env* を作る際は .gitignore への追加を忘れないこと。
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'
