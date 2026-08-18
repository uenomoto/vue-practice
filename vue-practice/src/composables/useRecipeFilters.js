/**
 * ============================================================
 *  useRecipeFilters.js  /  @phase 4
 * ------------------------------------------------------------
 *  絞り込み条件の保持・保存・適用をまとめた Composable。
 *
 *  【このファイルで学ぶこと】
 *    ・ 画面から「ロジックだけ」を切り出す
 *    ・ 引数に ref を受け取り、ref を返す
 *    ・ ほかの Composable（useDebouncedRef）を中で使う
 *
 *  【なぜ切り出したのか】
 *    Phase 3 までは RecipeListView.vue に全部書いてあった。
 *    絞り込みのロジックは「レシピの配列があれば成立する」もので、
 *    画面の見た目とは無関係。切り出すと、
 *      ・お気に入り一覧など別画面でも同じ絞り込みを使える
 *      ・画面側は「何を表示するか」だけを読めばよくなる
 *
 *  【比較】Pinia ストアにしなかった理由
 *    絞り込み条件は画面ごとに独立していてほしい。
 *    ストアにすると全画面で1つを共有してしまい、
 *    一覧で絞った条件がお気に入り一覧にも効いてしまう。
 * ============================================================
 */
import { computed, reactive, ref, watch, watchEffect } from 'vue'

import { useDebouncedRef } from '@/composables/useDebouncedRef'

const STORAGE_KEY = 'recipe-box:filters'

const DEFAULT_FILTERS = {
  categoryId: 'all',
  favoriteOnly: false,
  maxMinutes: 120,
  sortBy: 'newest',
}

/**
 * @param {import('vue').Ref<Array>} recipes 絞り込み対象のレシピ一覧
 * @param {(id: string) => boolean} isFavorite お気に入り判定
 */
export function useRecipeFilters(recipes, isFavorite) {
  const keyword = ref('')

  /**
   * 【Phase 3 からの回収 / @p4】検索キーワードの debounce
   *   Phase 3 では1文字打つたびに絞り込みと履歴の追加が走っていた。
   *   「カ」「カレ」「カレー」が全部履歴に積まれる問題があった。
   *   手が止まってから 300ms 後の値だけを使うようにする。
   */
  const debouncedKeyword = useDebouncedRef(keyword, 300)

  const filters = reactive({ ...DEFAULT_FILTERS })
  const recentKeywords = ref([])

  /* ── 保存と復元 ─────────────────────────── */

  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) {
    try {
      // 【なぜ Object.assign なのか】filters = JSON.parse(...) と再代入すると
      //   reactive が作ったプロキシごと差し替わり、リアクティブでなくなる。
      Object.assign(filters, JSON.parse(saved))
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  watchEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filters))
  })

  // debounce 後の値を見るので、打ち終わった語だけが履歴に残る
  watch(debouncedKeyword, (value) => {
    const word = value.trim()
    if (!word) return

    recentKeywords.value = [word, ...recentKeywords.value.filter((k) => k !== word)].slice(0, 5)
  })

  /* ── 導出される値 ───────────────────────── */

  const hasActiveFilter = computed(
    () =>
      keyword.value.trim() !== '' ||
      filters.categoryId !== DEFAULT_FILTERS.categoryId ||
      filters.favoriteOnly ||
      filters.maxMinutes < DEFAULT_FILTERS.maxMinutes,
  )

  const filteredRecipes = computed(() => {
    const query = debouncedKeyword.value.trim().toLowerCase()

    const matched = recipes.value.filter((recipe) => {
      if (query) {
        const haystack = [recipe.title, ...recipe.tags].join(' ').toLowerCase()
        if (!haystack.includes(query)) return false
      }
      if (filters.categoryId !== 'all' && recipe.categoryId !== filters.categoryId) return false
      if (filters.favoriteOnly && !isFavorite(recipe.id)) return false
      if (recipe.cookingMinutes > filters.maxMinutes) return false

      return true
    })

    // 【落とし穴】sort() は破壊的。filter() が新しい配列を返した直後なので安全。
    return matched.sort((a, b) => {
      if (filters.sortBy === 'time') return a.cookingMinutes - b.cookingMinutes
      if (filters.sortBy === 'difficulty') return a.difficulty - b.difficulty
      return b.createdAt.localeCompare(a.createdAt) // newest
    })
  })

  function resetFilters() {
    keyword.value = ''
    // reactive は再代入できないので、プロパティを個別に戻す
    Object.assign(filters, DEFAULT_FILTERS)
  }

  /**
   * 【Composable の約束 / @p4】ref のまま返す
   *   filteredRecipes.value と展開して返すと、その時点の値がコピーされ、
   *   以降まったく更新されない「ただの配列」になってしまう。
   */
  return {
    keyword,
    filters,
    recentKeywords,
    hasActiveFilter,
    filteredRecipes,
    resetFilters,
  }
}
