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
