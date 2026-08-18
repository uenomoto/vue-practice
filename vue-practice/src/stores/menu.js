/**
 * ============================================================
 *  stores/menu.js  /  @phase 6
 * ------------------------------------------------------------
 *  献立の状態と、サーバーとのやりとりをまとめる Pinia ストア。
 *
 *  【このファイルで学ぶこと】
 *    Sec3  : computed で2つのデータを突き合わせる（結合）
 *    Sec14 : ストアから別のストアを使う（recipes ストアへの依存）
 *    ・ 「1枠1レシピ」という制約を、POST と PUT の使い分けで表す
 *
 *  【設計の中心】
 *    サーバーが持っているのは recipeId だけ。画面が欲しいのは
 *    「その日の夕食は肉じゃが（40分・4人前）」という**結合済みの情報**。
 *    この変換を computed でやるのがこのストアの仕事。
 *    元データは正規化したまま、表示用の形は導出する、という考え方。
 * ============================================================
 */
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { menuApi } from '@/services/menuApi'
import { useRecipeStore } from '@/stores/recipes'

/**
 * 献立の枠。1日は朝・昼・夕の3つ。
 * 【なぜ配列で持つのか】画面で並べる順序がそのまま表現でき、
 *   v-for で回せる。オブジェクトだとキーの順序に頼ることになる。
 */
export const MEAL_SLOTS = [
  { value: 'breakfast', label: '朝', icon: 'mdi-weather-sunny' },
  { value: 'lunch', label: '昼', icon: 'mdi-white-balance-sunny' },
  { value: 'dinner', label: '夕', icon: 'mdi-weather-night' },
]

export const useMenuStore = defineStore('menu', () => {
  /* ── state ───────────────────────────────── */

  const entries = ref([])
  const isLoading = ref(false)
  const error = ref(null)
  const isLoaded = ref(false)

  /* ── getters ─────────────────────────────── */

  /**
   * 【Vue機能 / Sec3 / @p6】computed によるデータの結合
   *
   *   { "2026-08-18": { breakfast: {...}, dinner: {...} }, ... }
   *   という「日付 → 枠 → 献立」の辞書を作る。
   *
   * 【なぜ辞書にするのか】カレンダーは日付ごとに引く。
   *   配列のままだと、42日ぶんのセルそれぞれで find() が走り、
   *   42 × 献立件数 の走査になる。辞書にすれば1回で済む。
   *
   * 【なぜここでレシピを結合するのか】
   *   画面側で recipeStore.findById() を呼ぶこともできるが、
   *   それだとカレンダーもダイアログも同じ結合を書くことになる。
   *   ストアで1回やって、両方がその結果を使う。
   *
   * 【落とし穴】useRecipeStore() は**関数の中で**呼ぶ。
   *   モジュールのトップレベルで呼ぶと、Pinia がまだアプリに
   *   登録されていないタイミングで実行されうる。
   */
  const entriesByDate = computed(() => {
    const recipeStore = useRecipeStore()
    const map = {}

    for (const entry of entries.value) {
      const recipe = recipeStore.findById(entry.recipeId)

      // レシピが削除済みなら、その献立は表示できないので飛ばす
      if (!recipe) continue

      map[entry.date] ??= {}
      map[entry.date][entry.meal] = { ...entry, recipe }
    }

    return map
  })

  /** 指定日の献立（枠 → 献立 の辞書）。無ければ空オブジェクト */
  const entriesOf = computed(() => (dateKey) => entriesByDate.value[dateKey] ?? {})

  /* ── actions ─────────────────────────────── */

  async function fetchAll() {
    isLoading.value = true
    error.value = null

    try {
      entries.value = await menuApi.list()
      isLoaded.value = true
    } catch (e) {
      error.value = e.message
      throw e
    } finally {
      isLoading.value = false
    }
  }

  /** まだ読み込んでいなければ読み込む */
  async function ensureLoaded() {
    if (isLoaded.value || isLoading.value) return
    await fetchAll()
  }

  /** 生の配列から (date, meal) の組を探す（結合前なので削除済みレシピも拾える） */
  function findRaw(dateKey, meal) {
    return entries.value.find((entry) => entry.date === dateKey && entry.meal === meal) ?? null
  }

  /**
   * 【@p6】「1枠1レシピ」を POST と PUT の使い分けで表す
   *   同じ枠に既に献立があれば差し替え（PUT）、無ければ新規（POST）。
   * 【なぜ DELETE + POST にしないのか】id が変わってしまう。
   *   同じ枠は同じ id のまま中身だけ変わる、と考えるほうが素直。
   */
  async function setEntry({ dateKey, meal, recipeId, servings }) {
    const now = new Date().toISOString()
    const existing = findRaw(dateKey, meal)

    if (existing) {
      const updated = await menuApi.update(existing.id, {
        ...existing,
        recipeId,
        servings,
        updatedAt: now,
      })
      entries.value = entries.value.map((entry) => (entry.id === existing.id ? updated : entry))

      return updated
    }

    const created = await menuApi.create({
      date: dateKey,
      meal,
      recipeId,
      servings,
      createdAt: now,
      updatedAt: now,
    })
    entries.value = [...entries.value, created]

    return created
  }

  async function removeEntry(id) {
    await menuApi.remove(id)
    entries.value = entries.value.filter((entry) => entry.id !== id)
  }

  /** レシピが削除されたとき、それを使っている献立も消す */
  async function removeByRecipe(recipeId) {
    const targets = entries.value.filter((entry) => entry.recipeId === recipeId)

    // 【なぜ Promise.all なのか】互いに独立した削除なので、
    //   順番に await すると件数ぶん時間がかかる。
    await Promise.all(targets.map((entry) => menuApi.remove(entry.id)))

    entries.value = entries.value.filter((entry) => entry.recipeId !== recipeId)
  }

  return {
    entries,
    isLoading,
    error,
    isLoaded,
    entriesByDate,
    entriesOf,
    fetchAll,
    ensureLoaded,
    findRaw,
    setEntry,
    removeEntry,
    removeByRecipe,
  }
})
