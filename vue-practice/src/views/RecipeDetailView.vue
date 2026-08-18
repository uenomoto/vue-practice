<script setup>
/**
 * ============================================================
 *  RecipeDetailView.vue  /  @phase 4.5（Vuetify 全面採用）
 * ------------------------------------------------------------
 *  レシピ1件の詳細。**人数を変えると材料の分量が自動で再計算される**。
 *
 *  【このファイルで学ぶこと】
 *    Sec13 : props: true で受け取ったルートパラメータ
 *    Sec13 : useRouter による画面遷移、v-btn の to プロパティ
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

import BaseDifficultyMeter from '@/components/base/BaseDifficultyMeter.vue'
import RecipeFormDialog from '@/components/recipe/RecipeFormDialog.vue'
import { useFavoriteStore } from '@/stores/favorites'
import { useMenuStore } from '@/stores/menu'
import { useRecipeStore } from '@/stores/recipes'
import { formatAmount, formatMinutes } from '@/utils/format'
import { scaleAmount } from '@/utils/scale'

/**
 * 【Vue機能 / Sec13 / @p3】props でルートパラメータを受け取る
 *   router/index.js のこのルートに props: true が付いているので、
 *   /recipes/r1 の "r1" が id という prop で渡ってくる。
 * 【なぜ useRoute() を使わないのか】props にしておくと、この画面は
 *   「id をもらって表示するコンポーネント」になり、ルーターを知らずに済む。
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
const menuStore = useMenuStore()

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

// 【@p5】編集モーダルの開閉。ページ遷移をやめてここで持つ
const isEditOpen = ref(false)

const isDeleting = ref(false)
const deleteError = ref('')

/**
 * 【@p4】通信を伴う操作は「押せなくする」までが仕事
 * 【なぜ】await の間もボタンは押せてしまう。連打すると
 *   DELETE が何度も飛び、2回目以降は 404 になる。
 * TODO(p5): window.confirm を自作の確認モーダル（Teleport）に置き換える
 */
async function handleDelete() {
  if (!window.confirm(`「${recipe.value.title}」を削除します。よろしいですか？`)) return

  isDeleting.value = true
  deleteError.value = ''

  try {
    await recipeStore.remove(props.id)

    // 【@p6】レシピが消えたら、それを参照していたものも片付ける（ストア間の連携）
    // 【なぜ必要か】献立は recipeId しか持たない。元のレシピが消えると
    //   参照先の無い献立が残り、カレンダーに空欄が出る。
    favoriteStore.forget(props.id)
    await menuStore.removeByRecipe(props.id)
    router.push({ name: 'recipe-list' })
  } catch (e) {
    deleteError.value = e.message
  } finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <div v-if="recipe" class="d-flex flex-column ga-4">
    <!--
      【@p4.5】v-btn の to プロパティ
      内部で RouterLink になるので、ページ全体を再読み込みせずに遷移する。
      Phase 3 で <RouterLink class="btn"> と書いていたものを置き換えた。
    -->
    <div>
      <v-btn
        :to="{ name: 'recipe-list' }"
        variant="text"
        size="small"
        prepend-icon="mdi-arrow-left"
      >
        一覧へ戻る
      </v-btn>
    </div>

    <div class="d-flex flex-wrap align-start justify-space-between ga-4">
      <div>
        <h1 class="text-h4 mb-2">{{ recipe.title }}</h1>

        <div class="d-flex flex-wrap align-center ga-2 mb-2">
          <v-chip size="small" variant="tonal" color="primary">{{ categoryName }}</v-chip>
          <span class="text-body-2">{{ formatMinutes(recipe.cookingMinutes) }}</span>
          <span class="text-body-2 text-medium-emphasis">
            もとのレシピは {{ recipe.servings }}人前
          </span>
        </div>

        <!-- 難易度メーターだけは自作のまま。理由はコンポーネント冒頭に記載 -->
        <BaseDifficultyMeter :level="recipe.difficulty" style="max-width: 12rem" />
      </div>

      <div class="d-flex flex-wrap ga-2">
        <v-btn
          :prepend-icon="favoriteStore.has(recipe.id) ? 'mdi-star' : 'mdi-star-outline'"
          :color="favoriteStore.has(recipe.id) ? 'amber-darken-2' : undefined"
          variant="tonal"
          @click="favoriteStore.toggle(recipe.id)"
        >
          {{ favoriteStore.has(recipe.id) ? 'お気に入り' : 'お気に入りに追加' }}
        </v-btn>

        <!-- 【@p5】遷移ではなくモーダルを開く -->
        <v-btn color="primary" prepend-icon="mdi-pencil" @click="isEditOpen = true"> 編集 </v-btn>

        <v-btn
          variant="text"
          color="error"
          prepend-icon="mdi-delete"
          :loading="isDeleting"
          @click="handleDelete"
        >
          削除
        </v-btn>
      </div>
    </div>

    <v-alert v-if="deleteError" type="error" variant="tonal" density="compact">
      {{ deleteError }}
    </v-alert>

    <p v-if="recipe.description" class="text-body-1 mb-0">{{ recipe.description }}</p>

    <v-card variant="outlined">
      <v-card-item>
        <template #title>
          <span class="text-h6">材料</span>
        </template>

        <!-- ここが目玉。人数を変えると下の一覧がまるごと再計算される -->
        <template #append>
          <div class="d-flex align-center ga-2">
            <span class="text-body-2 text-no-wrap">作りたい人数</span>
            <!-- v-text-field の type="number" は文字列を返すので .number が要る -->
            <v-text-field
              v-model.number="servings"
              type="number"
              min="1"
              max="20"
              density="compact"
              hide-details
              style="width: 6rem"
            />
            <span class="text-body-2">人前</span>
          </div>
        </template>
      </v-card-item>

      <v-card-text>
        <v-alert v-if="isScaled" type="info" variant="tonal" density="compact" class="mb-3">
          {{ recipe.servings }}人前のレシピを {{ servings }}人前に換算して表示しています。
        </v-alert>

        <v-list density="compact" class="py-0 bg-transparent">
          <v-list-item v-for="ingredient in scaledIngredients" :key="ingredient.id" class="px-0">
            <template #title>{{ ingredient.name }}</template>
            <template #append>
              <span class="text-body-2 font-weight-medium">
                {{ formatAmount(ingredient.amount) }}{{ ingredient.unit }}
              </span>
            </template>
          </v-list-item>
        </v-list>
      </v-card-text>
    </v-card>

    <v-card v-if="recipe.steps.length > 0" variant="outlined">
      <v-card-item>
        <template #title><span class="text-h6">作り方</span></template>
      </v-card-item>

      <v-card-text>
        <ol class="steps">
          <li v-for="step in recipe.steps" :key="step.id">{{ step.text }}</li>
        </ol>
      </v-card-text>
    </v-card>

    <v-alert
      v-if="recipe.note"
      type="success"
      variant="tonal"
      density="compact"
      icon="mdi-lightbulb"
    >
      {{ recipe.note }}
    </v-alert>

    <!--
      編集モーダル。:recipe を渡すので「編集」モードになる。
      保存後はストアが更新され、この画面の computed も自動で追従する。
    -->
    <RecipeFormDialog v-model="isEditOpen" :recipe="recipe" />
  </div>
</template>

<style scoped>
/**
 * 【@p4.5】Vuetify を使っても scoped CSS が不要になるわけではない
 *   番号付きリストの行間のような細かい調整は、
 *   ユーティリティクラスでは表しきれない。
 */
.steps {
  margin: 0;
  padding-left: 1.25rem;
  line-height: 1.9;
}
</style>
