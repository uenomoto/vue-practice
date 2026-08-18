/**
 * ============================================================
 *  recipeApi.js  /  @phase 4
 * ------------------------------------------------------------
 *  サーバーとの通信を、この1ファイルに閉じ込める。
 *
 *  【このファイルで学ぶこと】
 *    ・ fetch による GET / POST / PUT / DELETE
 *    ・ async / await と、失敗したときの扱い
 *    ・ PUT と PATCH の違い
 *
 *  【なぜ通信をここに集めるのか】
 *    コンポーネントから直接 fetch を書くと、URL やヘッダの書き方が
 *    画面ごとにばらける。将来 json-server から AWS Lambda に
 *    差し替えるとき、探して回ることになる。
 *    ここだけを見ればよい状態にしておけば、差し替えは1ファイルで済む。
 *    → docs/api-contract.md に「どんな JSON をやりとりするか」を書いてある。
 * ============================================================
 */
import { API_BASE_URL } from './config'

/**
 * 通信が失敗したことを表すエラー。
 *
 * 【なぜ独自のエラークラスを作るのか】
 *   ただの Error だと「何が起きたか」の情報が文字列しか残らない。
 *   status を持たせておくと、呼び出し側で「404 なら未検出として扱い、
 *   500 なら再試行を促す」といった判断ができる。
 */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/**
 * fetch の共通処理。
 *
 * 【落とし穴 / 最重要 / @p4】fetch は 404 や 500 でも例外を投げない
 *   fetch が reject するのは「そもそも通信できなかった」ときだけ。
 *   サーバーがエラーを返した場合は正常に resolve するので、
 *   response.ok を自分で確認しないとエラーを見逃す。
 *   axios が自動で投げてくれるのとはここが違う。
 */
async function request(path, options = {}) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    // ネットワークに届かなかった場合（json-server を起動し忘れた等）
    throw new ApiError(
      'サーバーに接続できませんでした。`npm run dev:all` で json-server が起動しているか確認してください。',
      0,
    )
  }

  if (!response.ok) {
    throw new ApiError(`サーバーがエラーを返しました（${response.status}）`, response.status)
  }

  // 204 No Content（DELETE の応答など）は本文が無いので JSON にできない
  if (response.status === 204) return null

  return response.json()
}

/**
 * 【比較 / @p4】PUT と PATCH の違い
 *   PUT   … オブジェクト**全体**を置き換える。送らなかった項目は消える
 *   PATCH … 送った項目**だけ**を更新する
 *   このアプリはフォームで全項目を持っているので PUT を使う。
 *   お気に入りだけを切り替えるような部分更新なら PATCH が向く。
 */
export const recipeApi = {
  list: () => request('/recipes'),

  get: (id) => request(`/recipes/${id}`),

  create: (recipe) =>
    request('/recipes', {
      method: 'POST',
      body: JSON.stringify(recipe),
    }),

  update: (id, recipe) =>
    request(`/recipes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(recipe),
    }),

  remove: (id) =>
    request(`/recipes/${id}`, {
      method: 'DELETE',
    }),
}

export const categoryApi = {
  list: () => request('/categories'),
}
