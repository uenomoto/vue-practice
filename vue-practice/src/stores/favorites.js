/**
 * ============================================================
 *  stores/favorites.js  /  @phase 4
 * ------------------------------------------------------------
 *  お気に入りの id を保持し、localStorage に永続化する。
 *
 *  【このファイルで学ぶこと】
 *    Sec3 : watch による副作用（保存）と deep オプション
 *    ・ ストアから別のストアを使う（ストア間の依存）
 *
 *  【なぜサーバーに保存しないのか】
 *    お気に入りは「誰の」お気に入りかが決まって初めて意味を持つ。
 *    このアプリはまだログインが無いので、サーバーに置いても
 *    全員で共有されてしまう。端末ローカルに持つのが妥当。
 *    → 認証を入れたら GET /me/favorites などに移す（docs/api-contract.md 参照）
 * ============================================================
 */
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'

import { useRecipeStore } from '@/stores/recipes'

const STORAGE_KEY = 'recipe-box:favorites'

function loadFromStorage() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    // 壊れた値が入っていても落ちないようにする
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

export const useFavoriteStore = defineStore('favorites', () => {
  const ids = ref(loadFromStorage())

  /**
   * 【Vue機能 / Sec3 / @p4】watch で「保存」という副作用を起こす
   * 【なぜ computed ではないのか】computed は値を作るもの。
   *   localStorage への書き込みは値を返さない副作用なので watch が正しい。
   * 【なぜ deep が要るのか】ids は配列を包んだ ref。
   *   ids.value = [...] と丸ごと入れ替える書き方なら deep は不要だが、
   *   push などで中身だけ変えたときも拾えるよう deep を付けておく。
   * 【落とし穴】保存に失敗する場合がある（プライベートモードや容量超過）。
   *   ここで落ちるとアプリ全体が止まるので try/catch で囲む。
   */
  watch(
    ids,
    (value) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
      } catch {
        // 保存できなくてもアプリは動き続けてよい
      }
    },
    { deep: true },
  )

  const count = computed(() => ids.value.length)

  /**
   * 【@p4】ストアから別のストアを使う
   *   useRecipeStore() を **関数の中で** 呼ぶのがポイント。
   *   トップレベルで呼ぶと、Pinia がまだアプリに登録されていない
   *   タイミングで実行されてしまう可能性がある。
   */
  const favoriteRecipes = computed(() => {
    const recipeStore = useRecipeStore()
    return recipeStore.recipes.filter((recipe) => ids.value.includes(recipe.id))
  })

  function has(id) {
    return ids.value.includes(id)
  }

  function toggle(id) {
    ids.value = has(id) ? ids.value.filter((favoriteId) => favoriteId !== id) : [...ids.value, id]
  }

  /** 表示中のレシピをまとめて追加・解除する（一括チェックボックス用） */
  function setMany(targetIds, shouldFavorite) {
    ids.value = shouldFavorite
      ? [...new Set([...ids.value, ...targetIds])]
      : ids.value.filter((id) => !targetIds.includes(id))
  }

  /** レシピが削除されたとき、お気に入りからも取り除く */
  function forget(id) {
    ids.value = ids.value.filter((favoriteId) => favoriteId !== id)
  }

  return { ids, count, favoriteRecipes, has, toggle, setMany, forget }
})
