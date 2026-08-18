/**
 * ============================================================
 *  useDebouncedRef.js  /  @phase 4
 * ------------------------------------------------------------
 *  値の変化が落ち着いてから追従する ref を作る。
 *
 *  【このファイルで学ぶこと】
 *    ・ Composable（自作の use〜 関数）の作法
 *    ・ onScopeDispose による後始末
 *
 *  【Composable の約束ごと】
 *    1. 名前を use で始める（Vue の慣習。一目で見分けられる）
 *    2. **ref を返す**（値を返すとリアクティビティが切れる）
 *    3. setup の中（またはほかの composable の中）から呼ぶ
 *
 *  【なぜ Composable にするのか】
 *    ここでやっているのは「Vue のリアクティブな値を扱うロジック」で、
 *    見た目とは無関係。コンポーネントから切り出せば、
 *    検索欄でも、ウィンドウサイズの監視でも使い回せる。
 *
 *  【比較】Composable と Pinia ストアの使い分け
 *    ・ストア      … アプリ全体で **1つを共有** したい状態（レシピ一覧など）
 *    ・Composable … 呼ぶたびに **新しいインスタンス** が欲しいロジック
 *    この関数は呼ぶたびに別々のタイマーを持つべきなので Composable。
 * ============================================================
 */
import { onScopeDispose, ref, watch } from 'vue'

/**
 * @param {import('vue').Ref} source 監視したい ref
 * @param {number} delay 落ち着いたと判断するまでの待ち時間（ミリ秒）
 * @returns {import('vue').Ref} 遅れて追従する ref
 */
export function useDebouncedRef(source, delay = 300) {
  const debounced = ref(source.value)

  let timer = null

  watch(source, (value) => {
    // 前回の予約を取り消してから入れ直す。これが debounce の本体。
    // 打ち続けている間はずっと取り消されるので、手が止まったときだけ走る。
    clearTimeout(timer)
    timer = setTimeout(() => {
      debounced.value = value
    }, delay)
  })

  /**
   * 【Vue機能 / @p4】onScopeDispose — 後始末
   * 【なぜ必要か】コンポーネントが消えたあとにタイマーが発火すると、
   *   すでに無い値へ書き込もうとしてメモリリークの原因になる。
   * 【比較】onUnmounted はコンポーネント専用。onScopeDispose は
   *   composable の中から使えるので、こちらのほうが汎用的。
   */
  onScopeDispose(() => {
    clearTimeout(timer)
  })

  return debounced
}
