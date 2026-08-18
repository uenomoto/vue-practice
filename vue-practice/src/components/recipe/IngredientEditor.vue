<script setup>
/**
 * ============================================================
 *  IngredientEditor.vue  /  @phase 3
 * ------------------------------------------------------------
 *  材料の行を追加・編集・削除する。
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : 配列に対する v-model、修飾子 .trim / .number
 *    Sec4  : v-for で作った入力欄に v-model を繋ぐときの注意
 *    Sec10 : defineModel() を配列に対して使う
 *
 *  【落とし穴 / @p3】v-for の中の v-model
 *    v-model="item.name" は書けるが、v-model="item" は書けない。
 *    v-for の変数はあくまで配列要素への参照で、そこへの再代入は
 *    配列に反映されない。オブジェクトの**プロパティ**を書き換える形にする。
 * ============================================================
 */

// 【Vue機能 / Sec10 / @p3】配列に対する defineModel()
//   親は <IngredientEditor v-model="form.ingredients" /> と書ける。
//   中身は modelValue prop + update:modelValue イベントの組。
const ingredients = defineModel({ type: Array, default: () => [] })

/**
 * 【なぜ新しい配列を作って代入するのか】
 *   ingredients.value.push(...) でも動く（ref の中身が配列なので
 *   Vue は変化を検知できる）。ただし defineModel を通した値は
 *   「親の状態を借りているだけ」なので、親のオブジェクトを直接
 *   書き換えるより、新しい配列を代入して emit したほうが流れが読める。
 */
function addRow() {
  ingredients.value = [
    ...ingredients.value,
    // id は :key に使うので、行ごとに一意な値が要る
    { id: `ing-${Date.now()}-${ingredients.value.length}`, name: '', amount: 1, unit: '個' },
  ]
}

function removeRow(id) {
  ingredients.value = ingredients.value.filter((ingredient) => ingredient.id !== id)
}
</script>

<template>
  <div class="ingredient-editor">
    <div class="ingredient-editor__head">
      <span class="field__label">材料</span>
      <button type="button" class="btn btn--ghost" @click="addRow">＋ 行を追加</button>
    </div>

    <p v-if="ingredients.length === 0" class="ingredient-editor__empty">
      まだ材料がありません。「＋ 行を追加」から入力してください。
    </p>

    <ul v-else class="ingredient-editor__rows">
      <!--
        【落とし穴 / Sec4 / @p3】:key に index を使わない
          index を key にすると、行を削除したとき Vue が
          「消えた行」ではなく「以降の行がずれた」と解釈する。
          結果、入力中の値が別の行に残る。id を使えば起きない。
        【実験】:key="index" に変えて2行入力し、1行目を削除すると
          2行目の入力内容が1行目に残るのが確認できる。
      -->
      <li v-for="ingredient in ingredients" :key="ingredient.id" class="ingredient-editor__row">
        <!-- .trim は前後の空白を落とす -->
        <input v-model.trim="ingredient.name" type="text" placeholder="材料名" class="col-name" />

        <!-- .number は文字列を数値に変換する。分量の計算に必要 -->
        <input
          v-model.number="ingredient.amount"
          type="number"
          min="0"
          step="0.1"
          class="col-amount"
        />

        <input v-model.trim="ingredient.unit" type="text" placeholder="単位" class="col-unit" />

        <button
          type="button"
          class="btn btn--ghost col-remove"
          :aria-label="`${ingredient.name || 'この材料'}を削除`"
          @click="removeRow(ingredient.id)"
        >
          ×
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ingredient-editor {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.ingredient-editor__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.ingredient-editor__empty {
  margin: 0;
  font-size: 0.85rem;
  opacity: 0.7;
}

.ingredient-editor__rows {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.ingredient-editor__row {
  display: grid;
  grid-template-columns: 1fr 5.5rem 4.5rem auto;
  gap: 0.4rem;
  align-items: center;
}

.ingredient-editor__row input {
  padding: 0.4rem 0.55rem;
  border: 1px solid rgba(128, 128, 128, 0.45);
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  width: 100%;
}

.col-remove {
  padding: 0.3rem 0.55rem;
  line-height: 1;
}

@media (max-width: 30rem) {
  .ingredient-editor__row {
    grid-template-columns: 1fr 4.5rem 3.5rem auto;
  }
}
</style>
