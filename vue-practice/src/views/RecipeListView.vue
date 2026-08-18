<script setup>
/**
 * ============================================================
 *  RecipeListView.vue  /  @phase 2
 * ------------------------------------------------------------
 *  レシピ一覧画面。**状態を持ち、判断を下す**役割に専念する。
 *
 *  【このファイルで学ぶこと】
 *    Sec5 : <script setup> は import しただけでコンポーネント登録が済む
 *    Sec6 : props を渡し、emit を受け取る（データは下へ、通知は上へ）
 *    Sec9 : スコープ付き slot を「使う側」から書く
 *
 *  【Phase 1 から何が変わったか】
 *    見た目と挙動は**1ミリも変えていない**。変えたのは置き場所だけ。
 *    550行 → 約130行。減った分は下の6コンポーネントに移った。
 *
 *      RecipeStats.vue        集計の表示
 *      RecipeFilterBar.vue    絞り込みの操作パネル
 *      RecipeQuickAddForm.vue 簡易登録フォーム
 *      RecipeList.vue         並べ方と空状態
 *        └ RecipeCard.vue     1件の見た目
 *            ├ BaseCard.vue            カードの器（v-card のラッパー）
 *            ├ BaseBadge.vue           カテゴリ名の丸バッジ
 *            └ BaseDifficultyMeter.vue 難易度の★とバー
 *
 *  【この分割で何が良くなったのか】
 *    ・1画面の全体像が最初の画面に収まるようになった
 *    ・「どこを直せばいいか」がファイル名で分かるようになった
 *    ・カードや器を、別の画面（お気に入り一覧など）で使い回せるようになった
 *    TODO(p3): /favorites でこの RecipeList をそのまま再利用する
 *
 *  【残っている状態はここに集約】
 *    recipes / keyword / filters / favoriteIds / expandedId
 *    → 複数の子が必要とする値だけを親が持つ、が分割の判断基準。
 * ============================================================
 */
import { computed, reactive, ref, watch, watchEffect } from 'vue'

import RecipeFilterBar from '@/components/recipe/RecipeFilterBar.vue'
import RecipeList from '@/components/recipe/RecipeList.vue'
import RecipeCard from '@/components/recipe/RecipeCard.vue'
import RecipeQuickAddForm from '@/components/recipe/RecipeQuickAddForm.vue'
import RecipeStats from '@/components/recipe/RecipeStats.vue'
import { categories, sampleRecipes } from '@/data/sampleRecipes'
import { formatMinutes } from '@/utils/format'

/**
 * 【Vue機能 / Sec5 / @p2】コンポーネントの登録
 *   <script setup> では **import しただけで登録が済む**。
 *   Options API のように components: { RecipeCard } を書く必要がない。
 * 【比較】main.js で app.component('RecipeCard', ...) とすれば全画面で
 *   使えるグローバル登録もできる。ただし
 *   「どこから来たコンポーネントか」がテンプレートから追えなくなり、
 *   使っていなくてもバンドルに含まれてしまう。
 *   基本はこのローカル登録（import）を使う。
 */

/* ────────────────────────────────────────────
   1. 状態（state）
   ──────────────────────────────────────────── */

const recipes = ref([...sampleRecipes])
const keyword = ref('')

const filters = reactive({
  categoryId: 'all',
  favoriteOnly: false,
  maxMinutes: 120,
  sortBy: 'newest',
})

// TODO(p4): Pinia ストアに移し、localStorage で永続化する
const favoriteIds = ref([])
const isFilterOpen = ref(true)
const expandedId = ref(null)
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
   3. 導出される値（computed）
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
    if (filters.favoriteOnly && !favoriteIds.value.includes(recipe.id)) return false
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

// 書き込み可能な computed（Sec3 / @p1）。子には値だけ渡し、
// 変更の通知は @update:all-favorited で受け取る。
const allFavorited = computed({
  get() {
    const list = filteredRecipes.value
    return list.length > 0 && list.every((recipe) => favoriteIds.value.includes(recipe.id))
  },
  set(shouldFavorite) {
    const targetIds = filteredRecipes.value.map((recipe) => recipe.id)

    favoriteIds.value = shouldFavorite
      ? [...new Set([...favoriteIds.value, ...targetIds])]
      : favoriteIds.value.filter((id) => !targetIds.includes(id))
  },
})

