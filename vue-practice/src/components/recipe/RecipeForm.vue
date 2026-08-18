<script setup>
/**
 * ============================================================
 *  RecipeForm.vue  /  @phase 4.5（Vuetify 全面採用）
 * ------------------------------------------------------------
 *  レシピの新規作成・編集で共通して使うフォーム。
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : v-model 修飾子 .trim / .number / .lazy の使い分け
 *    Sec3  : watch の deep オプション
 *    Sec6  : props を編集用にコピーしてから使う
 *
 *  【なぜ props を直接編集しないのか】
 *    props は読み取り専用。かつ「保存を押すまで元データを変えない」
 *    のがフォームのあるべき挙動。だから受け取った値をコピーして、
 *    そのコピーを編集する。保存時にまとめて親へ渡す。
 *
 *  【Phase 4.5 の注意】
 *    修飾子は Vuetify のコンポーネントでも効く。ただしこれは
 *    v-text-field が「素の <input> をそのまま包んでいる」からではなく、
 *    Vue が v-model の展開時に変換を挟むため。
 *    自作コンポーネントに .trim を付けても、子が実装しなければ無視される
 *    （Phase 3 の BaseTextField で扱った落とし穴）。
 * ============================================================
 */
import { computed, reactive, watch } from 'vue'

import IngredientEditor from '@/components/recipe/IngredientEditor.vue'

const props = defineProps({
  recipe: { type: Object, required: true },
  categories: { type: Array, default: () => [] },
  submitLabel: { type: String, default: '保存' },
  saving: { type: Boolean, default: false },
})

const emit = defineEmits({
  submit: (payload) => typeof payload.title === 'string' && payload.title.length > 0,
  cancel: null,
  // フォームに未保存の変更があるかを親へ伝える（離脱ガードで使う）
  'dirty-change': (isDirty) => typeof isDirty === 'boolean',
})

/**
 * 【なぜ structuredClone なのか】
 *   浅いコピー（{ ...props.recipe }）だと ingredients 配列は共有されたまま。
 *   材料を1行足しただけで元データが変わってしまい、
 *   「キャンセルしたのに変更が残る」という事故になる。
 */
const form = reactive(structuredClone(props.recipe))

// 変更があったかの判定に使う「編集開始時点のスナップショット」
let snapshot = JSON.stringify(props.recipe)

/**
 * 【Vue機能 / Sec3 / @p3】watch の deep オプション
 * 【なぜ deep が要るのか】form はオブジェクト。既定では
 *   「form 自体が別のオブジェクトに差し替わったか」しか見ない。
 *   中のプロパティ（title や ingredients[0].name）の変化も拾うには
 *   deep: true が要る。
 * 【落とし穴】deep は中身を全部たどるので、大きなオブジェクトでは重い。
 *   必要な場所だけ watch(() => form.title, ...) と絞るほうが速い。
 */
watch(
  form,
  () => {
    emit('dirty-change', JSON.stringify(form) !== snapshot)
  },
  { deep: true },
)

// 親が別のレシピを渡してきたら、フォームを作り直す
watch(
  () => props.recipe,
  (next) => {
    Object.assign(form, structuredClone(next))
    snapshot = JSON.stringify(next)
    emit('dirty-change', false)
  },
)

const canSubmit = computed(() => form.title.trim().length > 0 && !props.saving)

const categoryItems = computed(() =>
  props.categories.map((category) => ({ title: category.name, value: category.id })),
)

const difficultyItems = [
  { label: '★（やさしい）', value: 1 },
  { label: '★★（ふつう）', value: 2 },
  { label: '★★★（むずかしい）', value: 3 },
]

function handleSubmit() {
  if (!canSubmit.value) return

  snapshot = JSON.stringify(form)
  emit('dirty-change', false)
  emit('submit', structuredClone(form))
}
</script>

<template>
  <!--
    【Vue機能 / Sec3 / @p1】イベント修飾子 .prevent
    submit の既定動作（ページ遷移）を止める。
    JS 側で event.preventDefault() を書かずに済む。
  -->
  <v-form @submit.prevent="handleSubmit">
    <v-card variant="outlined" class="pa-4">
      <!--
        【Vue機能 / Sec10 / @p3】修飾子 .trim
        前後の空白を落としてから代入する。
      -->
      <v-text-field v-model.trim="form.title" label="レシピ名" autofocus required />

      <v-row dense>
        <v-col cols="12" sm="4">
          <v-select v-model="form.categoryId" :items="categoryItems" label="カテゴリ" />
        </v-col>

        <v-col cols="6" sm="4">
          <!--
            【Vue機能 / Sec10 / @p3】修飾子 .number
            type="number" の値は文字列。.number が数値に変換する。
            【なぜ重要か】人数は分量の換算に使う。文字列のままだと
            「"4" / "2"」のような計算になり、意図しない結果になる。
          -->
          <v-text-field
            v-model.number="form.servings"
            label="何人前"
            type="number"
            min="1"
            max="20"
          />
        </v-col>

        <v-col cols="6" sm="4">
          <v-text-field
            v-model.number="form.cookingMinutes"
            label="調理時間（分）"
            type="number"
            min="1"
            max="600"
          />
        </v-col>
      </v-row>

      <!--
        v-radio-group の v-model は「選ばれた選択肢の :value」を受け取る。
        チェックボックスと違い、集まり全体で1つの値になる。
      -->
      <v-radio-group v-model.number="form.difficulty" label="難易度" inline density="compact">
        <v-radio
          v-for="item in difficultyItems"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </v-radio-group>

      <!--
        【Vue機能 / Sec10 / @p3】修飾子 .lazy
        既定の v-model は input イベント（1文字ごと）で同期する。
        .lazy は change イベント（フォーカスが外れたとき）に変わる。
        【なぜ長文で使うのか】1文字ごとに再描画や監視が走るのを避けられる。
        【実験】.lazy を外して、上の「未保存の変更があります」が
          どのタイミングで出るか比べてみる。
      -->
      <v-textarea
        v-model.lazy="form.description"
        label="説明"
        placeholder="どんな料理か一言で"
        rows="3"
      />

      <v-divider class="my-4" />

      <!-- 配列に対する v-model。中身は IngredientEditor の defineModel -->
      <IngredientEditor v-model="form.ingredients" />

      <v-card-actions class="px-0 pt-4">
        <v-btn type="submit" color="primary" :disabled="!canSubmit" :loading="saving">
          {{ submitLabel }}
        </v-btn>
        <v-btn variant="text" :disabled="saving" @click="emit('cancel')">キャンセル</v-btn>
      </v-card-actions>
    </v-card>
  </v-form>
</template>
