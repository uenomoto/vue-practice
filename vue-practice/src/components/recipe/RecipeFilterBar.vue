<script setup>
/**
 * ============================================================
 *  RecipeFilterBar.vue  /  @phase 2
 * ------------------------------------------------------------
 *  検索・絞り込み・並び替えの操作パネル。
 *
 *  【このファイルで学ぶこと】
 *    Sec6 : props は読み取り専用。変更は emit で親に依頼する
 *    Sec3 : 書き込み可能な computed を「props ⇔ emit」の変換に使う
 *    Sec4 : v-show / v-if
 *
 *  【責務の境界】
 *    ・絞り込みの**条件を持たない**。持っているのは親（RecipeListView）
 *    ・絞り込みの**実行もしない**。ここは入力を受け取って伝えるだけ
 * ============================================================
 */
import { computed } from 'vue'

import { formatMinutes } from '@/utils/format'

const props = defineProps({
  keyword: { type: String, default: '' },
  // filters は { categoryId, favoriteOnly, maxMinutes, sortBy } の形
  filters: { type: Object, required: true },
  categories: { type: Array, default: () => [] },
  recentKeywords: { type: Array, default: () => [] },
  // 表示中が全部お気に入りかどうか（親の書き込み可能 computed の値）
  allFavorited: { type: Boolean, default: false },
  hasResults: { type: Boolean, default: false },
})

const emit = defineEmits(['update:keyword', 'update:filters', 'update:allFavorited', 'reset'])

/**
 * 【Vue機能 / Sec6 / @p2】props は書き換えられない
 * 【落とし穴】props.keyword = value と書くと Vue が警告を出す。
 *   さらに厄介なのは props.filters.categoryId = value のほうで、
 *   これは**警告も出ずに動いてしまう**（中身までは監視していないため）。
 *   動くからこそ危ない。どこで値が変わったのか追えなくなる。
 *
 * 【なぜ書き込み可能な computed を挟むのか】
 *   <input v-model="..."> は「読む」と「書く」の両方を要求する。
 *   props は読むだけなので、そのままでは v-model に繋げない。
 *   get で props を読み、set で emit する computed を作れば橋渡しできる。
 */
const keywordModel = computed({
  get: () => props.keyword,
  set: (value) => emit('update:keyword', value),
})

const allFavoritedModel = computed({
  get: () => props.allFavorited,
  set: (value) => emit('update:allFavorited', value),
})

/**
 * filters の各項目ぶんの「読み書き変換」をまとめて作る小さな工場。
 *
 * 【なぜ工場にしたのか】4項目それぞれに同じ形の computed が要る。
 *   4回コピペするより、差分（キー名）だけを引数にしたほうが直しやすい。
 * 【なぜ新しいオブジェクトを emit するのか】props.filters を直接書き換えず、
 *   コピーを作って渡す。変更が必ず親を経由するので流れが追える。
 * 【TODO(p3)】defineModel() を使うと、この定型文がまるごと不要になる。
 *   Phase 3 で「同じことが1行で書ける」を体験する。
 */
function filterModel(key) {
  return computed({
    get: () => props.filters[key],
    set: (value) => emit('update:filters', { ...props.filters, [key]: value }),
  })
}

const categoryId = filterModel('categoryId')
const favoriteOnly = filterModel('favoriteOnly')
const maxMinutes = filterModel('maxMinutes')
const sortBy = filterModel('sortBy')

// 【落とし穴 / @p2】素の <input type="range"> の v-model は **文字列** を返す。
//   Number() を挟まないと formatMinutes が数値として扱えない。
//   Phase 3 で v-model.number 修飾子を使うと、この変換が不要になる。
const maxMinutesLabel = computed(() => formatMinutes(Number(maxMinutes.value)))
</script>

<template>
  <section class="filters">
    <label class="field">
      <span class="field__label">キーワード</span>
      <!--
        【Vue機能 / Sec3 / @p2】v-model は「値のバインド」＋「入力の受け取り」
        ここでは書き込み可能な computed に繋いでいるので、
        入力のたびに set() が走り、親へ emit される。
        TODO(p3): .trim 修飾子と自作の BaseTextField（defineModel）に置き換える
      -->
      <input v-model="keywordModel" type="search" placeholder="肉じゃが、作り置き…" />
    </label>

    <label class="field">
      <span class="field__label">カテゴリ</span>
      <select v-model="categoryId">
        <option value="all">すべて</option>
        <option v-for="category in categories" :key="category.id" :value="category.id">
          {{ category.name }}
        </option>
      </select>
    </label>

    <label class="field">
      <span class="field__label">
        調理時間 <em class="field__hint">{{ maxMinutesLabel }}以内</em>
      </span>
      <input v-model="maxMinutes" type="range" min="10" max="120" step="5" />
    </label>

    <label class="field">
      <span class="field__label">並び替え</span>
      <select v-model="sortBy">
        <option value="newest">新しい順</option>
        <option value="time">調理時間が短い順</option>
        <option value="difficulty">やさしい順</option>
      </select>
    </label>

    <div class="filters__checks">
      <label class="check">
        <input v-model="favoriteOnly" type="checkbox" />
        <span>お気に入りのみ</span>
      </label>

      <label class="check">
        <input v-model="allFavoritedModel" type="checkbox" :disabled="!hasResults" />
        <span>表示中をすべてお気に入り</span>
      </label>

      <!-- 値を持たない「起きたこと」だけの通知なので、payload なしで emit する -->
      <button type="button" class="btn btn--ghost" @click="emit('reset')">条件をリセット</button>
    </div>

    <div v-if="recentKeywords.length > 0" class="recent">
      <span class="recent__label">最近の検索</span>
      <button
        v-for="word in recentKeywords"
        :key="word"
        type="button"
        class="tag tag--button"
        @click="keywordModel = word"
      >
        {{ word }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  gap: 1rem;
  padding: 1.1rem;
  border: 1px solid rgba(128, 128, 128, 0.25);
  border-radius: 4px;
}

.filters__checks,
.recent {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}

.recent__label {
  font-size: 0.75rem;
  opacity: 0.7;
}
</style>
