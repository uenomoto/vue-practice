<script setup>
/**
 * ============================================================
 *  RecipeFilterBar.vue  /  @phase 3（Phase 2 から書き換え）
 * ------------------------------------------------------------
 *  検索・絞り込み・並び替えの操作パネル。
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : defineModel() を複数使う（引数付き v-model）
 *    Sec10 : v-model 修飾子 .number
 *
 *  【Phase 2 から何が消えたか】← ここが今回の見どころ
 *    Phase 2 では、項目ごとにこういう定型文を作っていた:
 *
 *      const props = defineProps({ filters: { type: Object, required: true } })
 *      const emit  = defineEmits(['update:filters'])
 *      function filterModel(key) {
 *        return computed({
 *          get: () => props.filters[key],
 *          set: (v) => emit('update:filters', { ...props.filters, [key]: v }),
 *        })
 *      }
 *      const categoryId = filterModel('categoryId')   // ×4
 *
 *    これが下の defineModel() 1行ずつに置き換わった。
 *    **やっていることは同じ**。defineModel は
 *    「prop + update: イベント + 書き込み可能 computed」の糖衣構文。
 *
 *  【責務の境界】（Phase 2 から変わらず）
 *    絞り込みの条件も、絞り込みの実行も、ここは持たない。
 * ============================================================
 */
import { computed } from 'vue'

import BaseTextField from '@/components/base/BaseTextField.vue'
import { formatMinutes } from '@/utils/format'

/**
 * 【Vue機能 / Sec10 / @p3】引数付きの defineModel()
 *   defineModel('categoryId') は
 *     ・categoryId という prop
 *     ・update:categoryId というイベント
 *   を作る。親側は v-model:category-id="..." と書ける。
 *
 * 【なぜ複数持てるのか】v-model は「特定の名前の prop とイベントの組」に
 *   すぎないので、名前を変えればいくつでも共存できる。
 *   引数なしの defineModel() は modelValue という既定の名前を使うだけ。
 */
const keyword = defineModel('keyword', { type: String, default: '' })
const categoryId = defineModel('categoryId', { type: String, default: 'all' })
const favoriteOnly = defineModel('favoriteOnly', { type: Boolean, default: false })
const maxMinutes = defineModel('maxMinutes', { type: Number, default: 120 })
const sortBy = defineModel('sortBy', { type: String, default: 'newest' })
const allFavorited = defineModel('allFavorited', { type: Boolean, default: false })

defineProps({
  categories: { type: Array, default: () => [] },
  recentKeywords: { type: Array, default: () => [] },
  hasResults: { type: Boolean, default: false },
})

const emit = defineEmits(['reset'])

// 【Phase 2 からの回収】ここは以前 formatMinutes(Number(maxMinutes.value)) だった。
//   テンプレート側で v-model.number を使うようにしたので、
//   maxMinutes は最初から数値。Number() での変換が要らなくなった。
const maxMinutesLabel = computed(() => formatMinutes(maxMinutes.value))
</script>

<template>
  <section class="filters">
    <!--
      【Phase 2 からの回収 / @p3】自作の BaseTextField に v-model で繋ぐ
      素の <input> と同じ書き味のまま、中身は defineModel() で作られている。
      【なぜ .trim を付けないのか】検索欄は入力の途中経過をそのまま扱いたい。
        .trim は末尾の空白を1文字ごとに削るので、単語の区切りに
        スペースを打てなくなる。前後の空白を落とすのは、絞り込みを
        計算する側（親の computed）で trim() すれば足りる。
    -->
    <BaseTextField
      v-model="keyword"
      label="キーワード"
      type="search"
      placeholder="肉じゃが、作り置き…"
    />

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
      <!--
        【Vue機能 / Sec10 / @p3】v-model 修飾子 .number
        素の <input> の値は常に文字列。.number を付けると
        Vue が数値へ変換してから代入してくれる。
        【なぜ効くのか】特別な魔法ではなく、v-model が展開されるときに
          Number() 相当の変換が挟まるだけ。
        【実験】.number を外すと maxMinutesLabel が "NaN" ではなく
          文字列のまま扱われ、絞り込みの比較（>）が文字列比較になって
          意図しない結果になる。
      -->
      <input v-model.number="maxMinutes" type="range" min="10" max="120" step="5" />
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
        <input v-model="allFavorited" type="checkbox" :disabled="!hasResults" />
        <span>表示中をすべてお気に入り</span>
      </label>

      <button type="button" class="btn btn--ghost" @click="emit('reset')">条件をリセット</button>
    </div>

    <div v-if="recentKeywords.length > 0" class="recent">
      <span class="recent__label">最近の検索</span>
      <button
        v-for="word in recentKeywords"
        :key="word"
        type="button"
        class="tag tag--button"
        @click="keyword = word"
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
