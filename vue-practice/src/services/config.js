/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ 環境ごとに変わる値を1か所に集める、という設計の考え方
 *  ・ Vite の環境変数（import.meta.env）の仕組み
 *  ・ 設定ミスは「黙って動く」より「すぐ落とす」ほうが安全（fail fast）
 *  【コース Sec.2】
 */

/**
 * 【Vite の環境変数 / @p0】
 *   import.meta.env は Vite が**ビルド時に値を埋め込む**もの。
 *   実行時に .env を読みに行くわけではない点に注意。
 *
 *   VITE_ で始まる変数だけがブラウザ側に露出する仕様になっている。
 *   これは DB のパスワードなどを誤ってバンドルに含めないための安全装置。
 *
 * 【挙動】Vite は .env を監視していて、書き換えると**サーバーを自動で再起動**する。
 *         手動での再起動は不要。ただし HMR（部分更新）ではなく丸ごと再起動なので、
 *         入力中のフォームなどの画面の状態はリセットされる。
 *         ターミナルに「[vite] .env changed, restarting server...」と出る。
 */
const baseUrl = import.meta.env.VITE_API_BASE_URL

/**
 * 【なぜフォールバックを置かないのか】
 *   `?? '/api'` のような既定値を書くと、.env の設定を間違えても
 *   「なんとなく動いてしまう」。環境変数が本当に読まれているのか
 *   確認できないまま進むことになり、デプロイ時に初めて壊れる。
 *
 *   ここでは起動時に即座に落とす（fail fast）。設定漏れが
 *   画面を開いた瞬間に分かるほうが、後から原因を探すより安い。
 */
if (!baseUrl) {
  throw new Error(
    'VITE_API_BASE_URL が設定されていません。' +
      'vue-practice/.env に VITE_API_BASE_URL=/api を書いて、開発サーバーを再起動してください。',
  )
}

/**
 * API のベース URL。
 *
 * 【なぜ URL を直書きせず、ここに集約するのか】
 *   将来 AWS + Neon Postgres に移すとき、変更はこの1か所で済む。
 *   コンポーネントや Pinia ストアには一切手を入れなくてよくなる。
 *
 * 【開発時の値は "/api"】
 *   Vite の proxy が /api を 127.0.0.1:3000 の json-server へ中継する
 *   （vite.config.js の server.proxy を参照）。
 *   ここに "http://localhost:3000" のような絶対 URL を書くと
 *   プロキシを迂回してしまい、オリジンが変わって CORS エラーになる。
 *
 * 【将来デプロイするとき】
 *   .env.production に VITE_API_BASE_URL=... を書けば、この行を触らずに
 *   切り替わる。なお CloudFront で /api/* を API Gateway へ、/* を S3 へ
 *   振り分ける構成にすれば、本番でも "/api" のままでよい
 *   （同一オリジンになるので CORS も不要のまま）。
 */
export const API_BASE_URL = baseUrl
