<script setup>
/**
 * ============================================================
 *  RecipeQuickAddForm.vue  /  @phase 2
 * ------------------------------------------------------------
 *  レシピ名・カテゴリ・調理時間だけの簡易登録フォーム。
 *
 *  【このファイルで学ぶこと】
 *    Sec6 : defineEmits のオブジェクト構文（payload の検証つき）
 *    Sec3 : reactive によるフォーム状態、イベント修飾子 .prevent
 *
 *  【責務の境界】← ここが RecipeFilterBar との違い
 *    RecipeFilterBar は「値を持たない」（親の状態を借りて表示するだけ）。
 *    こちらは入力途中の値を**自分で持つ**。送信するまで親には関係がなく、
 *    親に持たせても使い道がないため。
 *    → 状態を親に上げるかどうかは「他の誰かが必要とするか」で決める。
 * ============================================================
 */
import { reactive } from 'vue'

defineProps({
  categories: {
    type: Array,
    default: () => [],
  },
})

// 【Vue機能 / Sec6 / @p2】defineEmits のオブジェクト構文
// 【なぜ配列構文（['submit']）ではなくこちらか】
//   関数を書いておくと、渡す payload の形が**宣言として残る**。
//   間違った形で emit したとき開発中に警告が出るので、
//   受け取る側と送る側の食い違いに早く気づける。
const emit = defineEmits({
  submit: (payload) =>
    typeof payload.title === 'string' &&
    payload.title.length > 0 &&
    typeof payload.cookingMinutes === 'number',
})

const form = reactive({
  title: '',
  categoryId: 'washoku',
  cookingMinutes: 30,
})

function handleSubmit() {
  const title = form.title.trim()
  if (!title) return

  emit('submit', {
    title,
    categoryId: form.categoryId,
    // 【落とし穴 / @p2】素の <input type="number"> の v-model は **文字列** を返す。
    //   Number() を挟まないと "30" のまま親に渡り、並び替えの比較が壊れる。
    //   上の defineEmits の検証がこの取りこぼしを捕まえてくれる。
    //   Phase 3 で v-model.number 修飾子を使うと、この変換が不要になる。
    cookingMinutes: Number(form.cookingMinutes),
  })

  form.title = ''
}
</script>

<template>
  <!--
    【Vue機能 / Sec3 / @p2】イベント修飾子 .prevent
    submit の既定動作（ページ遷移）を止める。
    JS 側で event.preventDefault() を書かずに済む。
  -->
  <form class="quick-add" @submit.prevent="handleSubmit">
    <input v-model="form.title" type="text" placeholder="新しいレシピ名" />

    <select v-model="form.categoryId">
      <option v-for="category in categories" :key="category.id" :value="category.id">
        {{ category.name }}
      </option>
    </select>

    <input v-model="form.cookingMinutes" type="number" min="1" max="600" />
    <span class="quick-add__unit">分</span>

    <!-- :disabled は v-bind:disabled の省略記法 -->
    <button type="submit" class="btn" :disabled="form.title.trim() === ''">追加</button>
  </form>
</template>

<style scoped>
.quick-add {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.quick-add input[type='text'] {
  flex: 1 1 14rem;
}

.quick-add input[type='number'] {
  width: 5.5rem;
}

.quick-add__unit {
  font-size: 0.85rem;
  opacity: 0.75;
}
</style>
