import { createRouter, createWebHistory } from 'vue-router'

import { findRecipe } from '@/data/recipeStore'
import RecipeListView from '@/views/RecipeListView.vue'

/**
 * ============================================================
 *  router/index.js  /  @phase 3
 * ------------------------------------------------------------
 *  URL と画面の対応づけ。
 *
 *  【このファイルで学ぶこと】
 *    Sec13 : 履歴モード、名前付きルート、動的ルート、props: true
 *    Sec13 : 遅延読み込み（ルート単位のコード分割）
 *    Sec13 : ナビゲーションガード（beforeEnter / beforeEach）
 *    Sec13 : catch-all による 404
 * ============================================================
 */
const router = createRouter({
  // 【Vue機能 / Sec13 / @p0】createWebHistory — 履歴モード
  // 【比較】createWebHashHistory だと /#/recipes のように # が付く。
  //         # 付きはサーバー設定が不要な代わりに URL が野暮ったい。
  // 【落とし穴】この履歴モードは本番で「/recipes/r1 を直接開くと 404」になる。
  //             サーバー側で全パスを index.html に返す設定が必要。
  //             （S3 + CloudFront なら 403/404 → /index.html にフォールバック）
  history: createWebHistory(import.meta.env.BASE_URL),

  routes: [
    {
      path: '/',
      name: 'recipe-list',
      component: RecipeListView,
      meta: { title: 'レシピ一覧' },
    },

    {
      // 【落とし穴 / @p3】/recipes/new と /recipes/:id の順序
      //   一見 :id が "new" にもマッチしそうだが、vue-router は
      //   「静的な文字列のほうが具体的」と点数付けするので new が優先される。
      //   とはいえ読む人が不安になるので、具体的なものを上に書いておく。
      path: '/recipes/new',
      name: 'recipe-create',
      // 【Vue機能 / Sec13 / @p3】遅延読み込み（ルート単位のコード分割）
      // 【なぜ】この画面のコードは、最初に一覧を開いた時点では要らない。
      //   () => import(...) と書くと別ファイルに切り出され、
      //   実際にこのルートへ来たときに初めて読み込まれる。
      // 【実験】DevTools の Network を開いたまま「新規作成」を押すと、
      //   その瞬間に新しい .js が読み込まれるのが見える。
      component: () => import('@/views/RecipeEditView.vue'),
      meta: { title: 'レシピを追加' },
    },

    {
      // 【Vue機能 / Sec13 / @p3】動的ルート
      //   :id の部分は何でもマッチし、route.params.id で取り出せる。
      path: '/recipes/:id',
      name: 'recipe-detail',
      component: () => import('@/views/RecipeDetailView.vue'),
      // 【Vue機能 / Sec13 / @p3】props: true
      // 【なぜ】これを付けると params が **props として** コンポーネントに渡る。
      //   コンポーネント側が useRoute() を呼ばなくて済むので、
      //   ルーターに依存しなくなる。単体で再利用でき、テストも props を
      //   渡すだけになる。
      props: true,
      meta: { title: 'レシピ詳細' },

      /**
       * 【Vue機能 / Sec13 / @p3】beforeEnter — このルートに入る直前だけ動くガード
       *
       * 【落とし穴 / 最重要 / @p3】vue-router 5 では next() が非推奨
       *   型定義に次のように明記されている:
       *     @deprecated Return a value from the guard instead of calling next(value)
       *
       *   Udemy のコース動画が next() で説明していたら、こう読み替える:
       *
       *     next()                  →  return true         （そのまま進む / 何も返さない）
       *     next(false)             →  return false        （移動をキャンセル）
       *     next('/login')          →  return '/login'     （別の場所へ飛ばす）
       *     next({ name: 'x' })     →  return { name: 'x' }
       *
       *   return するほうが「この関数は行き先を決めるもの」と読めて分かりやすい。
       */
      beforeEnter: (to) => {
        if (findRecipe(to.params.id)) return true

        // 存在しない id なら 404 画面へ。next() は使わない
        return { name: 'not-found', params: { pathMatch: to.path.slice(1).split('/') } }
      },
    },

    {
      path: '/recipes/:id/edit',
      name: 'recipe-edit',
      component: () => import('@/views/RecipeEditView.vue'),
      props: true,
      meta: { title: 'レシピを編集' },
      beforeEnter: (to) => {
        if (findRecipe(to.params.id)) return true
        return { name: 'not-found', params: { pathMatch: to.path.slice(1).split('/') } }
      },
    },

    {
      // 【Vue機能 / Sec13 / @p3】catch-all（どのルートにも当たらなかったとき）
      //   :pathMatch(.*)* の (.*) は正規表現、末尾の * は「/ 区切りで繰り返す」。
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { title: 'ページが見つかりません' },
    },
  ],

  /**
   * 【Vue機能 / Sec13 / @p3】scrollBehavior — 画面遷移時のスクロール位置
   * 【なぜ】既定では位置がそのままなので、一覧の下のほうから詳細へ飛ぶと
   *   詳細ページの途中から表示されてしまう。
   * savedPosition はブラウザの「戻る」で来たときだけ入っている。
   * それを返すと、一覧に戻ったとき元の位置が復元される。
   */
  scrollBehavior(to, from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

/**
 * 【Vue機能 / Sec13 / @p3】beforeEach — すべての遷移の前に動くグローバルガード
 * ここではページタイトルの設定に使っている。
 * 【なぜ meta に持たせるのか】タイトルは「そのルートの情報」なので、
 *   ルート定義の隣に書いてあるほうが探しやすい。
 * ここでも next() は呼ばない。何も返さなければ、そのまま遷移する。
 */
router.beforeEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} — Recipe Box` : 'Recipe Box'
})

export default router
