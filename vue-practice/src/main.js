/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ Vue アプリの起動手順（createApp → use → mount）
 *  ・ プラグインの登録（app.use）とその順序
 *  【コース Sec.2 / Sec.5】
 */
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import vuetify from './plugins/vuetify'
import { API_BASE_URL } from './services/config'

// 【@p0】設定の検証をアプリ起動時に走らせる
// 【なぜ】config.js はトップレベルで VITE_API_BASE_URL の有無を検査し、
//         未設定なら例外を投げる。ここで import しておくことで、その検査が
//         「画面を開いた瞬間」に走る。使う段になって初めて気づくより早い。
// 【比較】import.meta.env.DEV は開発時だけ true。本番ビルドでは Vite が
//         静的に false と判定し、この if ブロックごと取り除く（dead code
//         elimination）。だから本番バンドルにログは残らない。
if (import.meta.env.DEV) {
  console.log(`[Recipe Box] API_BASE_URL = ${API_BASE_URL}`)
}

// 【Vue機能 / Sec2 / @p0】createApp — アプリのインスタンスを作る
// 【なぜ】Vue 2 は new Vue() でグローバルに1つだけだったが、Vue 3 は
//         createApp で「独立したアプリ」を1ページに複数持てる。設定が
//         他のアプリに漏れないのが利点。
const app = createApp(App)

// 【Vue機能 / Sec5 / @p0】app.use — プラグインの登録
// 【なぜ】use() を呼ぶとプラグインの install() が実行され、コンポーネントや
//         ディレクティブ、$router などがアプリ全体に注入される。
//         「グローバル登録」の正体がこれ。
// 【落とし穴】必ず mount() より前に呼ぶこと。後に書いても反映されない。
app.use(createPinia())
app.use(router)
app.use(vuetify)

// index.html の <div id="app"> に描画する。ここで初めて画面に出る。
app.mount('#app')
