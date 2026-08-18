import { createRouter, createWebHistory } from 'vue-router'
import RecipeListView from '@/views/RecipeListView.vue'

/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ ルーティング（URL と画面の対応づけ）の書き方
 *  ・ 履歴モードの2種類とその違い
 *  【コース Sec.13】
 *
 *  Phase 0 の今は1ルートだけ。Phase 3 で詳細・登録・編集を足していく。
 */
const router = createRouter({
  // 【Vue機能 / Sec13 / @p0】createWebHistory — 履歴モード
  // 【比較】createWebHashHistory だと /#/recipes のように # が付く。
  //         # 付きはサーバー設定が不要な代わりに URL が野暮ったい。
  // 【落とし穴】この履歴モードは本番で「/recipes を直接開くと 404」になる。
  //             サーバー側で全パスを index.html に返す設定が必要。
  //             （S3 + CloudFront なら 403/404 → /index.html にフォールバック）
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      // 【なぜ name を付けるか】router.push({ name: 'recipe-list' }) と
      //   書けるようになる。後で URL を変えてもリンクが壊れない。
      name: 'recipe-list',
      component: RecipeListView,
    },

    // TODO(p3): /recipes/:id（詳細）を追加。動的ルートと props: true を学ぶ
    // TODO(p3): /recipes/new（登録）、/recipes/:id/edit（編集）を追加
    // TODO(p3): /:pathMatch(.*)* で 404 ページを追加
  ],
})

export default router
