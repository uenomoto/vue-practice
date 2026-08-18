<script setup>
/**
 * ============================================================
 *  BaseDifficultyMeter.vue  /  @phase 2
 * ------------------------------------------------------------
 *  難易度（1〜3）を★の数と横バーの両方で表す。
 *
 *  【このファイルで学ぶこと】
 *    Sec6 : props のバリデーション（validator）
 *    Sec4 : 範囲の v-for（v-for="n in 3"）
 *    Sec3 : class バインディング / style バインディング（CSS 変数）
 *    Sec5 : scoped CSS
 *
 *  【なぜ Vuetify の v-rating / v-progress-linear を使わないのか】
 *    意図的に自作している。Vuetify に任せると、上に挙げた
 *    「自分で見た目を組み立てる」学習機会がまるごと消えるため。
 *    このアプリで最後まで素の CSS で作り続ける唯一のコンポーネント。
 * ============================================================
 */
import { computed } from 'vue'

// 【Vue機能 / Sec6 / @p2】props の定義とバリデーション
// 【なぜ validator を書くのか】
//   想定外の値が渡ったとき、**開発中のコンソールに警告が出る**。
//   見た目が微妙に崩れて「なんとなく変」で終わるより、
//   その場で気づけるほうが原因調査がはるかに速い。
// 【落とし穴】validator は開発ビルドでしか動かない。
//             本番の入力チェックの代わりにはならない。
// 【実験】呼び出し側で :level="5" を渡すと、コンソールに
//         「Invalid prop: custom validator check failed」が出る。一度見ておくとよい。
const props = defineProps({
  level: {
    type: Number,
    required: true,
    validator: (value) => Number.isInteger(value) && value >= 1 && value <= 3,
  },
  max: {
    type: Number,
    default: 3,
  },
})

// 【なぜ props をそのまま使わず computed を挟むのか】
//   0〜1 に正規化した値を CSS 変数として渡したい。
//   テンプレートに計算式を書くより、名前が付いているほうが読みやすい。
const ratio = computed(() => props.level / props.max)
</script>

<template>
  <p class="difficulty">
    <!--
      【Vue機能 / Sec4 / @p2】範囲の v-for
      v-for="n in max" は n が 1, 2, ... max と回る（0 始まりではない）。
      配列を用意しなくても「N 回繰り返す」が書ける。
    -->
    <span
      v-for="n in max"
      :key="n"
      class="difficulty__star"
      :class="{ 'difficulty__star--on': n <= level }"
      >★</span
    >

    <!--
      【Vue機能 / Sec3 / @p2】style バインディングと CSS 変数
      :style にオブジェクトを渡すとインラインスタイルになる。
      -- で始まる CSS 変数も渡せるので、「値は JS から、
      その値をどう見せるかは CSS で」と役割を分けられる。
      【なぜ width を直接渡さないのか】
        変数にしておくと、CSS 側でグラデーションにも幅にも使い回せる。
    -->
    <span class="difficulty__bar" :style="{ '--level': ratio }" />
  </p>
</template>

<style scoped>
.difficulty {
  display: flex;
  align-items: center;
  gap: 0.15rem;
  margin: 0;
}

.difficulty__star {
  font-size: 0.8rem;
  color: rgba(128, 128, 128, 0.4);
}

.difficulty__star--on {
  color: rgb(var(--v-theme-primary));
}

/* --level は :style から差し込まれる（0〜1） */
.difficulty__bar {
  margin-left: 0.4rem;
  height: 4px;
  flex: 1;
  border-radius: 2px;
  background: linear-gradient(
    to right,
    rgb(var(--v-theme-primary)) calc(var(--level) * 100%),
    rgba(128, 128, 128, 0.2) calc(var(--level) * 100%)
  );
}
</style>
