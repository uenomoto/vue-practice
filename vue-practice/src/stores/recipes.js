/**
 * ============================================================
 *  stores/recipes.js  /  @phase 4
 * ------------------------------------------------------------
 *  レシピの状態と、サーバーとのやりとりをまとめる Pinia ストア。
 *
 *  【このファイルで学ぶこと】
 *    ・ defineStore の Setup Stores 記法
 *    ・ 読み込み中 / エラー / 成功 の3状態を持つこと
 *    ・ async な action の書き方
 *
 *  【Phase 3 の素朴なストア（data/recipeStore.js）と比べて何が変わったか】
 *    あちらのファイル冒頭に書いた弱点4つが、それぞれこう解決される:
 *
 *      1. DevTools に出てこない
 *         → Pinia タブに出る。状態の変化を時系列で追え、巻き戻せる
 *      2. どこからでも直接書き換えられる
 *         → action として名前が付くので「誰がいつ変えたか」が追える
 *      3. SSR でリクエスト間に状態が漏れる
 *         → createPinia() がアプリ単位でインスタンスを作るので混ざらない
 *      4. ストア同士の依存の書き方が決まっていない
 *         → 中で別の useXxxStore() を呼ぶだけ（favorites ストアで実演）
 *
 *  【Setup Stores とは】
 *    defineStore の第2引数に「関数」を渡す書き方。中身は <script setup> と同じ。
 *      ref()      → state
 *      computed() → getters
 *      function   → actions
 *    と素直に対応するので、コンポーネントで覚えたことがそのまま使える。
 * ============================================================
 */
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { categoryApi, recipeApi } from '@/services/recipeApi'

export const useRecipeStore = defineStore('recipes', () => {
  /* ── state ───────────────────────────────── */

  const recipes = ref([])
  const categories = ref([])

  // 【なぜ3つの状態を持つのか / @p4】
  //   通信は「まだ来ていない」「失敗した」「届いた」の3つを取りうる。
  //   データの有無だけで判断すると、読み込み中と0件を区別できず、
  //   一瞬「レシピがありません」と出てしまう。
  const isLoading = ref(false)
  const error = ref(null)

  // 一度読み込んだかどうか。画面を移動するたびに取り直さないため
  const isLoaded = ref(false)

  /* ── getters ─────────────────────────────── */

  const recipeCount = computed(() => recipes.value.length)

  const categoryNameOf = computed(
    () => (categoryId) => categories.value.find((c) => c.id === categoryId)?.name ?? '',
  )

  /* ── actions ─────────────────────────────── */

  /**
   * 【Vue機能 / @p4】async な action
   * 【なぜ try / catch / finally なのか】
   *   finally は成功しても失敗しても必ず走る。読み込み中フラグを
   *   ここで下ろさないと、失敗したときフラグが立ちっぱなしになり
   *   スピナーが回り続ける。
   */
  async function fetchAll() {
    isLoading.value = true
    error.value = null

    try {
      // 2本のリクエストは互いに独立しているので並列で投げる。
      // 順番に await すると、単純に2倍の時間がかかる。
      const [recipeList, categoryList] = await Promise.all([recipeApi.list(), categoryApi.list()])

      recipes.value = recipeList
      categories.value = categoryList
      isLoaded.value = true
    } catch (e) {
      error.value = e.message
      // 【なぜ握りつぶさないのか】ここで再 throw しておくと、
      //   ナビゲーションガードなど呼び出し側でも失敗を検知できる。
      throw e
    } finally {
      isLoading.value = false
    }
  }

  /** まだ読み込んでいなければ読み込む。読み込み済みなら何もしない */
  async function ensureLoaded() {
    if (isLoaded.value || isLoading.value) return
    await fetchAll()
  }

  /**
   * 【落とし穴 / @p4】id は文字列で比較する
   *   route.params.id は常に文字列。json-server が採番する id も文字列。
   *   数値で持つと === が常に false になる。
   */
  function findById(id) {
    return recipes.value.find((recipe) => recipe.id === id) ?? null
  }

  async function create(input) {
    // id / createdAt / updatedAt はサーバーに任せる…が、json-server は
    // 送った値をそのまま保存するだけなので、ここで日時を付けておく
    const now = new Date().toISOString()
    const payload = { ...input, createdAt: now, updatedAt: now }
    delete payload.id // 【落とし穴】空の id を送ると json-server がそれを採用してしまう

    const created = await recipeApi.create(payload)
    recipes.value = [created, ...recipes.value]

    return created
  }

  async function update(id, input) {
    const payload = { ...input, id, updatedAt: new Date().toISOString() }
    const updated = await recipeApi.update(id, payload)

    recipes.value = recipes.value.map((recipe) => (recipe.id === id ? updated : recipe))

    return updated
  }

  async function remove(id) {
    await recipeApi.remove(id)
    recipes.value = recipes.value.filter((recipe) => recipe.id !== id)
  }

  /**
   * 【なぜ return するものを明示するのか / @p4】
   *   Setup Stores では、返したものだけが外から使える。
   *   内部だけで使うヘルパーは返さないでおけば、
   *   「外から触ってよいもの」を意図的に絞れる。
   */
  return {
    recipes,
    categories,
    isLoading,
    error,
    isLoaded,
    recipeCount,
    categoryNameOf,
    fetchAll,
    ensureLoaded,
    findById,
    create,
    update,
    remove,
  }
})
