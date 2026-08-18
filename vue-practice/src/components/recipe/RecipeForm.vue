<script setup>
/**
 * ============================================================
 *  RecipeForm.vue  /  @phase 3
 * ------------------------------------------------------------
 *  レシピの新規作成・編集で共通して使うフォーム。
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : v-model 修飾子 .trim / .number / .lazy の使い分け
 *    Sec10 : 自作コンポーネント（BaseTextField）への v-model
 *    Sec6  : props を編集用にコピーしてから使う
 *
 *  【なぜ props を直接編集しないのか】
 *    props は読み取り専用。かつ「保存を押すまで元データを変えない」
 *    のがフォームのあるべき挙動。だから受け取った値をコピーして、
 *    そのコピーを編集する。保存時にまとめて親へ渡す。
 * ============================================================
 */
import { computed, reactive, watch } from 'vue'

import BaseTextField from '@/components/base/BaseTextField.vue'
import IngredientEditor from '@/components/recipe/IngredientEditor.vue'

const props = defineProps({
  recipe: { type: Object, required: true },
  categories: { type: Array, default: () => [] },
  submitLabel: { type: String, default: '保存' },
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

const canSubmit = computed(() => form.title.trim().length > 0)

function handleSubmit() {
  if (!canSubmit.value) return

  snapshot = JSON.stringify(form)
  emit('dirty-change', false)
  emit('submit', structuredClone(form))
}
</script>

<template>
  <form class="recipe-form" @submit.prevent="handleSubmit">
    <!--
      【Vue機能 / Sec10 / @p3】修飾子 .trim
      前後の空白を落としてから代入する。
      BaseTextField は defineModel の set フックで .trim を実装しているので、
      自作コンポーネントでもこの修飾子が効く。
    -->
    <BaseTextField v-model.trim="form.title" label="レシピ名" type="text" required />

    <div class="recipe-form__row">
      <label class="field">
        <span class="field__label">カテゴリ</span>
        <select v-model="form.categoryId">
          <option v-for="category in categories" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
        </select>
      </label>

      <!--
        【Vue機能 / Sec10 / @p3】修飾子 .number
        <input type="number"> の値は文字列。.number が数値に変換する。
        【なぜ重要か】人数は分量の換算に使う。文字列のままだと
        「"4" / "2"」のような計算になり、意図しない結果になる。
      -->
      <BaseTextField v-model.number="form.servings" label="何人前" type="number" min="1" max="20" />

      <BaseTextField
        v-model.number="form.cookingMinutes"
        label="調理時間"
        hint="（分）"
        type="number"
        min="1"
        max="600"
      />
    </div>

    <fieldset class="recipe-form__difficulty">
      <legend class="field__label">難易度</legend>
      <div class="recipe-form__radios">
        <!--
          ラジオボタンの v-model は「選ばれた選択肢の :value」を受け取る。
          チェックボックスと違い、同じ v-model を共有する集まりが1つの値になる。
        -->
        <label v-for="n in 3" :key="n" class="check">
          <input v-model.number="form.difficulty" type="radio" :value="n" />
          <span>{{ '★'.repeat(n) }}</span>
        </label>
      </div>
    </fieldset>

    <label class="field">
      <span class="field__label">
        説明
        <!--
          【Vue機能 / Sec10 / @p3】修飾子 .lazy
          既定の v-model は input イベント（1文字ごと）で同期する。
          .lazy は change イベント（フォーカスが外れたとき）に変わる。
          【なぜ長文で使うのか】1文字ごとに再描画や監視が走るのを避けられる。
          【実験】.lazy を外して、入力中に「未保存」の表示が
            どのタイミングで出るか比べてみる。
        -->
      </span>
      <textarea v-model.lazy="form.description" rows="3" placeholder="どんな料理か一言で" />
    </label>

    <!-- 配列に対する v-model。中身は IngredientEditor の defineModel -->
    <IngredientEditor v-model="form.ingredients" />

    <div class="recipe-form__actions">
      <button type="submit" class="btn" :disabled="!canSubmit">{{ submitLabel }}</button>
      <button type="button" class="btn btn--ghost" @click="emit('cancel')">キャンセル</button>
    </div>
  </form>
</template>

<style scoped>
.recipe-form {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

.recipe-form__row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
  gap: 1rem;
}

.recipe-form__difficulty {
  border: 0;
  padding: 0;
  margin: 0;
}

.recipe-form__difficulty legend {
  padding: 0;
  margin-bottom: 0.35rem;
}

.recipe-form__radios {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}

.recipe-form select,
.recipe-form textarea {
  padding: 0.45rem 0.6rem;
  border: 1px solid rgba(128, 128, 128, 0.45);
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  width: 100%;
  resize: vertical;
}

.recipe-form__actions {
  display: flex;
  gap: 0.6rem;
}
</style>
