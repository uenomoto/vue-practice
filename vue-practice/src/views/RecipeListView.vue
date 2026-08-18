<script setup>
/**
 * ============================================================
 *  RecipeListView.vue  /  @phase 3（Phase 2 から更新）
 * ------------------------------------------------------------
 *  レシピ一覧画面。絞り込みの判断と、詳細画面への橋渡しを担う。
 *
 *  【Phase 2 から何が変わったか】
 *    1. recipes と favoriteIds を **共有ストアへ移した**
 *       画面が1つだったときは、この画面が持っていれば足りた。
 *       詳細・編集ができた今は「どの画面から見ても同じ一覧」が要る。
 *    2. フィルタの受け渡しが **複数の v-model** になった
 *       Phase 2 の :filters + @update:filters が
 *       v-model:category-id のような形に置き換わった。
 *    3. カードのクリックが「手順の開閉」から「詳細へ遷移」になった
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : 引数付き v-model を複数使う
 *    Sec13 : useRouter によるプログラムからの遷移、RouterLink
 * ============================================================
 */
import { computed, reactive, ref, watch, watchEffect } from 'vue'
import { useRouter } from 'vue-router'

import RecipeCard from '@/components/recipe/RecipeCard.vue'
import RecipeFilterBar from '@/components/recipe/RecipeFilterBar.vue'
import RecipeList from '@/components/recipe/RecipeList.vue'
import RecipeStats from '@/components/recipe/RecipeStats.vue'
import { favoriteIds, isFavorite, recipes, setFavorites, toggleFavorite } from '@/data/recipeStore'
import { categories } from '@/data/sampleRecipes'
import { formatMinutes } from '@/utils/format'

const router = useRouter()

/* ────────────────────────────────────────────
   1. この画面だけの状態
   ──────────────────────────────────────────── */

// 【なぜこれらはストアに移さないのか】
//   検索条件や開閉状態は「この画面をどう見るか」の話で、
//   他の画面には関係がない。共有する必要がないものは画面に置いておく。
const keyword = ref('')

const filters = reactive({
  categoryId: 'all',
  favoriteOnly: false,
  maxMinutes: 120,
  sortBy: 'newest',
})

const isFilterOpen = ref(true)
const recentKeywords = ref([])

/* ────────────────────────────────────────────
   2. フィルタ条件の保存と復元
   ──────────────────────────────────────────── */

const STORAGE_KEY = 'recipe-box:filters'

const saved = localStorage.getItem(STORAGE_KEY)
if (saved) {
  try {
    // 【なぜ Object.assign なのか】filters = JSON.parse(...) と再代入すると
    //   reactive が作ったプロキシごと差し替わってしまい、リアクティブでなくなる。
    Object.assign(filters, JSON.parse(saved))
  } catch {
    localStorage.removeItem(STORAGE_KEY)
  }
}

// watchEffect は中で読んだ値を自動で監視対象にする（Sec3 / @p1）
watchEffect(() => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filters))
})

// 【落とし穴】1文字打つたびに走るので「カ」「カレ」「カレー」が全部積まれる。
//             TODO(p4): 入力が落ち着いてから走るよう debounce する
watch(keyword, (value) => {
  const word = value.trim()
  if (!word) return

  recentKeywords.value = [word, ...recentKeywords.value.filter((k) => k !== word)].slice(0, 5)
})

/* ────────────────────────────────────────────
   3. 導出される値
   ──────────────────────────────────────────── */

const hasActiveFilter = computed(
  () =>
    keyword.value.trim() !== '' ||
    filters.categoryId !== 'all' ||
    filters.favoriteOnly ||
    filters.maxMinutes < 120,
)

// computed は依存が変わるまで結果をキャッシュする（Sec3 / @p1）
const filteredRecipes = computed(() => {
  const query = keyword.value.trim().toLowerCase()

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
    return list.length > 0 && list.every((recipe) => isFavorite(recipe.id))
  },
  set(shouldFavorite) {
    const targetIds = filteredRecipes.value.map((recipe) => recipe.id)

    setFavorites(
      shouldFavorite
        ? [...favoriteIds.value, ...targetIds]
        : favoriteIds.value.filter((id) => !targetIds.includes(id)),
    )
  },
})

/* ────────────────────────────────────────────
   4. 操作
   ──────────────────────────────────────────── */

function resetFilters() {
  keyword.value = ''
  // reactive は再代入できないので、プロパティを個別に戻す
  filters.categoryId = 'all'
  filters.favoriteOnly = false
  filters.maxMinutes = 120
  filters.sortBy = 'newest'
}

// 【Vue機能 / Sec13 / @p3】プログラムからの遷移
// 【比較】RouterLink はテンプレートに書く宣言的な遷移、
//   router.push() は処理の途中で条件を見て飛ばしたいときに使う。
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

      <!-- RouterLink は <a> を描く。中クリックや「新しいタブで開く」も効く -->
      <RouterLink :to="{ name: 'recipe-create' }" class="btn">＋ レシピを追加</RouterLink>
    </header>

    <RecipeStats :stats="stats" />

    <button type="button" class="btn btn--ghost" @click="isFilterOpen = !isFilterOpen">
      {{ isFilterOpen ? 'フィルタを隠す' : 'フィルタを表示' }}
    </button>

    <!--
      【Vue機能 / Sec10 / @p3】引数付き v-model を複数まとめて使う

      v-model:category-id="filters.categoryId" は
        :category-id="filters.categoryId"
        @update:category-id="filters.categoryId = $event"
      の略記。Phase 2 では下の行を全部手で書いていた:

        :filters="filters"
        @update:filters="Object.assign(filters, $event)"

      子側が defineModel('categoryId') を宣言したことで、
      項目ごとに直接繋げるようになった。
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
      <!-- スコープ付き slot。繰り返しは RecipeList、1件の見た目はここ -->
      <template #item="{ recipe }">
        <RecipeCard
          :recipe="recipe"
          :category-name="categories.find((c) => c.id === recipe.categoryId)?.name ?? ''"
          :favorite="isFavorite(recipe.id)"
          @toggle-favorite="toggleFavorite"
          @open="openRecipe"
        />
      </template>

      <template #empty>
        <p v-if="hasActiveFilter">
          条件に合うレシピがありません。<br />
          <button type="button" class="btn btn--ghost" @click="resetFilters">条件をリセット</button>
        </p>
        <p v-else>レシピがまだありません。「＋ レシピを追加」から登録してください。</p>
      </template>
    </RecipeList>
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
</style>
