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
 *  【@p6】共通の fetch 処理は services/http.js に切り出した。
 *    献立（menuApi.js）でも同じ書き方が必要になったため。
 *
 *  【なぜ通信をここに集めるのか】
 *    コンポーネントから直接 fetch を書くと、URL やヘッダの書き方が
 *    画面ごとにばらける。将来 json-server から AWS Lambda に
 *    差し替えるとき、探して回ることになる。
 *    ここだけを見ればよい状態にしておけば、差し替えは1ファイルで済む。
 *    → docs/api-contract.md に「どんな JSON をやりとりするか」を書いてある。
 * ============================================================
 */
import { request } from './http'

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
