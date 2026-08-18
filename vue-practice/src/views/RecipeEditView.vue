<script setup>
/**
 * ============================================================
 *  RecipeEditView.vue  /  @phase 4（Phase 3 から更新）
 * ------------------------------------------------------------
 *  レシピの新規作成と編集を、1つの画面で兼ねる。
 *
 *  【このファイルで学ぶこと】
 *    Sec13 : onBeforeRouteLeave（未保存のまま離脱しようとしたときのガード）
 *    Sec13 : next() を使わない書き方（vue-router 5）
 *    ・ 保存中は操作を止め、失敗したらフォームに留まる
 *
 *  【Phase 3 から何が変わったか】
 *    保存がサーバーへの通信になった。通信は失敗しうるので、
 *      ・保存中は二重送信を防ぐ
 *      ・失敗したら画面を移動せず、入力内容を残したままエラーを出す
 *    の2点が要る。ローカル配列を書き換えるだけだった頃には無かった配慮。
 * ============================================================
 */
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { onBeforeRouteLeave, useRouter } from 'vue-router'

import RecipeForm from '@/components/recipe/RecipeForm.vue'
import { useRecipeStore } from '@/stores/recipes'

// /recipes/new から来たときは id が無い（props: true を付けていないルート）
const props = defineProps({
  id: { type: String, default: '' },
})

const router = useRouter()
const recipeStore = useRecipeStore()

// 分割代入するとリアクティビティが失われるので storeToRefs を使う（@p4）
const { categories } = storeToRefs(recipeStore)

const isEdit = computed(() => props.id !== '')

/** 新規作成のときの初期値。フォームが期待する形を全部埋めておく */
function emptyRecipe() {
  return {
    id: '',
    title: '',
    categoryId: categories.value[0]?.id ?? 'washoku',
    description: '',
    imageUrl: '',
    servings: 2,
    cookingMinutes: 30,
    difficulty: 1,
    tags: [],
    ingredients: [],
    steps: [],
    note: '',
  }
}

const original = computed(() => (isEdit.value ? recipeStore.findById(props.id) : emptyRecipe()))

const isDirty = ref(false)
const isSaving = ref(false)
const saveError = ref('')

/**
 * 【Vue機能 / Sec13 / @p3】onBeforeRouteLeave — この画面を離れる直前のガード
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

/**
 * 【@p4】保存は失敗しうる、という前提で書く
 * 【なぜ isSaving が要るのか】await の間もボタンは押せる。
 *   連打すると POST が複数回飛び、同じレシピが何件も作られる。
 * 【なぜ失敗しても遷移しないのか】入力内容を失わせないため。
 *   ここで画面を移すと、書いた内容が消えてやり直しになる。
 */
async function handleSubmit(payload) {
  isSaving.value = true
  saveError.value = ''

  try {
    const saved = isEdit.value
      ? await recipeStore.update(props.id, payload)
      : await recipeStore.create(payload)

    // 保存できたので詳細画面へ。isDirty は RecipeForm が false にしてくれている
    router.push({ name: 'recipe-detail', params: { id: saved.id } })
  } catch (e) {
    saveError.value = e.message
    // isDirty は true のまま。離脱ガードも有効なままにしておく
  } finally {
    isSaving.value = false
  }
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

      <span v-if="isSaving" class="edit-view__status">保存中…</span>
      <span v-else-if="isDirty" class="edit-view__status edit-view__status--dirty">
        未保存の変更があります
      </span>
    </header>

    <p v-if="saveError" class="edit-view__error">
      保存できませんでした: {{ saveError }}<br />
      入力内容はそのまま残っています。もう一度お試しください。
    </p>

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

.edit-view__status {
  font-size: 0.8rem;
  opacity: 0.8;
}

.edit-view__status--dirty {
  color: rgb(var(--v-theme-warning));
  opacity: 1;
}

.edit-view__error {
  margin: 0;
  padding: 0.7rem 1rem;
  border: 1px solid rgb(var(--v-theme-error));
  border-radius: 4px;
  color: rgb(var(--v-theme-error));
  font-size: 0.88rem;
}
</style>
