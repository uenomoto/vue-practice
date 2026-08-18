<script setup>
/**
 * ============================================================
 *  NotFoundView.vue  /  @phase 3
 * ------------------------------------------------------------
 *  どのルートにも当たらなかったときの画面。
 *
 *  【このファイルで学ぶこと】
 *    Sec13 : catch-all ルート（/:pathMatch(.*)*）と、その params の中身
 *
 *  【なぜ 404 を用意するのか】
 *    用意しないと、存在しない URL を開いたときに
 *    「何も描画されない真っ白な画面」になる。ユーザーは
 *    アプリが壊れたのか URL を間違えたのか判断できない。
 * ============================================================
 */
import { useRoute } from 'vue-router'

// 【Vue機能 / Sec13 / @p3】useRoute — 今いる場所の情報を読む
// 【比較】useRouter() は「移動させる」、useRoute() は「今どこか読む」。
// 【落とし穴】route は reactive なオブジェクト。
//   const { path } = useRoute() と分割代入するとリアクティビティが失われる。
const route = useRoute()
</script>

<template>
  <div class="not-found">
    <p class="not-found__code">404</p>
    <h1 class="text-h5">ページが見つかりません</h1>

    <p class="not-found__path">
      <code>{{ route.fullPath }}</code>
    </p>

    <p class="not-found__hint">レシピが削除されたか、URL が間違っている可能性があります。</p>

    <RouterLink :to="{ name: 'recipe-list' }" class="btn">レシピ一覧へ</RouterLink>
  </div>
</template>

<style scoped>
.not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 3.5rem 1rem;
  text-align: center;
}

.not-found__code {
  margin: 0;
  font-size: 3.5rem;
  line-height: 1;
  font-weight: 700;
  color: rgb(var(--v-theme-primary));
  opacity: 0.35;
}

.not-found__path {
  margin: 0;
  font-size: 0.85rem;
  opacity: 0.8;
  word-break: break-all;
}

.not-found__hint {
  margin: 0 0 0.5rem;
  font-size: 0.9rem;
  opacity: 0.75;
}

/* RouterLink は <a> になるので、ボタンに見せるための調整 */
.not-found a.btn {
  text-decoration: none;
}
</style>
