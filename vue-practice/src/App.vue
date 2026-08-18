<script setup>
/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ アプリ全体の骨組み（レイアウト）をどこに置くか
 *  ・ Vuetify のレイアウトコンポーネントの入れ子ルール
 *  ・ <RouterView> のスコープ付き slot と <KeepAlive> の組み合わせ
 *  【コース Sec.5 / Sec.9 / Sec.13】
 */
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <!--
    【@p0】Vuetify のレイアウトは入れ子の順序が決まっている

      <v-app>          ← 必ず最上位。テーマ色と画面の高さの基準になる
        <v-app-bar>    ← 上部バー
        <v-main>       ← 本文。app-bar の高さぶんの余白が自動で入る

    【落とし穴】<v-main> の外にコンテンツを置くと app-bar の下に潜り込む。
    【落とし穴】assets/main.css で #app に max-width や grid を掛けると
                <v-app> が画面いっぱいに広がらず崩れる（Phase 0 で削除済み）。
  -->
  <v-app>
    <v-app-bar color="primary" flat>
      <!-- v-icon のアイコン名は mdi- で始まる（plugins/vuetify.js で mdi を既定に設定） -->
      <v-icon icon="mdi-silverware-fork-knife" class="ms-4" />
      <v-app-bar-title>
        <!--
          【Vue機能 / Sec13 / @p3】RouterLink
          <a href> と違い、ページ全体を再読み込みせずに画面だけ差し替える。
        -->
        <RouterLink :to="{ name: 'recipe-list' }" class="app-title">Recipe Box</RouterLink>
      </v-app-bar-title>

      <!--
        【@p5】アプリバーは「画面の行き来」だけに絞っている
        「レシピを追加」はモーダルになり、モーダルは一覧画面が持っている。
        アプリバーから開こうとすると「どの画面にいても使える共有のモーダル」が
        必要になり、そのためだけに状態を全体へ持ち上げることになる。
        追加ボタンは一覧画面にあれば足りる、と判断した。

        【@p6】v-btn の to は内部で RouterLink になる。
        現在地のときに自動で強調されるので、active-class を書かなくてよい。
      -->
      <v-btn :to="{ name: 'recipe-list' }" variant="text" prepend-icon="mdi-book-open-variant">
        レシピ
      </v-btn>
      <v-btn
        :to="{ name: 'menu-calendar' }"
        variant="text"
        prepend-icon="mdi-calendar"
        class="me-2"
      >
        献立
      </v-btn>
    </v-app-bar>

    <v-main>
      <v-container>
        <!--
          【Vue機能 / Sec13 / @p5】<RouterView> のスコープ付き slot
          v-slot="{ Component }" と書くと、「今の URL に対応する
          コンポーネント」を受け取れる。受け取ったものを自分で
          <component :is> に渡すので、間に <KeepAlive> を挟める。

          【Vue機能 / Sec9 / @p5】<KeepAlive>
          包んだコンポーネントを、画面から消えても**破棄せずに残す**。
          一覧 → 詳細 → 戻る としたとき、検索キーワードや
          スクロール位置が復元される。
          【なぜ include で絞るのか】全部残すとメモリを食い続けるうえ、
            「開くたびに最新を取りに行ってほしい」画面まで止まってしまう。
            残したいものだけを名前で指定する。
          【落とし穴】include に書く名前は**コンポーネント名**。
            <script setup> ではファイル名から推論されるので、
            ファイル名を変えると静かに効かなくなる。
          【実験】include を外して一覧 → 詳細 → 戻る をすると、
            検索キーワードが消えるのが分かる。
          【@p6 の判断】献立カレンダーは include に**入れない**。
            開くたびに最新の献立を取り直したいので、
            毎回マウントされるほうが都合がよい。
            「状態を保ちたい画面」だけを残す、という基準で選ぶ。
        -->
        <RouterView v-slot="{ Component }">
          <KeepAlive :include="['RecipeListView']">
            <component :is="Component" />
          </KeepAlive>
        </RouterView>
      </v-container>
    </v-main>
  </v-app>
</template>

<style scoped>
/* app-bar の中のアプリ名リンクは、地の色に合わせて下線なしにする */
.app-title {
  color: inherit;
  text-decoration: none;
}
</style>
