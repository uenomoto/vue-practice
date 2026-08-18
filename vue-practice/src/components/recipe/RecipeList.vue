<script setup>
/**
 * ============================================================
 *  RecipeList.vue  /  @phase 2
 * ------------------------------------------------------------
 *  レシピの「並べ方」だけを担当する。1件をどう描くかは知らない。
 *
 *  【このファイルで学ぶこと】
 *    Sec9 : スコープ付き slot（子から親へデータを渡す slot）
 *    Sec9 : 名前付き slot とフォールバックコンテンツ
 *    Sec6 : 配列 props の default は「関数」で書く
 *    Sec4 : v-if / v-else、v-for と :key
 *
 *  【なぜこのコンポーネントが要るのか】
 *    「繰り返しとレイアウト」と「1件の見た目」を分けるため。
 *    レシピ一覧でもお気に入り一覧でも同じ並べ方を使い回せて、
 *    中身のカードだけを差し替えられる。
 * ============================================================
 */

defineProps({
  recipes: {
    type: Array,
    // 【落とし穴 / Sec6 / @p2】Object と Array の default は「関数」で返す
    //   default: [] と書くと、その配列が**全インスタンスで共有**されてしまう。
    //   1つのカードで push すると他のカードにも増える、という事故になる。
    //   関数にすればインスタンスごとに新しい配列が作られる。
    default: () => [],
  },
})
</script>

<template>
  <div v-if="recipes.length === 0" class="recipe-list__empty">
    <!--
      【Vue機能 / Sec9 / @p2】フォールバックコンテンツ付きの名前付き slot
      親が #empty を渡さなければ、下の既定メッセージが出る。
      「渡さなくても壊れない」コンポーネントになる。
    -->
    <slot name="empty">レシピがありません。</slot>
  </div>

  <div v-else class="recipe-list__grid">
    <!--
      【Vue機能 / Sec9 / @p2】スコープ付き slot
      通常の slot は「親が中身を決める」もの。
      スコープ付き slot は、それに加えて**子から親へデータを渡せる**。

      ここでは繰り返しは子（このファイル）が行い、
      「今どのレシピか」を :recipe として親に渡している。
      親は受け取った recipe を使って好きな見た目を書ける。

      【なぜこれが便利なのか】
        繰り返し・レイアウト・空状態の面倒を子に閉じ込めたまま、
        1件の描き方だけを呼び出し側で自由に決められる。

      【落とし穴】:key は <template v-for> に付ける。
        <slot> に付けても繰り返しの単位として扱われない。
    -->
    <template v-for="recipe in recipes" :key="recipe.id">
      <slot name="item" :recipe="recipe" />
    </template>
  </div>
</template>

<style scoped>
.recipe-list__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
  gap: 1rem;
}

.recipe-list__empty {
  padding: 2.5rem 1rem;
  text-align: center;
  opacity: 0.8;
}
</style>
