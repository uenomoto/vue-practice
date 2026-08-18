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
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import RecipeCard from '@/components/recipe/RecipeCard.vue'
import RecipeFormDialog from '@/components/recipe/RecipeFormDialog.vue'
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

// フィルタパネルの開閉。v-show で使う（Sec4 / @p1）
const isFilterOpen = ref(true)

// 【@p5】レシピ追加モーダルの開閉。ページ遷移をやめてここで持つ
const isFormOpen = ref(false)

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
  <div class="d-flex flex-column ga-4">
    <header class="page-head">
      <div>
        <h1 class="text-h4">レシピ一覧</h1>
        <p class="text-body-2 text-medium-emphasis">
          キーワード・カテゴリ・調理時間で絞り込めます。
        </p>
      </div>

      <!--
        【@p5】遷移ではなくモーダルを開く
        Phase 4.5 までは :to="{ name: 'recipe-create' }" で画面を移していた。
        一覧を見ながら追加できるほうが自然なので、モーダルに変えた。
      -->
      <v-btn color="primary" prepend-icon="mdi-plus" @click="isFormOpen = true">
        レシピを追加
      </v-btn>
    </header>

    <!--
      【Vue機能 / Sec4 / @p4】通信の3状態を描き分ける
      【なぜ「データが空かどうか」だけで判断しないのか】
        読み込み中もデータは空。区別しないと、開いた瞬間に
        「レシピがありません」が一瞬出てしまう。
    -->
    <v-alert v-if="error" type="error" variant="tonal" title="読み込みに失敗しました">
      <p class="mb-3">{{ error }}</p>
      <v-btn color="error" size="small" @click="recipeStore.fetchAll()">再読み込み</v-btn>
    </v-alert>

    <div v-else-if="isLoading && recipes.length === 0" class="text-center pa-12">
      <v-progress-circular indeterminate color="primary" />
      <p class="text-body-2 text-medium-emphasis mt-3 mb-0">読み込んでいます…</p>
    </div>

    <template v-else>
      <RecipeStats :stats="stats" />

      <!--
        【Vue機能 / Sec3 / @p1】v-on の省略記法 @
        @click は v-on:click と同じ。
      -->
      <v-btn
        variant="text"
        size="small"
        class="align-self-start"
        :prepend-icon="isFilterOpen ? 'mdi-chevron-up' : 'mdi-chevron-down'"
        @click="isFilterOpen = !isFilterOpen"
      >
        {{ isFilterOpen ? 'フィルタを隠す' : 'フィルタを表示' }}
      </v-btn>

      <!--
        【Vue機能 / Sec4 / @p1】v-show
        【比較】v-if との違い
          ・v-if   : 条件が false のとき DOM ごと作らない／捨てる
          ・v-show : DOM は常にあり、display: none を切り替えるだけ
          開閉を頻繁に繰り返すここは v-show が向く（作り直しのコストがない）。
        【実験】DevTools の Elements で、閉じても要素が残っていることを確認する。
        【落とし穴】コンポーネントに v-show を付けると、そのルート要素に
          display:none が付く。ルート要素が複数だと効かない。
      -->
      <RecipeFilterBar
        v-show="isFilterOpen"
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
          <template v-if="hasActiveFilter">
            <p class="mb-3">条件に合うレシピがありません。</p>
            <v-btn variant="tonal" size="small" @click="resetFilters">条件をリセット</v-btn>
          </template>
          <p v-else class="mb-0">レシピがまだありません。「レシピを追加」から登録してください。</p>
        </template>
      </RecipeList>
    </template>

    <!--
      追加モーダル。:recipe を渡さないので「新規作成」モードになる。
      保存が終わるとストアが更新され、一覧は computed 経由で自動的に追従する。
    -->
    <RecipeFormDialog v-model="isFormOpen" />
  </div>
</template>

<style scoped>
.page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}
</style>
