<script setup>
/**
 * ============================================================
 *  RecipeStats.vue  /  @phase 4.5（Vuetify 全面採用）
 * ------------------------------------------------------------
 *  件数や平均調理時間などの集計を並べて表示する。
 *
 *  【このファイルで学ぶこと】
 *    Sec4 : オブジェクトに対する v-for
 *    Sec6 : Object props の default は「関数」で返す
 *
 *  【責務の境界】
 *    集計の計算はしない。計算済みの結果を受け取って並べるだけ。
 *    → どんな集計項目が来ても、このファイルを直さずに増やせる。
 * ============================================================
 */
defineProps({
  // { 表示中: '8 件', 平均調理時間: '45分', ... } の形
  stats: {
    type: Object,
    default: () => ({}),
  },
})
</script>

<template>
  <v-sheet class="d-flex flex-wrap ga-6 px-4 py-3" rounded border>
    <!--
      【Vue機能 / Sec4 / @p2】オブジェクトに対する v-for
      (値, キー) の順で受け取る。配列の (要素, インデックス) と同じ並び。
      【落とし穴】キーが数字だけの文字列（"1" など）だと順序が変わるので、
      順序が重要なら配列にしたほうが安全。
    -->
    <div v-for="(value, label) in stats" :key="label">
      <div class="text-caption text-medium-emphasis">{{ label }}</div>
      <div class="text-body-1 font-weight-medium">{{ value }}</div>
    </div>
  </v-sheet>
</template>
