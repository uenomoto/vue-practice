<script setup>
/**
 * ============================================================
 *  BaseTextField.vue  /  @phase 3
 * ------------------------------------------------------------
 *  ラベル付きの入力欄。
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : defineModel() — v-model 対応コンポーネントの作り方
 *    Sec5  : useAttrs() で属性の行き先を自分で振り分ける
 *
 *  【Phase 2 からの回収】
 *    RecipeFilterBar.vue には、こういう定型文が並んでいた:
 *
 *      const keywordModel = computed({
 *        get: () => props.keyword,
 *        set: (value) => emit('update:keyword', value),
 *      })
 *
 *    defineModel() は、この props + emit + 書き込み可能 computed の
 *    3点セットを **1行** にまとめた糖衣構文。中で起きていることは同じ。
 * ============================================================
 */
import { computed, useAttrs } from 'vue'

/**
 * 【Vue機能 / Sec10 / @p3】defineModel()
 *   これ1行で、次の3つが自動的に用意される:
 *     ・modelValue という prop
 *     ・update:modelValue というイベント
 *     ・その2つを繋ぐ、書き込み可能な ref
 *
 *   返ってきた model は普通の ref のように .value で読み書きできる。
 *   書き込むと裏で emit('update:modelValue', ...) が飛ぶ。
 *
 * 【なぜ親側は v-model と書くだけでよいのか】
 *   <BaseTextField v-model="title" /> は
 *   :modelValue="title" + @update:modelValue="title = $event" の略記。
 *   つまり「v-model で動くコンポーネント」の正体は、
 *   この名前の prop とイベントを持っているだけ。Vuetify の
 *   <v-text-field v-model> が動くのも、まったく同じ理由。
 *
 * 【落とし穴 / 最重要 / @p3】修飾子は自動では効かない
 *   素の <input v-model.trim> は Vue が変換してくれるが、
 *   <BaseTextField v-model.trim> の .trim は **子に丸投げされるだけ**。
 *   子が何もしなければ、修飾子は黙って無視される（エラーも警告も出ない）。
 *   気づきにくいので、修飾子を受け付けるコンポーネントは
 *   下のように自分で実装しておく。
 *
 * 【分割代入の第2要素で修飾子を受け取れる】
 *   set は「値が書き込まれる直前」に呼ばれる変換フック。
 *   ここで modifiers を見て、必要な加工をしてから返す。
 */
const [model, modifiers] = defineModel({
  type: String,
  default: '',
  set(value) {
    return modifiers.trim ? value.trim() : value
  },
})

defineProps({
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
})

/**
 * 【Vue機能 / Sec5 / @p3】inheritAttrs: false + useAttrs()
 * 【なぜ必要か】このコンポーネントのルートは <label>、中身は <input>。
 *   自動継承に任せると、親が付けた type="number" や placeholder が
 *   <label> に付いてしまい、<input> には効かない。
 *   そこで自動継承を切り、行き先を自分で決める。
 * 【振り分けの方針】
 *   class / style は見た目なので **外側の <label>** へ、
 *   それ以外（type, placeholder, min, max, required …）は **<input>** へ。
 */
defineOptions({ inheritAttrs: false })

const attrs = useAttrs()

// class と style だけを取り除いた残りを <input> へ渡す
const inputAttrs = computed(() => {
  const rest = { ...attrs }
  delete rest.class
  delete rest.style
  return rest
})
</script>

<template>
  <label class="field" :class="attrs.class" :style="attrs.style">
    <span v-if="label" class="field__label">
      {{ label }}
      <em v-if="hint" class="field__hint">{{ hint }}</em>
    </span>

    <!--
      v-model="model" と書くだけでよい。
      model への書き込みが、そのまま親への emit になる。
    -->
    <input v-model="model" v-bind="inputAttrs" />
  </label>
</template>
