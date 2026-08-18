<script setup>
/**
 * ============================================================
 *  RecipeDetailView.vue  /  @phase 3
 * ------------------------------------------------------------
 *  レシピ1件の詳細。**人数を変えると材料の分量が自動で再計算される**。
 *
 *  【このファイルで学ぶこと】
 *    Sec13 : props: true で受け取ったルートパラメータ
 *    Sec13 : useRouter による画面遷移、RouterLink
 *    Sec3  : computed（このアプリでいちばん computed らしい使い方）
 *
 *  【なぜ人数の換算が computed の良い教材なのか】
 *    材料の分量は「元の分量」と「作りたい人数」から**必ず導かれる**値で、
 *    自分で持つ必要がない。人数が変わったときだけ計算し直され、
 *    それ以外は結果が使い回される。まさに computed のための状況。
 *    もしこれを ref で持つと、人数を変えるたびに手で更新する処理が要り、
 *    更新し忘れると画面と数字がずれる。
 * ============================================================
 */
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseDifficultyMeter from '@/components/base/BaseDifficultyMeter.vue'
import { useFavoriteStore } from '@/stores/favorites'
import { useRecipeStore } from '@/stores/recipes'
import { formatAmount, formatMinutes } from '@/utils/format'
import { scaleAmount } from '@/utils/scale'

/**
 * 【Vue機能 / Sec13 / @p3】props でルートパラメータを受け取る
 *   router/index.js のこのルートに props: true が付いているので、
 *   /recipes/r1 の "r1" が id という prop で渡ってくる。
 * 【なぜ useRoute() を使わないのか】props にしておくと、この画面は
 *   「id をもらって表示するコンポーネント」になり、ルーターを知らずに済む。
 *   別の場所から <RecipeDetailView id="r1" /> と使うこともできる。
 * 【落とし穴】params は **常に文字列**。数値として比較しないこと。
 */
const props = defineProps({
  id: { type: String, required: true },
})

// 【Vue機能 / Sec13 / @p3】useRouter — プログラムから画面遷移する
// 【比較】useRoute() は「今どこにいるか」、useRouter() は「どこへ行くか」。
const router = useRouter()

const recipeStore = useRecipeStore()
const favoriteStore = useFavoriteStore()

// ルーターの beforeEnter が読み込みの完了を待ってから通しているので、
// ここに来た時点でレシピは揃っている（@p4 で非同期ガードにした）
const recipe = computed(() => recipeStore.findById(props.id))

const categoryName = computed(() => recipeStore.categoryNameOf(recipe.value?.categoryId))

/**
 * 作りたい人数。レシピが想定している人数を初期値にする。
 * 【なぜ ref なのか】ユーザーが自由に変える値で、他の何かから
 *   導かれるわけではない。こういう「起点になる値」が ref。
 */
const servings = ref(recipe.value?.servings ?? 2)

/**
 * 【Vue機能 / Sec3 / @p3】computed — 人数に合わせて換算した材料
 *   servings が変わったときだけ再計算される。
 * 【なぜ元の配列を書き換えないのか】元データは「4人前のレシピ」という
 *   事実そのもの。表示のために書き換えてしまうと、元に戻せなくなる。
 *   派生した値は新しい配列として作る。
 */
const scaledIngredients = computed(() => {
  if (!recipe.value) return []

  return recipe.value.ingredients.map((ingredient) => ({
    ...ingredient,
    amount: scaleAmount(ingredient.amount, recipe.value.servings, servings.value),
  }))
})

// 元のレシピと人数が違うときだけ「◯人前に換算中」と出す
const isScaled = computed(() => servings.value !== recipe.value?.servings)

// 削除の通信中フラグ。二重送信を防ぐためにボタンを無効化する
const isDeleting = ref(false)
const deleteError = ref('')

/**
 * 【@p4】通信を伴う操作は「押せなくする」までが仕事
 * 【なぜ】await の間もボタンは押せてしまう。連打すると
 *   DELETE が何度も飛び、2回目以降は 404 になる。
 */
