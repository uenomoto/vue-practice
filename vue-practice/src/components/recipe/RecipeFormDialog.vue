<script setup>
/**
 * ============================================================
 *  RecipeFormDialog.vue  /  @phase 5
 * ------------------------------------------------------------
 *  レシピの追加・編集をモーダルで行う。
 *
 *  【このファイルで学ぶこと】
 *    Sec10 : v-model を「:model-value + @update:model-value」に分解して横取りする
 *    Sec9  : defineAsyncComponent（中身の遅延読み込み）
 *    Sec9  : Teleport の**観察**（v-dialog が内部で何をしているか）
 *    Sec12 : <Transition> による出入りのアニメーション
 *
 *  【Phase 3〜4 の編集ページから何が変わったか】
 *    ページ（/recipes/new, /recipes/:id/edit）を廃止してモーダルにした。
 *    一覧を見ながら追加でき、「追加のためだけに画面が切り替わる」
 *    不自然さがなくなる。
 *
 *  【失ったものと、その埋め合わせ】
 *    ルートが無くなったので onBeforeRouteLeave（未保存離脱ガード）は使えない。
 *    代わりに「閉じる操作を横取りして確認する」形で同じ目的を果たす。
 *    ・ルーターのガード     … 画面から画面への移動を見張る
 *    ・ここでやっていること … コンポーネントの表示・非表示を見張る
 *    仕組みは別物だが、守りたいこと（入力を失わせない）は同じ。
 * ============================================================
 */