/* ────────────────────────────────────────────
   4. 操作
   ──────────────────────────────────────────── */

function isFavorite(id) {
  return favoriteIds.value.includes(id)
}

function toggleFavorite(id) {
  favoriteIds.value = isFavorite(id)
    ? favoriteIds.value.filter((favoriteId) => favoriteId !== id)
    : [...favoriteIds.value, id]
}

function toggleExpand(id) {
  expandedId.value = expandedId.value === id ? null : id
}

function categoryNameOf(categoryId) {
  return categories.find((category) => category.id === categoryId)?.name ?? ''
}

function resetFilters() {
  keyword.value = ''
  // reactive は再代入できないので、プロパティを個別に戻す
  filters.categoryId = 'all'
  filters.favoriteOnly = false
  filters.maxMinutes = 120
  filters.sortBy = 'newest'
}

function addRecipe({ title, categoryId, cookingMinutes }) {
  recipes.value = [
    {
      id: `local-${Date.now()}`,
      title,
      categoryId,
      description: '',
      imageUrl: '',
      servings: 2,
      cookingMinutes,
      difficulty: 1,
      tags: [],
      ingredients: [],
      steps: [],
      note: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    ...recipes.value,
  ]
}
</script>

<template>
  <div class="recipe-list-view">
    <header class="page-head">
      <h1 class="text-h4">レシピ一覧</h1>
      <p class="text-body-2 text-medium-emphasis">キーワード・カテゴリ・調理時間で絞り込めます。</p>
    </header>

    <RecipeStats :stats="stats" />

    <button type="button" class="btn btn--ghost" @click="isFilterOpen = !isFilterOpen">
      {{ isFilterOpen ? 'フィルタを隠す' : 'フィルタを表示' }}
    </button>

    <!--
      【Vue機能 / Sec6 / @p2】props を渡し、emit を受け取る
      「データは下へ（:xxx）、通知は上へ（@xxx）」が Vue の基本の流れ。

      【なぜ v-model:keyword と書かないのか】
        v-model:keyword="keyword" は
        :keyword="keyword" + @update:keyword="keyword = $event" の略記。
        いまは省略せずに書いて、中で何が起きているかを見えるようにしている。
        TODO(p3): defineModel() と合わせて v-model 版に書き換える
    -->
    <RecipeFilterBar
      v-show="isFilterOpen"
      :keyword="keyword"
      :filters="filters"
      :categories="categories"
      :recent-keywords="recentKeywords"
      :all-favorited="allFavorited"
      :has-results="filteredRecipes.length > 0"
      @update:keyword="keyword = $event"
      @update:filters="Object.assign(filters, $event)"
      @update:all-favorited="allFavorited = $event"
      @reset="resetFilters"
    />

    <!-- 子が emit した payload は $event で受け取れる -->
    <RecipeQuickAddForm :categories="categories" @submit="addRecipe" />

    <RecipeList :recipes="filteredRecipes">
      <!--
        【Vue機能 / Sec9 / @p2】スコープ付き slot を受け取る
        #item は v-slot:item の略記。
        ="{ recipe }" で、子が :recipe として渡してくれた値を分割代入している。
        繰り返すのは RecipeList、1件をどう描くかを決めるのはここ、という分担。
      -->
      <template #item="{ recipe }">
        <RecipeCard
          :recipe="recipe"
          :category-name="categoryNameOf(recipe.categoryId)"
          :favorite="isFavorite(recipe.id)"
          :expanded="expandedId === recipe.id"
          @toggle-favorite="toggleFavorite"
          @toggle-expand="toggleExpand"
        />
      </template>

      <!-- 名前付き slot。0件のときだけ描かれる -->
      <template #empty>
        <p v-if="hasActiveFilter">
          条件に合うレシピがありません。<br />
          <button type="button" class="btn btn--ghost" @click="resetFilters">条件をリセット</button>
        </p>
        <p v-else>レシピがまだありません。上のフォームから追加してみてください。</p>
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

.page-head h1 {
  margin-bottom: 0.25rem;
}
</style>
