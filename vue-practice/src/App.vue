<script setup>
/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ アプリ全体の骨組み（レイアウト）をどこに置くか
 *  ・ Vuetify のレイアウトコンポーネントの入れ子ルール
 *  ・ <RouterView /> が「今の URL に対応する画面」に差し替わること
 *  【コース Sec.5 / Sec.13】
 */
import { RouterView } from 'vue-router'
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
      <v-app-bar-title>Recipe Box</v-app-bar-title>
    </v-app-bar>

    <v-main>
      <v-container>
        <!--
          【Vue機能 / Sec13 / @p0】RouterView
          今の URL に対応するコンポーネントがここに描画される。
          対応関係は router/index.js の routes で定義している。
          TODO(p5): ここを <KeepAlive> で包み、一覧の状態を保持できるようにする
        -->
        <RouterView />
      </v-container>
    </v-main>
  </v-app>
</template>
