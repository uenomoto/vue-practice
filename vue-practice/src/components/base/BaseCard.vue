<script setup>
/**
 * ============================================================
 *  BaseCard.vue  /  @phase 2
 * ------------------------------------------------------------
 *  Vuetify の <v-card> をラップした、アプリ共通のカード。
 *
 *  【このファイルで学ぶこと】
 *    Sec9 : slot（デフォルト / 名前付き / $slots による存在チェック）
 *    Sec5 : フォールスルー属性（親が渡した class や @click はどこへ行くか）
 *    Sec5 : inheritAttrs: false と v-bind="$attrs"
 *
 *  【なぜ v-card を直接使わずラップするのか】
 *    1. 学習のため。slot を「使う側」ではなく「設計する側」になれる
 *    2. 実務のため。将来 Vuetify をやめても、差し替えるのはこのファイルだけ。
 *       views/ や recipe/ のコードは v-card の存在を知らないままでいられる
 *
 *  【責務の境界】
 *    ・見た目の器だけを提供する。中身が何かは知らない
 *    ・レシピ固有の知識（title, difficulty など）は一切持たない
 * ============================================================
 */

// 【Vue機能 / Sec5 / @p2】defineOptions — <script setup> でコンポーネント設定を書く
// 【なぜ inheritAttrs: false にするのか】
//   既定では、親から渡された「props で受け取らなかった属性」（class, style,
//   @click, id など＝フォールスルー属性）が、自動で**ルート要素**に付く。
//   ここでは自動任せにせず、v-bind="$attrs" で置き場所を明示している。
// 【なぜ明示するほうがよいのか】
//   ルート要素がこの先 <v-card> から別のものに変わっても、
//   属性の行き先が読んで分かる状態のままになる。
//   そして**ルート要素が複数になった瞬間**、自動継承は効かなくなり
//   Vue が警告を出す。そのときは明示するしかない。
// 【実験】この行をコメントアウトしても見た目は同じ（自動継承が働くため）。
//         そのうえでテンプレートの <v-card> の隣にもう1つ要素を足すと、
//         「Extraneous non-emits event listeners」などの警告が出る。
defineOptions({ inheritAttrs: false })
</script>

<template>
  <!--
    【Vue機能 / Sec5 / @p2】$attrs
    props で受け取らなかった属性がまとめて入っている。
    RecipeCard から渡された class="recipe-card" や @click が
    ここを通って <v-card> に届く。
    【実験】DevTools の Elements で、v-card の DOM に
            class="recipe-card ..." が付いているのを確認する。
  -->
  <v-card v-bind="$attrs">
    <!--
      【Vue機能 / Sec9 / @p2】$slots による存在チェック
      親が #header を渡さなかったときに、空の <header> が
      余白だけ作ってしまうのを防ぐ。
      $slots には「親から渡された slot」だけが入る。
    -->
    <header v-if="$slots.header" class="base-card__header">
      <!-- 【Vue機能 / Sec9 / @p2】名前付き slot -->
      <slot name="header" />
    </header>

    <div class="base-card__body">
      <!--
        名前のない slot は「デフォルト slot」。
        親が <BaseCard>ここ</BaseCard> と書いた中身が入る。
      -->
      <slot />
    </div>

    <footer v-if="$slots.actions" class="base-card__actions">
      <slot name="actions" />
    </footer>
  </v-card>
</template>

<style scoped>
/**
 * 【Vue機能 / Sec5 / @p2】scoped CSS の効き方
 *   scoped を付けると、このファイルのテンプレートにある要素にだけ当たる。
 *   ただし **slot に差し込まれた中身は「親のもの」** なので、
 *   ここのセレクタは当たらない。それを当てたいときは :slotted() を使う。
 */
.base-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
}

.base-card__body {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.base-card__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.25rem;
}
</style>
