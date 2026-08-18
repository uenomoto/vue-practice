<script setup>
/**
 * ============================================================
 *  BaseBadge.vue  /  @phase 2
 * ------------------------------------------------------------
 *  カテゴリ名などを丸い枠で囲って表示する小さな部品。
 *
 *  【このファイルで学ぶこと】
 *    Sec6 : props の default（値を渡さなくても壊れないようにする）
 *    Sec9 : デフォルト slot と「フォールバックコンテンツ」
 *    Sec5 : フォールスルー属性の**自動**継承（BaseCard との対比）
 *
 *  【BaseCard との違い】
 *    BaseCard は inheritAttrs: false で属性の置き場所を明示している。
 *    こちらは何も書いていないので、親が渡した class などは
 *    **自動でルート要素（<span>）に付く**。これが Vue の既定の動き。
 *    ルート要素が1つのときは、この自動継承で十分なことが多い。
 * ============================================================
 */
defineProps({
  label: {
    type: String,
    default: '',
  },
})
</script>

<template>
  <span class="badge">
    <!--
      【Vue機能 / Sec9 / @p2】フォールバックコンテンツ
      <slot> の中に書いた内容は「親が何も渡さなかったときの既定値」。
      ここでは label prop を既定値にしているので、
        <BaseBadge label="和食" />           → 和食
        <BaseBadge><b>和食</b></BaseBadge>   → 太字の和食（slot が優先）
      の両方の書き方ができる。
      【なぜ両対応にするのか】単純な文字列なら prop のほうが短く書ける。
        マークアップを入れたくなったときだけ slot に切り替えられる。
    -->
    <slot>{{ label }}</slot>
  </span>
</template>

<style scoped>
.badge {
  padding: 0.1rem 0.45rem;
  border: 1px solid currentColor;
  border-radius: 999px;
  font-size: 0.72rem;
}
</style>
