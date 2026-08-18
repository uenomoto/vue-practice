import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import vuetify from 'vite-plugin-vuetify'

/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ Vite が何をしているのか（開発サーバー + 本番ビルド）
 *  ・ プラグインの役割と「並び順」に意味があること
 *  ・ server.proxy が何を解決しているか（CORS が不要になる理由）
 *  【コース Sec.2】
 */
export default defineConfig({
  plugins: [
    // 【ビルドツール / Sec2 / @p0】.vue ファイルを JS に変換する
    // 【なぜ】ブラウザは .vue を理解できない。<template>/<script>/<style>
    //         に分解し、render 関数を持つ JS にコンパイルしている。
    vue(),

    // JSX 記法を有効にする。今は未使用だが、後で
    // 「テンプレートは render 関数になる」を実演するために残しておく。
    vueJsx(),

    // ブラウザに Vue DevTools のパネルを埋め込む
    vueDevTools(),

    // 【ビルドツール / @p0】Vuetify コンポーネントの自動 import
    // 【なぜ】これは魔法ではない。<v-btn> と書くとプラグインがテンプレートを
    //         走査し、ビルド時に import { VBtn } from 'vuetify/components'
    //         を自動挿入している（＝コード生成）。Vuetify は数百個あるので、
    //         使ったものだけ import させて tree-shaking するための仕組み。
    // 【落とし穴】必ず vue() より後ろに置くこと。逆にすると .vue が未変換の
    //             まま渡り「Failed to resolve component: v-btn」になる。
    // 【実験】autoImport: false にして再起動 → 上記エラーが出るのを確認する。
    vuetify({ autoImport: true }),
  ],

  resolve: {
    alias: {
      // '@' を src/ の別名にする。'../../components/...' を書かずに済む。
      // 【落とし穴】エディタの補完を効かせるには jsconfig.json にも同じ
      //             paths 設定が要る（ビルド用と補完用で2箇所必要）。
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },

  server: {
    // Docker コンテナ内で動かすため 0.0.0.0 で listen する。
    // これがあるので `npm run dev -- --host` の --host は不要。
    host: true,

    /**
     * 【@p0】/api を json-server(3000) へ中継する
     *
     *   ホストのブラウザ
     *      │ http://localhost:5173/api/recipes
     *      ▼
     *   Vite dev server :5173   ← ホストに公開しているのはここだけ
     *      │ proxy: /api → 127.0.0.1:3000（rewrite で /api を除去）
     *      ▼
     *   json-server :3000       ← コンテナ内部専用。公開していない
     *      ▼
     *   db.json
     *
     * 【なぜ】ブラウザから見ると全部 localhost:5173 の「同一オリジン」に
     *         なる。だから CORS の設定が一切要らない。もしブラウザから直接
     *         3000 番を叩くとオリジンが違うので、サーバー側に CORS ヘッダが
     *         必要になる。プロキシはそれを丸ごと回避している。
     *
     * 【将来】AWS に載せるときも CloudFront で /api/* を API Gateway へ、
     *         /* を S3 へ振り分ければ、同じ「同一オリジン」構成を本番でも
     *         再現できる。つまりフロントのコードは変えなくてよい。
     */
    proxy: {
      '/api': {
        // 【落とし穴】'localhost' にしてはいけない。Node 18 以降は localhost を
        //             IPv6 の ::1 に優先解決するため、json-server が IPv4 のみで
        //             listen していると ECONNREFUSED ::1:3000 になる。
        //             package.json 側でも --host 127.0.0.1 を指定して揃えている。
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
        // 【落とし穴】これを忘れると json-server に /api/recipes が届いて 404。
        //             json-server 側のパスは /recipes なので /api を剥がす。
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },

    // WSL2 + bind mount で HMR が効かない場合のみ有効化する。
    // CPU を食うので最後の手段。
    // watch: { usePolling: true },
  },
})
