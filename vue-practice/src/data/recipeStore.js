/**
 * ============================================================
 *  recipeStore.js  /  @phase 3
 * ------------------------------------------------------------
 *  複数の画面から共有される状態を置く、いちばん素朴なストア。
 *
 *  【なぜ必要になったのか】
 *    Phase 2 までは画面が1つだったので、状態は RecipeListView.vue に
 *    置いておけば足りた。Phase 3 で一覧・詳細・編集の3画面になった瞬間、
 *    「どの画面から見ても同じレシピ一覧」が必要になる。
 *    画面をまたぐ状態は、画面の外に置くしかない。
 *
 *  【なぜこれで動くのか】
 *    ref() をモジュールのトップレベル（関数の外）に書いている。
 *    ES モジュールは初回 import のときに1度だけ評価され、以降は
 *    同じインスタンスが使い回される。つまりこの ref はアプリ全体で1つ。
 *
 *  【TODO(p4): これを Pinia に置き換える】
 *    素朴な作りなので、次の弱点がある。Phase 4 で Pinia がどう解決するかを見る。
 *      1. Vue DevTools に出てこない（状態の変化を追えない）
 *      2. どこからでも直接書き換えられる（変更経路を強制できない）
 *      3. サーバーサイドレンダリングだと、リクエスト間で状態が共有されてしまう
 *      4. ストア同士が依存し合うときの書き方が決まっていない
 * ============================================================
 */
import { ref } from 'vue'

import { sampleRecipes } from './sampleRecipes'

/**
 * 【落とし穴 / @p3】structuredClone で深いコピーを作っている
 *   [...sampleRecipes] だと配列は複製されるが、中のレシピ **オブジェクトは
 *   共有されたまま**。Phase 3 では編集機能が入るので、そのままだと
 *   import 元（db.seed.json 由来のオブジェクト）を書き換えてしまう。
 *   浅いコピーと深いコピーの違いが実害になる、典型的な場面。
 */
export const recipes = ref(structuredClone(sampleRecipes))

// TODO(p4): localStorage で永続化する（今はリロードで消える）
export const favoriteIds = ref([])

/* ────────────────────────────────────────────
   参照
   ──────────────────────────────────────────── */

/**
 * 【落とし穴 / @p3】id は文字列で比較する
 *   route.params.id は Vue Router では **常に文字列**。
 *   もし id を数値で持っていると recipe.id === route.params.id が
 *   常に false になる。db.seed.json の id を "r1" のような
 *   文字列にしてあるのは、この事故を構造的に防ぐため。
 */
export function findRecipe(id) {
  return recipes.value.find((recipe) => recipe.id === id) ?? null
}

export function isFavorite(id) {
  return favoriteIds.value.includes(id)
}

/* ────────────────────────────────────────────
   更新
   ──────────────────────────────────────────── */

export function toggleFavorite(id) {
  favoriteIds.value = isFavorite(id)
    ? favoriteIds.value.filter((favoriteId) => favoriteId !== id)
    : [...favoriteIds.value, id]
}

export function setFavorites(ids) {
  favoriteIds.value = [...new Set(ids)]
}

/** 空のレシピ。新規作成フォームの初期値に使う */
export function createEmptyRecipe() {
  return {
    id: '',
    title: '',
    categoryId: 'washoku',
    description: '',
    imageUrl: '',
    servings: 2,
    cookingMinutes: 30,
    difficulty: 1,
    tags: [],
    ingredients: [],
    steps: [],
    note: '',
    createdAt: '',
    updatedAt: '',
  }
}

export function addRecipe(input) {
  const now = new Date().toISOString()
  const recipe = {
    ...createEmptyRecipe(),
    ...input,
    // TODO(p4): サーバー（json-server）に採番させる
    id: `local-${Date.now()}`,
    createdAt: now,
    updatedAt: now,
  }

  recipes.value = [recipe, ...recipes.value]
  return recipe
}

export function updateRecipe(id, patch) {
  recipes.value = recipes.value.map((recipe) =>
    recipe.id === id ? { ...recipe, ...patch, id, updatedAt: new Date().toISOString() } : recipe,
  )

  return findRecipe(id)
}

export function removeRecipe(id) {
  recipes.value = recipes.value.filter((recipe) => recipe.id !== id)
  favoriteIds.value = favoriteIds.value.filter((favoriteId) => favoriteId !== id)
}