async function handleDelete() {
  if (!window.confirm(`「${recipe.value.title}」を削除します。よろしいですか？`)) return

  isDeleting.value = true
  deleteError.value = ''

  try {
    await recipeStore.remove(props.id)
    // レシピが消えたら、お気に入りからも取り除く（ストア間の連携）
    favoriteStore.forget(props.id)
    router.push({ name: 'recipe-list' })
  } catch (e) {
    deleteError.value = e.message
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <div v-if="recipe" class="detail">
    <!--
      【Vue機能 / Sec13 / @p3】RouterLink
      <a href> と違い、ページ全体を再読み込みせずに画面だけ差し替える。
      :to にオブジェクトを渡すと、名前でルートを指定できる。
    -->
    <RouterLink :to="{ name: 'recipe-list' }" class="detail__back">← 一覧へ戻る</RouterLink>

    <header class="detail__head">
      <div>
        <h1 class="text-h4">{{ recipe.title }}</h1>
        <p class="detail__meta">
          <BaseBadge :label="categoryName" />
          <span>{{ formatMinutes(recipe.cookingMinutes) }}</span>
          <span>もとのレシピは {{ recipe.servings }}人前</span>
        </p>
        <BaseDifficultyMeter :level="recipe.difficulty" class="detail__difficulty" />
      </div>

      <div class="detail__actions">
        <button type="button" class="btn btn--ghost" @click="favoriteStore.toggle(recipe.id)">
          {{ favoriteStore.has(recipe.id) ? '★ お気に入り' : '☆ お気に入りに追加' }}
        </button>

        <RouterLink :to="{ name: 'recipe-edit', params: { id: recipe.id } }" class="btn"
          >編集</RouterLink
        >

        <button type="button" class="btn btn--ghost" :disabled="isDeleting" @click="handleDelete">
          {{ isDeleting ? '削除中…' : '削除' }}
        </button>
      </div>
    </header>

    <p v-if="deleteError" class="detail__error">{{ deleteError }}</p>

    <p v-if="recipe.description" class="detail__desc">{{ recipe.description }}</p>

    <BaseCard class="detail__card">
      <template #header>
        <h2 class="detail__section-title">材料</h2>

        <!-- ここが目玉。人数を変えると下の表がまるごと再計算される -->
        <label class="detail__servings">
          <span>作りたい人数</span>
          <!-- .number を付けないと文字列になり、割り算が壊れる -->
          <input v-model.number="servings" type="number" min="1" max="20" />
          <span>人前</span>
        </label>
      </template>

      <p v-if="isScaled" class="detail__scaled-note">
        {{ recipe.servings }}人前のレシピを {{ servings }}人前に換算して表示しています。
      </p>

      <ul class="ingredients">
        <li v-for="ingredient in scaledIngredients" :key="ingredient.id">
          <span class="ingredients__name">{{ ingredient.name }}</span>
          <span class="ingredients__amount">
            {{ formatAmount(ingredient.amount) }}{{ ingredient.unit }}
          </span>
        </li>
      </ul>
    </BaseCard>

    <BaseCard v-if="recipe.steps.length > 0" class="detail__card">
      <template #header>
        <h2 class="detail__section-title">作り方</h2>
      </template>

      <ol class="steps">
        <li v-for="step in recipe.steps" :key="step.id">{{ step.text }}</li>
      </ol>
    </BaseCard>

    <p v-if="recipe.note" class="detail__note">{{ recipe.note }}</p>
  </div>
</template>

<style scoped>
.detail {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.detail__back {
  align-self: flex-start;
  font-size: 0.88rem;
}

.detail__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.detail__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  margin: 0.35rem 0;
  font-size: 0.85rem;
  opacity: 0.85;
}

.detail__difficulty {
  max-width: 12rem;
}

.detail__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

/* RouterLink は <a> になるので、ボタンに見せるための調整 */
.detail__actions a.btn {
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}

.detail__desc {
  margin: 0;
  opacity: 0.9;
}

.detail__error {
  margin: 0;
  padding: 0.6rem 0.9rem;
  border: 1px solid rgb(var(--v-theme-error));
  border-radius: 4px;
  color: rgb(var(--v-theme-error));
  font-size: 0.88rem;
}

.detail__card {
  padding: 1rem 1.15rem 1.2rem;
}

.detail__section-title {
  font-size: 1.05rem;
  margin: 0;
}

.detail__servings {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.85rem;
}

.detail__servings input {
  width: 4.5rem;
  padding: 0.35rem 0.5rem;
  border: 1px solid rgba(128, 128, 128, 0.45);
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
}

.detail__scaled-note {
  margin: 0 0 0.5rem;
  font-size: 0.8rem;
  color: rgb(var(--v-theme-primary));
}

.ingredients {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}

.ingredients li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.4rem 0;
  border-bottom: 1px solid rgba(128, 128, 128, 0.18);
}

.ingredients li:last-child {
  border-bottom: 0;
}

.ingredients__amount {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  opacity: 0.9;
}

.steps {
  margin: 0;
  padding-left: 1.25rem;
  line-height: 1.9;
}

.detail__note {
  margin: 0;
  padding: 0.75rem 1rem;
  border-left: 2px solid rgb(var(--v-theme-primary));
  background: rgba(128, 128, 128, 0.08);
  font-size: 0.88rem;
}
</style>
