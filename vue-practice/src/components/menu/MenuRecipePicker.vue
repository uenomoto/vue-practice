<script setup>
/**
 * ============================================================
 *  MenuRecipePicker.vue  /  @phase 6
 * ------------------------------------------------------------
 *  献立に入れるレシピを選ぶ。検索付きの一覧。
 *
 *  【このファイルで学ぶこと】
 *    Sec8 : useTemplateRef() で DOM 要素を掴む
 *    Sec8 : nextTick() —「描画が終わってから」操作する
 *    Sec3 : computed による絞り込み
 *
 *  【なぜ独立したコンポーネントにするのか】
 *    「レシピを1件選ぶ」は献立以外でも起きうる操作（買い物リスト、
 *    お気に入りの一括登録など）。選ぶ側の事情を知らずに済ませておく。
 * ============================================================
 */
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { storeToRefs } from 'pinia'

import { useRecipeStore } from '@/stores/recipes'
import { formatMinutes } from '@/utils/format'

const emit = defineEmits({
  select: (recipeId) => typeof recipeId === 'string',
  cancel: null,
})

const recipeStore = useRecipeStore()
const { recipes } = storeToRefs(recipeStore)

const keyword = ref('')

/**
 * 【Vue機能 / Sec8 / @p6】useTemplateRef()
 *   テンプレートの ref="searchField" と同じ名前を渡すと、
 *   その要素（またはコンポーネント）の実体を掴める。
 *
 * 【比較】Vue 3.5 より前は「同名の ref 変数を用意する」書き方だった:
 *     const searchField = ref(null)   ← 変数名がテンプレートと暗黙に対応
 *   useTemplateRef なら文字列で明示的に結びつくので、
 *   変数名を変えても壊れないし、対応関係が読んで分かる。
 */
const searchField = useTemplateRef('searchField')

/**
 * 【Vue機能 / Sec8 / @p6】nextTick()
 * 【なぜ必要か】onMounted の時点では、Vuetify の v-text-field が
 *   内側の <input> をまだ描き終えていないことがある。
 *   その状態で focus() を呼んでも何も起きない。
 *   nextTick() は「次の描画が終わるまで待つ」ので、確実に掴める。
 * 【実験】await nextTick() を外すと、環境によってフォーカスが
 *   当たったり当たらなかったりする。タイミング依存のバグの典型。
 */
onMounted(async () => {
  await nextTick()
  searchField.value?.focus()
})

const filtered = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  if (!query) return recipes.value

  return recipes.value.filter((recipe) =>
    [recipe.title, ...recipe.tags].join(' ').toLowerCase().includes(query),
  )
})
</script>

<template>
  <div class="d-flex flex-column ga-3">
    <v-text-field
      ref="searchField"
      v-model="keyword"
      label="レシピを検索"
      prepend-inner-icon="mdi-magnify"
      clearable
      hide-details
      density="compact"
    />

    <v-alert v-if="filtered.length === 0" type="info" variant="tonal" density="compact">
      条件に合うレシピがありません。
    </v-alert>

    <v-list v-else class="picker-list py-0" density="compact">
      <v-list-item
        v-for="recipe in filtered"
        :key="recipe.id"
        :title="recipe.title"
        :subtitle="`${formatMinutes(recipe.cookingMinutes)} / ${recipe.servings}人前`"
        @click="emit('select', recipe.id)"
      >
        <template #append>
          <v-icon icon="mdi-chevron-right" size="small" />
        </template>
      </v-list-item>
    </v-list>

    <div class="d-flex justify-end">
      <v-btn variant="text" size="small" @click="emit('cancel')">やめる</v-btn>
    </div>
  </div>
</template>

<style scoped>
/* 件数が多くても画面からはみ出さないようにする */
.picker-list {
  max-height: 18rem;
  overflow-y: auto;
}
</style>
