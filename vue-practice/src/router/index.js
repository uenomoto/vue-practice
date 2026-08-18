import { createRouter, createWebHistory } from 'vue-router'

import { useRecipeStore } from '@/stores/recipes'
import RecipeListView from '@/views/RecipeListView.vue'

/**
 * ============================================================
 *  router/index.js  /  @phase 4（Phase 3 から更新）
 * ------------------------------------------------------------
 *  URL と画面の対応づけ。
 *
 *  【このファイルで学ぶこと】
 *    Sec13 : 履歴モード、名前付きルート、動的ルート、props: true
 *    Sec13 : 遅延読み込み（ルート単位のコード分割）
 *    Sec13 : ナビゲーションガード（beforeEnter / beforeEach）
 *    Sec13 : **非同期**ガード（@p4 で追加）
 *
 *  【Phase 3 から何が変わったか】
 *    データがサーバーから来るようになったので、beforeEnter で
 *    「レシピが存在するか」を調べる前に **読み込みを待つ** 必要が出た。
 *    URL を直接開いたときはストアがまだ空で、待たずに調べると
 *    存在するレシピまで 404 になってしまう。
 * ============================================================
 */
const router = createRouter({
  // 【Vue機能 / Sec13 / @p0】createWebHistory — 履歴モード
  // 【比較】createWebHashHistory だと /#/recipes のように # が付く。
  // 【落とし穴】この履歴モードは本番で「/recipes/r1 を直接開くと 404」になる。
  //             サーバー側で全パスを index.html に返す設定が必要。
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
      //   vue-router は「静的な文字列のほうが具体的」と点数付けするので
      //   new が優先される。とはいえ読む人が不安になるので上に書いておく。
      path: '/recipes/new',
      name: 'recipe-create',
      // 【Vue機能 / Sec13 / @p3】遅延読み込み（ルート単位のコード分割）
      // 【実験】DevTools の Network を開いたまま「レシピを追加」を押すと、
      //   その瞬間に新しい .js が読み込まれるのが見える。
      component: () => import('@/views/RecipeEditView.vue'),
      meta: { title: 'レシピを追加' },
      beforeEnter: ensureRecipesLoaded,
    },

    {
      // 【Vue機能 / Sec13 / @p3】動的ルート。route.params.id で取り出せる
      path: '/recipes/:id',
      name: 'recipe-detail',
      component: () => import('@/views/RecipeDetailView.vue'),
      // 【Vue機能 / Sec13 / @p3】props: true で params を props として渡す
      // 【なぜ】コンポーネントが useRoute() を呼ばずに済み、
      //   ルーターに依存しなくなる。単体で再利用でき、テストも楽になる。
      props: true,
      meta: { title: 'レシピ詳細' },
      beforeEnter: requireRecipe,
    },

    {
      path: '/recipes/:id/edit',
      name: 'recipe-edit',
      component: () => import('@/views/RecipeEditView.vue'),
      props: true,
      meta: { title: 'レシピを編集' },
      beforeEnter: requireRecipe,
    },

    {
      // 【Vue機能 / Sec13 / @p3】catch-all（どのルートにも当たらなかったとき）
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { title: 'ページが見つかりません' },
    },
  ],

  /**
   * 【Vue機能 / Sec13 / @p3】scrollBehavior
   * savedPosition はブラウザの「戻る」で来たときだけ入っている。
   * それを返すと、一覧に戻ったとき元の位置が復元される。
   */
  scrollBehavior(to, from, savedPosition) {
    return savedPosition ?? { top: 0 }
  },
})

/**
 * 【Vue機能 / Sec13 / @p4】非同期のナビゲーションガード
 *
 * ガードは Promise を返してよく、Vue Router は解決するまで遷移を待つ。
 * つまり「データが届いてから画面を出す」制御がここで書ける。
 *
 * 【なぜガードの中で useRecipeStore() を呼べるのか】
 *   main.js で app.use(createPinia()) を app.use(router) より先に
 *   実行しているため、ガードが動く時点では Pinia が有効になっている。
 * 【落とし穴】この関数をモジュールのトップレベルで呼んではいけない。
 *   まだ Pinia が登録されていない時点で実行され、エラーになる。
 */
async function ensureRecipesLoaded() {
  const recipeStore = useRecipeStore()

  try {
    await recipeStore.ensureLoaded()
  } catch {
    // 読み込みに失敗しても遷移は許す。
    // 画面側がストアの error を見てエラー表示を出すため。
  }

  return true
}

/**
 * レシピが存在するときだけ通す。無ければ 404 へ。
 *
 * 【落とし穴 / 最重要 / @p3】vue-router 5 では next() が非推奨
 *   型定義に次のように明記されている:
 *     @deprecated Return a value from the guard instead of calling next(value)
 *
 *   コース動画が next() で説明していたら、こう読み替える:
 *     next()              →  return true         （そのまま進む）
 *     next(false)         →  return false        （移動をキャンセル）
 *     next('/login')      →  return '/login'     （別の場所へ飛ばす）
 *     next({ name: 'x' }) →  return { name: 'x' }
 */
async function requireRecipe(to) {
  await ensureRecipesLoaded()

  const recipeStore = useRecipeStore()
  if (recipeStore.findById(to.params.id)) return true

  // 読み込み自体に失敗している場合は、404 ではなく画面側でエラーを出させる
  if (recipeStore.error) return true

  return { name: 'not-found', params: { pathMatch: to.path.slice(1).split('/') } }
}

/**
 * 【Vue機能 / Sec13 / @p3】beforeEach — すべての遷移の前に動くグローバルガード
 * ここではページタイトルの設定に使っている。
 * 何も返さなければ、そのまま遷移する（next() は呼ばない）。
 */
router.beforeEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} — Recipe Box` : 'Recipe Box'
})

export default router
