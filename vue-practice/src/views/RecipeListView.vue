<script setup>
/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  Phase 1 で、このファイルに「あえて全部」書きます。
 *
 *   ・ ref / reactive          【Sec.2】
 *   ・ computed / watch        【Sec.3】
 *   ・ v-model / class バインディング【Sec.3】
 *   ・ v-if / v-show / v-for   【Sec.4】
 *
 *  意図的に1ファイルを肥大化させます（300行くらいになる想定）。
 *  読みにくくなる感覚を先に味わうことで、Phase 2 の
 *  「なぜコンポーネントに分けるのか」が理屈でなく体感で分かるからです。
 *  不安にならなくて大丈夫です。分割は Phase 2 で必ずやります。
 */
</script>

<template>
  <div>
    <h1 class="text-h4 mb-2">Recipe Box</h1>
    <p class="text-body-2 text-medium-emphasis mb-6">
      Phase 0 完了。ここに Phase 1 でレシピ一覧を作っていきます。
    </p>

    <!-- Phase 0 の疎通確認用。Phase 1 でこのカードごと置き換える -->
    <v-alert type="success" variant="tonal" density="comfortable">
      Vuetify が有効です。テーマ色・アイコン・レイアウトが効いていれば成功です。
    </v-alert>
  </div>
</template>