import { computed, defineAsyncComponent, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'

import { useRecipeStore } from '@/stores/recipes'

/**
 * 【Vue機能 / Sec9 / @p5】defineAsyncComponent
 *   フォーム本体は「モーダルを開くまで要らない」コード。
 *   () => import(...) で包むと別ファイルに切り出され、
 *   実際に開いたときに初めて読み込まれる。
 *
 * 【なぜここで使うのか】Phase 3〜4 では /recipes/new をルート単位で
 *   遅延読み込みしていた。そのルートを消したので、同じ効果を
 *   コンポーネント単位で確保し直している。
 * 【実験】DevTools の Network を開いたまま「レシピを追加」を押すと、
 *   その瞬間に新しい .js が読み込まれるのが見える。
 */
const RecipeForm = defineAsyncComponent(() => import('@/components/recipe/RecipeForm.vue'))

/**
 * 【Vue機能 / Sec10 / @p5】開閉状態を defineModel で受け取る
 *   親は <RecipeFormDialog v-model="isOpen" /> と書ける。
 */
const isOpen = defineModel({ type: Boolean, default: false })

const props = defineProps({
  // null なら新規作成、オブジェクトなら編集
  recipe: { type: Object, default: null },
})

const emit = defineEmits({
  saved: (recipe) => typeof recipe?.id === 'string',
})

const recipeStore = useRecipeStore()
const { categories } = storeToRefs(recipeStore)

const isEdit = computed(() => Boolean(props.recipe?.id))

const isDirty = ref(false)
const isSaving = ref(false)
const saveError = ref('')

/**
 * 【なぜ key を付け替えるのか / @p5】
 *   v-dialog は一度開くと中身をマウントしたままにする。
 *   そのため2回目に開いたとき、前回の入力が残ってしまう。
 *   開くたびに key を変えると Vue は「別のコンポーネント」と判断し、
 *   作り直してくれる。
 * 【落とし穴】key を付けないと「新規作成を開く → 閉じる → もう一度開く」で
 *   前回書いた内容が残る。地味だが確実に踏むバグ。
 */
const formKey = ref(0)

watch(isOpen, (open) => {
  if (!open) return

  formKey.value += 1
  isDirty.value = false
  isSaving.value = false
  saveError.value = ''
})

/** 新規作成のときの初期値。フォームが期待する形を全部埋めておく */
function emptyRecipe() {
  return {
    id: '',
    title: '',
    categoryId: categories.value[0]?.id ?? 'washoku',
    description: '',
    imageUrl: '',
    servings: 2,
    cookingMinutes: 30,
    difficulty: 1,
    tags: [],
    ingredients: [],
    steps: [],
    note: '',
  }
}

const formRecipe = computed(() => props.recipe ?? emptyRecipe())

/**
 * 【Vue機能 / Sec10 / 最重要 / @p5】v-model を分解して横取りする
 *
 *   v-model="isOpen" と書くと、Vuetify が閉じようとした瞬間に
 *   問答無用で閉じてしまう。未保存の確認を挟む余地がない。
 *
 *   そこで v-model を展開した形
 *     :model-value="isOpen"        （値を渡す = 一方通行）
 *     @update:model-value="..."    （変更の要求を受け取る）
 *   に分け、「閉じてよいか」を自分で判断してから isOpen を書き換える。
 *
 * 【なぜ persistent を使わないのか】
 *   persistent を付けると背景クリックと Esc が**何も起こさなくなる**。
 *   閉じようとしたことすら検知できないので、確認を出せない。
 *   ここでは「閉じようとした」を受け取りたいので付けない。
 */
function handleOpenChange(value) {
  if (value) {
    isOpen.value = true
    return
  }

  if (isDirty.value && !window.confirm('未保存の変更があります。破棄して閉じますか？')) {
    // 閉じさせない。isOpen は true のままなので、モーダルは開いたまま残る
    return
  }

  isOpen.value = false
}

/**
 * 【@p4 から継続】保存は失敗しうる、という前提で書く
 * 【なぜ失敗しても閉じないのか】入力内容を失わせないため。
 *   ここで閉じると、書いた内容が消えてやり直しになる。
 */
async function handleSubmit(payload) {
  isSaving.value = true
  saveError.value = ''

  try {
    const saved = isEdit.value
      ? await recipeStore.update(props.recipe.id, payload)
      : await recipeStore.create(payload)

    isDirty.value = false
    isOpen.value = false
    emit('saved', saved)
  } catch (e) {
    saveError.value = e.message
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <!--
    【Vue機能 / Sec9 / @p5】Teleport を「観察する」
      v-dialog は内部で Vue の <Teleport> を使い、この DOM を
      #app の**外**（body 直下）へ飛ばしている。
    【なぜそんなことをするのか】
      モーダルは画面全体に重なるもの。もし #app の中に置いたままだと、
      親要素の overflow: hidden や transform に閉じ込められて、
      端が切れたり中央に出なかったりする。
      親の CSS の影響から逃がすために、DOM の位置ごと外へ出している。
    【実験】このモーダルを開いた状態で DevTools の Elements を見ると、
      <div id="app"> の**外側**にダイアログの DOM があるのが分かる。
      これが Teleport の効果。自分で書くなら <Teleport to="body"> になる。
  -->
  <v-dialog
    :model-value="isOpen"
    max-width="46rem"
    scrollable
    @update:model-value="handleOpenChange"
  >
    <v-card>
      <v-card-title class="d-flex align-center ga-3">
        <span>{{ isEdit ? 'レシピを編集' : 'レシピを追加' }}</span>

        <v-chip v-if="isSaving" size="small" variant="tonal">保存中…</v-chip>
        <v-chip v-else-if="isDirty" size="small" variant="tonal" color="warning">
          未保存の変更
        </v-chip>

        <v-spacer />

        <v-btn
          icon="mdi-close"
          variant="text"
          density="comfortable"
          aria-label="閉じる"
          @click="handleOpenChange(false)"
        />
      </v-card-title>

      <v-divider />

      <v-card-text>
        <!--
          【Vue機能 / Sec12 / @p5】<Transition>
          1つの要素の出入りにアニメーションを付ける。
          【なぜエラー表示に使うのか】いきなり現れると見落としやすい。
            動きがあると「今なにか起きた」と気づける。
          name="fade-slide" を付けると、下の scoped CSS の
          .fade-slide-enter-from などのクラスが順に当てられる。
        -->
        <Transition name="fade-slide">
          <v-alert
            v-if="saveError"
            type="error"
            variant="tonal"
            density="compact"
            class="mb-4"
            title="保存できませんでした"
          >
            {{ saveError }}<br />
            入力内容はそのまま残っています。もう一度お試しください。
          </v-alert>
        </Transition>

        <!--
          key を開くたびに変えて、フォームを作り直させる（上のコメント参照）。
          v-if で「開いているときだけ」マウントするのと組み合わせている。
        -->
        <RecipeForm
          v-if="isOpen"
          :key="formKey"
          :recipe="formRecipe"
          :categories="categories"
          :saving="isSaving"
          :submit-label="isEdit ? '変更を保存' : '追加する'"
          @submit="handleSubmit"
          @cancel="handleOpenChange(false)"
          @dirty-change="isDirty = $event"
        />
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<style scoped>
/**
 * 【Vue機能 / Sec12 / @p5】Transition が当てるクラス
 *   name="fade-slide" のとき、Vue はこの6つを順に付け外しする:
 *     入るとき : -enter-from → -enter-active → -enter-to
 *     出るとき : -leave-from → -leave-active → -leave-to
 *   -from が「開始状態」、-to が「終了状態」、-active が「その間の指定」。
 *   ここでは -enter-to と -leave-from が既定値のままなので省略している。
 */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-0.5rem);
}

/* 【なぜ必要か】動きが苦手な人の設定を尊重する。OS 側で
   「視差効果を減らす」を有効にしている場合、アニメーションを止める。 */
@media (prefers-reduced-motion: reduce) {
  .fade-slide-enter-active,
  .fade-slide-leave-active {
    transition: none;
  }
}
</style>
