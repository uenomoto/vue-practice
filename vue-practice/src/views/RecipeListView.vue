<script setup>
/**
 * ============================================================
 *  RecipeListView.vue  /  @phase 4（Phase 3 から更新）
 * ------------------------------------------------------------
 *  レシピ一覧画面。
 *
 *  【Phase 3 から何が変わったか】
 *    1. データ源が **サーバー** になった（json-server / GET /api/recipes）
 *    2. 状態が Pinia ストアに移った
 *    3. 絞り込みのロジックを Composable に切り出した
 *    4. 読み込み中 / エラー / 空 の3状態を描き分けるようになった
 *
 *  【このファイルで学ぶこと】
 *    ・ storeToRefs の必要性（最重要）
 *    ・ onMounted でのデータ取得
 *    ・ 通信の3状態を v-if / v-else-if / v-else で描き分ける
 * ============================================================
 */
import { computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import RecipeCard from '@/components/recipe/RecipeCard.vue'
import RecipeFilterBar from '@/components/recipe/RecipeFilterBar.vue'
import RecipeList from '@/components/recipe/RecipeList.vue'
import RecipeStats from '@/components/recipe/RecipeStats.vue'
import { useRecipeFilters } from '@/composables/useRecipeFilters'
import { useFavoriteStore } from '@/stores/favorites'
import { useRecipeStore } from '@/stores/recipes'
import { formatMinutes } from '@/utils/format'

const router = useRouter()
const recipeStore = useRecipeStore()
const favoriteStore = useFavoriteStore()

/**
 * 【Vue機能 / 最重要 / @p4】storeToRefs
 *
 * 【落とし穴】const { recipes } = useRecipeStore() と書いてはいけない。
 *   ストアはリアクティブなオブジェクトなので、分割代入するとその瞬間の
 *   値がコピーされ、以降サーバーから届いても画面が更新されない。
 *   （Phase 1 で reactive を分割代入すると壊れたのと同じ理屈）
 *
 * 【なぜ storeToRefs なら大丈夫なのか】
 *   各プロパティを ref に包み直して返すため、参照が保たれる。
 *
 * 【落とし穴】storeToRefs は state と getters だけを取り出す。
 *   action（関数）は含まれないので、recipeStore.fetchAll() のように
 *   ストア経由で呼ぶ。関数はリアクティブである必要がないので、これでよい。
 *
 * 【実験】下の行を const { recipes, ... } = recipeStore に書き換えると、
 *   読み込みが終わっても一覧が空のままになる。一度見ておくとよい。
 */
const { recipes, categories, isLoading, error } = storeToRefs(recipeStore)
const { ids: favoriteIds } = storeToRefs(favoriteStore)

// 絞り込みのロジックは Composable に委譲した（useRecipeFilters.js）
const { keyword, filters, recentKeywords, hasActiveFilter, filteredRecipes, resetFilters } =
  useRecipeFilters(recipes, (id) => favoriteStore.has(id))

const stats = computed(() => {
  const list = filteredRecipes.value
  const totalMinutes = list.reduce((sum, recipe) => sum + recipe.cookingMinutes, 0)

  return {
    表示中: `${list.length} 件`,
    全レシピ: `${recipes.value.length} 件`,
    平均調理時間: list.length ? formatMinutes(Math.round(totalMinutes / list.length)) : '—',
    お気に入り: `${favoriteIds.value.length} 件`,
  }
})

// 書き込み可能な computed（Sec3 / @p1）。v-model:all-favorited で子に繋ぐ
const allFavorited = computed({
  get() {
    const list = filteredRecipes.value
    return list.length > 0 && list.every((recipe) => favoriteStore.has(recipe.id))
  },
  set(shouldFavorite) {
    favoriteStore.setMany(
      filteredRecipes.value.map((recipe) => recipe.id),
      shouldFavorite,
    )
  },
})

/**
 * 【Vue機能 / Sec8 / @p4】onMounted でデータを取りに行く
 * 【なぜ setup の直下ではなく onMounted なのか】
 *   setup は描画の前に走る。ここで await すると最初の描画が遅れる。
 *   onMounted なら「まず枠を出す → 届いたら中身を差し込む」になり、
 *   ユーザーは待たされている実感が減る。
 * 【なぜ ensureLoaded なのか】一覧 → 詳細 → 戻る のたびに
 *   取り直すのは無駄。読み込み済みなら何もしない。
 */
onMounted(() => {
  recipeStore.ensureLoaded().catch(() => {
    // エラーはストアの error に入っているので、ここでは何もしない。
    // catch を書かないと未処理の Promise 拒否として警告が出る。
  })
})

function openRecipe(id) {
  router.push({ name: 'recipe-detail', params: { id } })
}
</script>

<template>
  <div class="recipe-list-view">
    <header class="page-head">
      <div>
        <h1 class="text-h4">レシピ一覧</h1>
        <p class="text-body-2 text-medium-emphasis">
          キーワード・カテゴリ・調理時間で絞り込めます。
        </p>
      </div>

      <RouterLink :to="{ name: 'recipe-create' }" class="btn">＋ レシピを追加</RouterLink>
    </header>

    <!--
      【Vue機能 / Sec4 / @p4】通信の3状態を描き分ける
      【なぜ「データが空かどうか」だけで判断しないのか】
        読み込み中もデータは空。区別しないと、開いた瞬間に
        「レシピがありません」が一瞬出てしまう。
    -->
    <div v-if="error" class="state state--error">
      <p class="state__title">読み込みに失敗しました</p>
      <p class="state__detail">{{ error }}</p>
      <button type="button" class="btn" @click="recipeStore.fetchAll()">再読み込み</button>
    </div>

    <div v-else-if="isLoading && recipes.length === 0" class="state">
      <v-progress-circular indeterminate color="primary" />
      <p class="state__detail">読み込んでいます…</p>
    </div>

    <template v-else>
      <RecipeStats :stats="stats" />

      <RecipeFilterBar
        v-model:keyword="keyword"
        v-model:category-id="filters.categoryId"
        v-model:favorite-only="filters.favoriteOnly"
        v-model:max-minutes="filters.maxMinutes"
        v-model:sort-by="filters.sortBy"
        v-model:all-favorited="allFavorited"
        :categories="categories"
        :recent-keywords="recentKeywords"
        :has-results="filteredRecipes.length > 0"
        @reset="resetFilters"
      />

      <RecipeList :recipes="filteredRecipes">
        <template #item="{ recipe }">
          <RecipeCard
            :recipe="recipe"
            :category-name="recipeStore.categoryNameOf(recipe.categoryId)"
            :favorite="favoriteStore.has(recipe.id)"
            @toggle-favorite="favoriteStore.toggle"
            @open="openRecipe"
          />
        </template>

        <template #empty>
          <p v-if="hasActiveFilter">
            条件に合うレシピがありません。<br />
            <button type="button" class="btn btn--ghost" @click="resetFilters">
              条件をリセット
            </button>
          </p>
          <p v-else>レシピがまだありません。「＋ レシピを追加」から登録してください。</p>
        </template>
      </RecipeList>
    </template>
  </div>
</template>

<style scoped>
.recipe-list-view {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.page-head h1 {
  margin-bottom: 0.25rem;
}

/* RouterLink は <a> になるので、ボタンに見せるための調整 */
.page-head a.btn {
  text-decoration: none;
  white-space: nowrap;
}

.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  padding: 3rem 1rem;
  text-align: center;
}

.state--error {
  border: 1px solid rgb(var(--v-theme-error));
  border-radius: 4px;
}

.state__title {
  margin: 0;
  font-weight: 700;
  color: rgb(var(--v-theme-error));
}

.state__detail {
  margin: 0;
  font-size: 0.88rem;
  opacity: 0.85;
}
</style>
