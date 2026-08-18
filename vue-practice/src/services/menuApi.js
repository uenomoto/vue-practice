/**
 * ============================================================
 *  menuApi.js  /  @phase 6
 * ------------------------------------------------------------
 *  献立（menuEntries）の通信。
 *
 *  【契約】docs/api-contract.md を参照。
 *    { id, date: "2026-08-18", meal: "dinner", recipeId, servings, ... }
 *
 *  【なぜ全件取得なのか】
 *    カレンダーは月単位なので、本来は範囲で絞って取りたい。
 *    ただし json-server v1 のフィルタ構文（?date:gte=）に依存すると、
 *    将来 Lambda へ移すときに書き直しになる。
 *    学習用でデータも少ないので、全件取ってクライアント側で月ごとに絞る。
 *    TODO(future): 件数が増えたら GET /menuEntries?from=&to= を契約に足す。
 *      そのときは docs/api-contract.md を先に更新してから実装する。
 * ============================================================
 */
import { request } from './http'

export const menuApi = {
  list: () => request('/menuEntries'),

  create: (entry) =>
    request('/menuEntries', {
      method: 'POST',
      body: JSON.stringify(entry),
    }),

  update: (id, entry) =>
    request(`/menuEntries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(entry),
    }),

  remove: (id) =>
    request(`/menuEntries/${id}`, {
      method: 'DELETE',
    }),
}
