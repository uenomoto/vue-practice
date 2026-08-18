<script setup>
/**
 * ============================================================
 *  IngredientEditor.vue  /  @phase 4.5（Vuetify 全面採用）
 * ------------------------------------------------------------
 *  材料の行を追加・編集・削除する。
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : defineModel() を配列に対して使う
 *    Sec4  : v-for で作った入力欄に v-model を繋ぐときの注意
 *
 *  【落とし穴 / @p3】v-for の中の v-model
 *    v-model="item.name" は書けるが、v-model="item" は書けない。
 *    v-for の変数はあくまで配列要素への参照で、そこへの再代入は
 *    配列に反映されない。オブジェクトの**プロパティ**を書き換える形にする。
 *
 *  【Phase 4.5 で消えた修飾子】
 *    素の <input type="number"> は文字列を返すので v-model.number が要った。
 *    v-text-field の type="number" も文字列を返すため、ここでは
 *    **まだ .number が必要**。v-slider のように数値を返す
 *    コンポーネントとの違いに注意する。
 * ============================================================
 */

// 【Vue機能 / Sec10 / @p3】配列に対する defineModel()
//   親は <IngredientEditor v-model="form.ingredients" /> と書ける。
//   中身は modelValue prop + update:modelValue イベントの組。
const ingredients = defineModel({ type: Array, default: () => [] })

/**
 * 【なぜ新しい配列を作って代入するのか】
 *   ingredients.value.push(...) でも動くが、defineModel を通した値は
 *   「親の状態を借りているだけ」。新しい配列を代入して emit したほうが
 *   変更が親を経由することがはっきりし、流れが読める。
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
  <div>
    <div class="d-flex align-center justify-space-between mb-2">
      <span class="text-subtitle-2">材料</span>
      <v-btn variant="text" size="small" prepend-icon="mdi-plus" @click="addRow">行を追加</v-btn>
    </div>

    <v-alert v-if="ingredients.length === 0" type="info" variant="tonal" density="compact">
      まだ材料がありません。「行を追加」から入力してください。
    </v-alert>

    <!--
      【落とし穴 / Sec4 / @p3】:key に index を使わない
        index を key にすると、行を削除したとき Vue が
        「消えた行」ではなく「以降の行がずれた」と解釈する。
        結果、入力中の値が別の行に残る。id を使えば起きない。
      【実験】:key="index" に変えて2行入力し、1行目を削除すると
        2行目の入力内容が1行目に残るのが確認できる。
    -->
    <v-row v-for="ingredient in ingredients" :key="ingredient.id" dense align="center">
      <v-col cols="12" sm="5">
        <v-text-field v-model.trim="ingredient.name" label="材料名" hide-details />
      </v-col>

      <v-col cols="5" sm="3">
        <!-- v-text-field の type="number" も値は文字列。.number が要る -->
        <v-text-field
          v-model.number="ingredient.amount"
          label="分量"
          type="number"
          min="0"
          step="0.1"
          hide-details
        />
      </v-col>

      <v-col cols="5" sm="3">
        <v-text-field v-model.trim="ingredient.unit" label="単位" hide-details />
      </v-col>

      <v-col cols="2" sm="1" class="text-right">
        <v-btn
          icon="mdi-close"
          variant="text"
          density="comfortable"
          :aria-label="`${ingredient.name || 'この材料'}を削除`"
          @click="removeRow(ingredient.id)"
        />
      </v-col>
    </v-row>
  </div>
</template>
