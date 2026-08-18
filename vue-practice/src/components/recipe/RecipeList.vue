<script setup>
/**
 * ============================================================
 *  RecipeList.vue  /  @phase 4.5（Vuetify 全面採用）
 * ------------------------------------------------------------
 *  レシピの「並べ方」だけを担当する。1件をどう描くかは知らない。
 *
 *  【このファイルで学ぶこと】
 *    Sec9 : スコープ付き slot（子から親へデータを渡す slot）
 *    Sec9 : 名前付き slot とフォールバックコンテンツ
 *    Sec6 : 配列 props の default は「関数」で書く
 *
 *  【なぜこのコンポーネントは残したのか】
 *    Vuetify を全面採用しても、これは「Vuetify のラッパー」ではない。
 *    繰り返し・レイアウト・空状態という**このアプリ固有の判断**を
 *    まとめたもので、v-row / v-col に置き換えられる性質ではない。
 *    → ラッパーは消し、判断を持つコンポーネントは残す、という切り分け。
 * ============================================================
 */
defineProps({
  recipes: {
    type: Array,
    // 【落とし穴 / Sec6 / @p2】Object と Array の default は「関数」で返す
    //   default: [] と書くと、その配列が**全インスタンスで共有**されてしまう。
    //   関数にすればインスタンスごとに新しい配列が作られる。
    default: () => [],
  },
})
</script>

<template>
  <v-sheet v-if="recipes.length === 0" class="pa-10 text-center text-medium-emphasis" rounded>
    <!--
      【Vue機能 / Sec9 / @p2】フォールバックコンテンツ付きの名前付き slot
      親が #empty を渡さなければ、下の既定メッセージが出る。
    -->
    <slot name="empty">レシピがありません。</slot>
  </v-sheet>

  <v-row v-else dense>
    <!--
      【Vue機能 / Sec9 / @p2】スコープ付き slot
      通常の slot は「親が中身を決める」もの。
      スコープ付き slot は、それに加えて**子から親へデータを渡せる**。

      ここでは繰り返しとグリッドの列幅は子（このファイル）が決め、
      「今どのレシピか」を :recipe として親に渡している。

      【落とし穴】:key は v-for を書いた要素に付ける。
        <slot> ではなく <v-col> 側に付いている点に注意。
    -->
    <v-col v-for="recipe in recipes" :key="recipe.id" cols="12" sm="6" lg="4">
      <slot name="item" :recipe="recipe" />
    </v-col>
  </v-row>
</template>
