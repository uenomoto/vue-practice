/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ Vue の「プラグイン」とは何か（app.use() で組み込む拡張機能）
 *  ・ Vuetify のテーマを自分で定義する方法
 *  【コース Sec.5】
 */

// 【落とし穴 / @p0】この2つの import を忘れると、コンポーネントは動くのに
//   スタイルが当たらない／アイコンが豆腐（□）になる、という症状が出る。
//   'vuetify/styles' はプリコンパイル済みの CSS なので、これを使う限り
//   sass のインストールは不要。
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'

import { createVuetify } from 'vuetify'

/**
 * 【なぜ main.js に直接書かないのか】
 *   テーマ定義はこの先育っていく。main.js は「アプリの組み立て」だけに
 *   集中させ、設定はファイルを分けておくほうが後で読みやすい。
 */
export default createVuetify({
  theme: {
    defaultTheme: 'recipeLight',

    // 【@p0】テーマは「名前 → 色の組」の辞書。コンポーネント側では
    //   color="primary" のように名前で参照するので、あとから配色を
    //   変えても全画面に一括で反映される。
    themes: {
      recipeLight: {
        dark: false,
        colors: {
          primary: '#2F7A5C', // 深い緑。アプリの基調色
          secondary: '#6A7C73',
          accent: '#D98B52',
          error: '#B3261E',
          warning: '#A85C25',
          info: '#2F6F8F',
          success: '#2F7A5C',
          background: '#F6F8F6',
          surface: '#FFFFFF',
        },
      },
      recipeDark: {
        dark: true,
        colors: {
          primary: '#66C89C',
          secondary: '#84968D',
          accent: '#D98B52',
          error: '#F2B8B5',
          warning: '#D9945C',
          info: '#7FB8D4',
          success: '#66C89C',
          background: '#0F1613',
          surface: '#161F1B',
        },
      },
    },
  },

  icons: {
    // mdi = Material Design Icons。<v-icon icon="mdi-heart" /> のように使う。
    // アイコン名は https://pictogrammers.com/library/mdi/ で検索できる。
    defaultSet: 'mdi',
  },

  // 【@p0】全コンポーネントの既定 props。個別指定があればそちらが勝つ。
  // 【なぜ】毎回 <v-btn variant="flat"> と書かなくて済み、見た目も揃う。
  defaults: {
    VBtn: { variant: 'flat' },
    VTextField: { variant: 'outlined', density: 'comfortable' },
    VSelect: { variant: 'outlined', density: 'comfortable' },
  },
})
