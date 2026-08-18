/**
 * ============================================================
 *  http.js  /  @phase 6
 * ------------------------------------------------------------
 *  通信の共通部分。リソースが増えたので recipeApi.js から切り出した。
 *
 *  【なぜ切り出したのか】
 *    Phase 6 で menuEntries が加わり、レシピと献立で
 *    「同じ fetch の書き方」が必要になった。コピーすると、
 *    エラーの扱いを直すとき両方を直すことになる。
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
export async function request(path, options = {}) {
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

  // 204 No Content（本文が無い応答）は JSON にできない
  if (response.status === 204) return null

  return response.json()
}
