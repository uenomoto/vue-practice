<script setup>
/**
 * ============================================================
 *  RecipeEditView.vue  /  @phase 3
 * ------------------------------------------------------------
 *  レシピの新規作成と編集を、1つの画面で兼ねる。
 *
 *  【このファイルで学ぶこと】
 *    Sec13 : onBeforeRouteLeave（未保存のまま離脱しようとしたときのガード）
 *    Sec13 : next() を使わない書き方（vue-router 5）
 *    Sec13 : useRouter による遷移
 *
 *  【なぜ新規と編集を分けないのか】
 *    入力欄も保存後の流れもほぼ同じ。分けると RecipeForm の使い方が
 *    2か所に散り、直すときに片方だけ直す事故が起きる。
 *    違いは「id があるか」だけなので、そこだけ分岐させる。
 * ============================================================
 */
import { computed, ref } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'

import RecipeForm from '@/components/recipe/RecipeForm.vue'
import { addRecipe, createEmptyRecipe, findRecipe, updateRecipe } from '@/data/recipeStore'
import { categories } from '@/data/sampleRecipes'

// /recipes/new から来たときは id が無い（props: true を付けていないルート）
const props = defineProps({
  id: { type: String, default: '' },
})

const router = useRouter()

const isEdit = computed(() => props.id !== '')

// 編集なら既存のレシピ、新規なら空のレシピをフォームの初期値にする
const original = computed(() => (isEdit.value ? findRecipe(props.id) : createEmptyRecipe()))

// RecipeForm から「未保存の変更があるか」を受け取って持っておく
const isDirty = ref(false)

/**
 * 【Vue機能 / Sec13 / @p3】onBeforeRouteLeave — この画面を離れる直前のガード
 *   コンポーネントの中に書けるので、画面固有の事情（未保存かどうか）を
 *   ルート定義に持ち出さずに済む。
 *
 * 【落とし穴 / 最重要 / @p3】vue-router 5 では next() が非推奨
 *   コース動画がこう教えていたら:
 *       onBeforeRouteLeave((to, from, next) => {
 *         if (ok) next() else next(false)
 *       })
 *   こう読み替える:
 *       next()      → return true  （または何も返さない）
 *       next(false) → return false （移動をキャンセル）
 *   window.confirm は true/false を返すので、そのまま返せばよい。
 *
 * 【なぜブラウザの「閉じる」は止められないのか】
 *   これは Vue Router の中の遷移だけを見張るもの。タブを閉じる操作は
 *   beforeunload イベントで別途対応する必要がある（今回は扱わない）。
 */
onBeforeRouteLeave(() => {
  if (!isDirty.value) return true

  return window.confirm('未保存の変更があります。破棄して移動しますか？')
})

function handleSubmit(payload) {
  const saved = isEdit.value ? updateRecipe(props.id, payload) : addRecipe(payload)

  // 保存できたので詳細画面へ。isDirty は RecipeForm が false にしてくれている
  router.push({ name: 'recipe-detail', params: { id: saved.id } })
}

function handleCancel() {
  // 【なぜ router.back() を使わないのか】URL を直接開いて来た場合、
  //   戻り先がアプリの外になってしまう。行き先を明示するほうが安全。
  if (isEdit.value) {
    router.push({ name: 'recipe-detail', params: { id: props.id } })
  } else {
    router.push({ name: 'recipe-list' })
  }
}
</script>

<template>
  <div class="edit-view">
    <RouterLink :to="{ name: 'recipe-list' }" class="edit-view__back">← 一覧へ戻る</RouterLink>

    <header class="edit-view__head">
      <h1 class="text-h4">{{ isEdit ? 'レシピを編集' : 'レシピを追加' }}</h1>
      <!-- 未保存の目印。RecipeForm の dirty-change で更新される -->
      <span v-if="isDirty" class="edit-view__dirty">未保存の変更があります</span>
    </header>

    <RecipeForm
      v-if="original"
      :recipe="original"
      :categories="categories"
      :submit-label="isEdit ? '変更を保存' : '追加する'"
      @submit="handleSubmit"
      @cancel="handleCancel"
      @dirty-change="isDirty = $event"
    />
  </div>
</template>

<style scoped>
.edit-view {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  max-width: 46rem;
}

.edit-view__back {
  align-self: flex-start;
  font-size: 0.88rem;
}

.edit-view__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.9rem;
}

.edit-view__dirty {
  font-size: 0.8rem;
  color: rgb(var(--v-theme-warning));
}
</style>
