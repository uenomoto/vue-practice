/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ 計算そのものは Vue と無関係。純粋な関数に切り出せる
 *  ・ 切り出しておくと computed から呼ぶだけで済む
 *  【コース Sec.3 の computed と組で使う】
 */

/**
 * 材料の分量を人数に合わせて換算する。
 *
 * 例: 4人前のレシピで「じゃがいも 3個」→ 2人前にすると「1.5個」
 *
 * 【なぜ丸めるのか】
 *   3 * 3 / 7 = 1.2857142857142858 のような値をそのまま出すと読めない。
 *   小数第2位で丸めて、実用上ちょうどよい精度にする。
 *
 * @param {number} amount        元の分量
 * @param {number} baseServings  レシピが想定している人数
 * @param {number} targetServings 作りたい人数
 * @returns {number} 換算後の分量
 */
export function scaleAmount(amount, baseServings, targetServings) {
  // 0 で割ると Infinity になるので、その場合は元の値をそのまま返す
  if (!Number.isFinite(amount) || !baseServings) return amount

  const scaled = (amount * targetServings) / baseServings

  return Math.round(scaled * 100) / 100
}
