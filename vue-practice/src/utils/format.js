/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ 表示用の整形ロジックは、コンポーネントの外に出すと再利用できる
 *  ・ Vue に依存しない純粋な関数は、そのままテストしやすい
 */

/**
 * 分を「1時間20分」のような読みやすい表記にする。
 *
 * 【なぜコンポーネントの中に書かないのか】
 *   一覧・詳細・フォームなど複数の画面で同じ表記を使う。
 *   ここに置けば1か所直すだけで全画面に反映される。
 *
 * 【なぜ computed ではないのか】
 *   computed は「特定のリアクティブな値に依存する導出値」を作るもの。
 *   これは引数を受け取るただの変換なので、普通の関数でよい。
 *
 * @param {number} minutes 分
 * @returns {string} 例: 45 → "45分" / 80 → "1時間20分" / 120 → "2時間"
 */
export function formatMinutes(minutes) {
  if (!Number.isFinite(minutes) || minutes < 0) return '—'
  if (minutes < 60) return `${minutes}分`

  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  return rest === 0 ? `${hours}時間` : `${hours}時間${rest}分`
}

/**
 * 材料の分量を表示用の文字列にする。  @phase 3
 *
 * 【なぜ必要か】人数で割ると 1.5 や 0.67 のような小数が出る一方、
 *   3 はそのまま「3」と出したい。toFixed(2) を無条件に使うと
 *   「3.00個」になってしまうので、末尾の 0 を落として
 *   必要なときだけ小数を見せる。
 *
 * @param {number} amount 分量
 * @returns {string} 例: 3 → "3" / 1.5 → "1.5" / 0.67 → "0.67"
 */
export function formatAmount(amount) {
  if (!Number.isFinite(amount)) return '—'

  // 小数第2位で丸めると "1.50" のような余分な 0 は自然に落ちる
  return String(Math.round(amount * 100) / 100)
}
