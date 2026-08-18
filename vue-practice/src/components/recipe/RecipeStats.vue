<script setup>
/**
 * ============================================================
 *  RecipeStats.vue  /  @phase 2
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
  <section class="stats">
    <!--
      【Vue機能 / Sec4 / @p2】オブジェクトに対する v-for
      (値, キー) の順で受け取る。配列の (要素, インデックス) と同じ並び。
      【なぜ配列にしないのか】親側で { ラベル: 値 } と書けるほうが素直で、
      並び順もオブジェクトの記述順がそのまま保たれる（文字列キーの場合）。
      【落とし穴】キーが数字だけの文字列（"1" など）だと順序が変わるので、
      順序が重要なら配列にしたほうが安全。
    -->
    <div v-for="(value, label) in stats" :key="label" class="stats__item">
      <span class="stats__label">{{ label }}</span>
      <strong class="stats__value">{{ value }}</strong>
    </div>
  </section>
</template>

<style scoped>
.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  padding: 0.9rem 1.1rem;
  border: 1px solid rgba(128, 128, 128, 0.25);
  border-radius: 4px;
}

.stats__item {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.stats__label {
  font-size: 0.72rem;
  opacity: 0.7;
}

.stats__value {
  font-size: 1.05rem;
  font-variant-numeric: tabular-nums;
}
</style>
