<script setup>
/**
 * ============================================================
 *  RecipeFilterBar.vue  /  @phase 4.5（Vuetify 全面採用）
 * ------------------------------------------------------------
 *  検索・絞り込み・並び替えの操作パネル。
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : defineModel() を複数使う（引数付き v-model）
 *    ・ Vuetify のフォームコンポーネントに v-model を繋ぐ
 *
 *  【Phase 4.5 で何が変わったか】
 *    素の <input> / <select> を Vuetify のコンポーネントに置き換えた。
 *    **defineModel の部分は1行も変わっていない**のがポイント。
 *    v-model の仕組み自体は素の要素でも Vuetify でも同じで、
 *    「modelValue prop + update:modelValue イベント」の組でしかない。
 *
 *  【なくなった落とし穴】
 *    素の <input type="range"> は文字列を返すので v-model.number が要った。
 *    v-slider は最初から数値を emit するので、修飾子が不要になった。
 *    → Vuetify が肩代わりしてくれる面と、Vue の素の挙動を知らないと
 *      「なぜ不要なのか」が分からない面が、ちょうど表裏になっている。
 * ============================================================
 */
import { computed } from 'vue'

import { formatMinutes } from '@/utils/format'

/**
 * 【Vue機能 / Sec10 / @p3】引数付きの defineModel()
 *   defineModel('categoryId') は
 *     ・categoryId という prop
 *     ・update:categoryId というイベント
 *   を作る。親側は v-model:category-id="..." と書ける。
 *
 * 【なぜ複数持てるのか】v-model は「特定の名前の prop とイベントの組」に
 *   すぎないので、名前を変えればいくつでも共存できる。
 */
const keyword = defineModel('keyword', { type: String, default: '' })
const categoryId = defineModel('categoryId', { type: String, default: 'all' })
const favoriteOnly = defineModel('favoriteOnly', { type: Boolean, default: false })
const maxMinutes = defineModel('maxMinutes', { type: Number, default: 120 })
const sortBy = defineModel('sortBy', { type: String, default: 'newest' })
const allFavorited = defineModel('allFavorited', { type: Boolean, default: false })

const props = defineProps({
  categories: { type: Array, default: () => [] },
  recentKeywords: { type: Array, default: () => [] },
  hasResults: { type: Boolean, default: false },
})

const emit = defineEmits(['reset'])

const maxMinutesLabel = computed(() => formatMinutes(maxMinutes.value))

/**
 * 【@p4.5】v-select は「選択肢の配列」を items で受け取る
 * 【なぜ加工が要るのか】v-select の既定は { title, value } という形。
 *   カテゴリは { id, name } なので、そのままでは表示できない。
 *   item-title / item-value で対応づける方法もあるが、
 *   「すべて」を先頭に足したいので、ここで配列を組み立てている。
 */
const categoryItems = computed(() => [
  { title: 'すべて', value: 'all' },
  ...props.categories.map((category) => ({ title: category.name, value: category.id })),
])

const sortItems = [
  { title: '新しい順', value: 'newest' },
  { title: '調理時間が短い順', value: 'time' },
  { title: 'やさしい順', value: 'difficulty' },
]
</script>

<template>
  <v-card variant="outlined" class="pa-4">
    <!--
      【@p4.5】v-row / v-col は Vuetify のグリッド
      cols は画面幅が狭いときの列数、md は中くらい以上のときの列数。
      12 分割が基準なので md="4" なら 1行に3つ並ぶ。
    -->
    <v-row dense>
      <v-col cols="12" md="4">
        <!--
          v-model="keyword" と書くだけでよい。
          Vuetify のコンポーネントが modelValue prop と
          update:modelValue イベントを実装しているため。
          【なぜ密度やスタイルを書かないのか】plugins/vuetify.js の
          defaults にまとめてあるので、ここでは指定不要。
        -->
        <v-text-field
          v-model="keyword"
          label="キーワード"
          placeholder="肉じゃが、作り置き…"
          prepend-inner-icon="mdi-magnify"
          clearable
          hide-details
        />
      </v-col>

      <v-col cols="6" md="4">
        <v-select v-model="categoryId" :items="categoryItems" label="カテゴリ" hide-details />
      </v-col>

      <v-col cols="6" md="4">
        <v-select v-model="sortBy" :items="sortItems" label="並び替え" hide-details />
      </v-col>

      <v-col cols="12">
        <!--
          【@p4.5】v-slider は最初から数値を emit する
          素の <input type="range"> なら v-model.number が要るところ。
          thumb-label でつまみの上に現在値を出せる。
        -->
        <v-slider
          v-model="maxMinutes"
          :min="10"
          :max="120"
          :step="5"
          :label="`調理時間 ${maxMinutesLabel}以内`"
          thumb-label
          hide-details
        />
      </v-col>
    </v-row>

    <v-divider class="my-3" />

    <div class="d-flex flex-wrap align-center ga-4">
      <!-- v-switch / v-checkbox の v-model は真偽値を扱う -->
      <v-switch
        v-model="favoriteOnly"
        label="お気に入りのみ"
        color="primary"
        density="compact"
        hide-details
      />

      <v-checkbox
        v-model="allFavorited"
        label="表示中をすべてお気に入り"
        color="primary"
        density="compact"
        :disabled="!hasResults"
        hide-details
      />

      <v-spacer />

      <v-btn variant="text" size="small" @click="emit('reset')">条件をリセット</v-btn>
    </div>

    <div v-if="recentKeywords.length > 0" class="d-flex flex-wrap align-center ga-2 mt-3">
      <span class="text-caption text-medium-emphasis">最近の検索</span>
      <!--
        v-chip はクリックできる小さなラベル。
        素の <button class="tag"> を自作していたのを置き換えた。
      -->
      <v-chip
        v-for="word in recentKeywords"
        :key="word"
        size="small"
        variant="tonal"
        @click="keyword = word"
      >
        {{ word }}
      </v-chip>
    </div>
  </v-card>
</template>
