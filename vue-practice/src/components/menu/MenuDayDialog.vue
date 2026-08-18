<script setup>
/**
 * ============================================================
 *  MenuDayDialog.vue  /  @phase 6
 * ------------------------------------------------------------
 *  1日ぶんの献立（朝・昼・夕）を設定・変更・取り消しする。
 *
 *  【このファイルで学ぶこと】
 *    Sec12 : <TransitionGroup> — 複数要素の出入りと並び替え
 *    Sec9  : 動的コンポーネントの代わりに v-if で表示を切り替える
 *    Sec10 : v-model で開閉を受け取る（defineModel）
 *
 *  【1枠1レシピ】
 *    朝・昼・夕それぞれに入るレシピは1つ。既に入っている枠を
 *    もう一度設定すると差し替えになる（ストア側で PUT を選ぶ）。
 * ============================================================
 */
import { computed, ref, watch } from 'vue'

import MenuRecipePicker from '@/components/menu/MenuRecipePicker.vue'
import { MEAL_SLOTS, useMenuStore } from '@/stores/menu'
import { formatAmount, formatMinutes } from '@/utils/format'
import { formatDateKey } from '@/utils/date'
import { scaleAmount } from '@/utils/scale'

const isOpen = defineModel({ type: Boolean, default: false })

const props = defineProps({
  dateKey: { type: String, default: '' },
})

const menuStore = useMenuStore()

// どの枠にレシピを選んでいる最中か（null なら選択画面を出していない）
const pickingMeal = ref(null)

const isSaving = ref(false)
const saveError = ref('')

// 枠ごとの人数。既存の献立があればその値、無ければレシピの既定値を使う
const servingsDraft = ref({})

const meals = computed(() => menuStore.entriesOf(props.dateKey))

const title = computed(() => (props.dateKey ? formatDateKey(props.dateKey) : ''))

// 開くたびに一時的な状態を初期化する
watch(isOpen, (open) => {
  if (!open) return

  pickingMeal.value = null
  saveError.value = ''
  servingsDraft.value = {}
})

/** その枠の人数（下書きがあればそれ、無ければ登録値） */
function servingsOf(mealValue) {
  const entry = meals.value[mealValue]
  return servingsDraft.value[mealValue] ?? entry?.servings ?? entry?.recipe?.servings ?? 2
}

/**
 * 【Vue機能 / Sec3 / @p6】人数に合わせた材料（詳細画面と同じ考え方）
 *   元の分量は変えず、表示のたびに導出する。
 */
function scaledIngredients(mealValue) {
  const entry = meals.value[mealValue]
  if (!entry) return []

  return entry.recipe.ingredients.map((ingredient) => ({
    ...ingredient,
    amount: scaleAmount(ingredient.amount, entry.recipe.servings, servingsOf(mealValue)),
  }))
}

async function handleSelect(recipeId) {
  const meal = pickingMeal.value
  if (!meal) return

  isSaving.value = true
  saveError.value = ''

  try {
    await menuStore.setEntry({
      dateKey: props.dateKey,
      meal,
      recipeId,
      servings: servingsOf(meal),
    })
    pickingMeal.value = null
  } catch (e) {
    saveError.value = e.message
  } finally {
    isSaving.value = false
  }
}

async function handleRemove(mealValue) {
  const entry = meals.value[mealValue]
  if (!entry) return

  isSaving.value = true
  saveError.value = ''

  try {
    await menuStore.removeEntry(entry.id)
  } catch (e) {
    saveError.value = e.message
  } finally {
    isSaving.value = false
  }
}

/** 人数を変えたら、その場でサーバーにも反映する */
async function handleServingsChange(mealValue, value) {
  const entry = meals.value[mealValue]
  servingsDraft.value[mealValue] = value

  if (!entry || !Number.isFinite(value) || value < 1) return

  isSaving.value = true
  saveError.value = ''

  try {
    await menuStore.setEntry({
      dateKey: props.dateKey,
      meal: mealValue,
      recipeId: entry.recipeId,
      servings: value,
    })
  } catch (e) {
    saveError.value = e.message
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <v-dialog v-model="isOpen" max-width="42rem" scrollable>
    <v-card>
      <v-card-title class="d-flex align-center ga-3">
        <span>{{ title }}</span>
        <v-chip v-if="isSaving" size="small" variant="tonal">保存中…</v-chip>
        <v-spacer />
        <v-btn
          icon="mdi-close"
          variant="text"
          density="comfortable"
          aria-label="閉じる"
          @click="isOpen = false"
        />
      </v-card-title>

      <v-divider />

      <v-card-text>
        <v-alert v-if="saveError" type="error" variant="tonal" density="compact" class="mb-4">
          {{ saveError }}
        </v-alert>

        <!--
          【Vue機能 / Sec12 / @p6】<TransitionGroup>
          <Transition> は1要素、<TransitionGroup> は**複数要素**の
          出入りと**並び替え**を扱う。
          【なぜ tag が要るのか】TransitionGroup 自体は DOM を作らない。
            tag="div" と書くと、その要素で包んでくれる。
          【落とし穴】中の要素には必ず :key が要る。
            key が無い、または index を key にすると、
            Vue がどれがどれか判断できず、アニメーションが破綻する。
        -->
        <TransitionGroup name="meal" tag="div" class="d-flex flex-column ga-3">
          <v-card v-for="slot in MEAL_SLOTS" :key="slot.value" variant="outlined">
            <v-card-item>
              <template #title>
                <div class="d-flex align-center ga-2">
                  <v-icon :icon="slot.icon" size="small" />
                  <span class="text-subtitle-1">{{ slot.label }}</span>
                </div>
              </template>
            </v-card-item>

            <v-card-text class="pt-0">
              <!-- レシピ選択中はこの枠だけ選択画面に差し替える -->
              <MenuRecipePicker
                v-if="pickingMeal === slot.value"
                @select="handleSelect"
                @cancel="pickingMeal = null"
              />

              <!-- 登録済み -->
              <div v-else-if="meals[slot.value]" class="d-flex flex-column ga-2">
                <div class="d-flex flex-wrap align-center ga-2">
                  <RouterLink
                    :to="{ name: 'recipe-detail', params: { id: meals[slot.value].recipe.id } }"
                    class="meal-link text-body-1 font-weight-medium"
                  >
                    {{ meals[slot.value].recipe.title }}
                  </RouterLink>
                  <span class="text-caption text-medium-emphasis">
                    {{ formatMinutes(meals[slot.value].recipe.cookingMinutes) }}
                  </span>
                </div>

                <div class="d-flex flex-wrap align-center ga-2">
                  <span class="text-body-2">作る人数</span>
                  <!-- .number を付けないと文字列になり、分量の割り算が壊れる -->
                  <v-text-field
                    :model-value="servingsOf(slot.value)"
                    type="number"
                    min="1"
                    max="20"
                    density="compact"
                    hide-details
                    style="width: 6rem"
                    @update:model-value="handleServingsChange(slot.value, Number($event))"
                  />
                  <span class="text-body-2">人前</span>
                </div>

                <details class="meal-ingredients">
                  <summary class="text-caption text-medium-emphasis">
                    材料 {{ scaledIngredients(slot.value).length }} 品目を見る
                  </summary>
                  <ul class="meal-ingredients__list">
                    <li v-for="ingredient in scaledIngredients(slot.value)" :key="ingredient.id">
                      {{ ingredient.name }}
                      <span class="text-medium-emphasis">
                        {{ formatAmount(ingredient.amount) }}{{ ingredient.unit }}
                      </span>
                    </li>
                  </ul>
                </details>

                <div class="d-flex ga-2">
                  <v-btn size="small" variant="tonal" @click="pickingMeal = slot.value">
                    差し替える
                  </v-btn>
                  <v-btn
                    size="small"
                    variant="text"
                    color="error"
                    @click="handleRemove(slot.value)"
                  >
                    取り消す
                  </v-btn>
                </div>
              </div>

              <!-- 未登録 -->
              <v-btn
                v-else
                variant="tonal"
                size="small"
                prepend-icon="mdi-plus"
                @click="pickingMeal = slot.value"
              >
                レシピを選ぶ
              </v-btn>
            </v-card-text>
          </v-card>
        </TransitionGroup>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<style scoped>
/**
 * 【Vue機能 / Sec12 / @p6】TransitionGroup が当てるクラス
 *   -enter-from / -enter-active / -leave-to は <Transition> と同じ。
 *   TransitionGroup にはこれに加えて **-move** がある。
 *   要素が消えて他がずれるとき、その移動にアニメーションが付く。
 */
.meal-enter-active,
.meal-leave-active,
.meal-move {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}

.meal-enter-from,
.meal-leave-to {
  opacity: 0;
  transform: translateY(-0.5rem);
}

/* 【なぜ必要か】消える要素を通常の配置から外さないと、
   残りの要素の -move が始まる前に一瞬詰まって見える。 */
.meal-leave-active {
  position: absolute;
  width: 100%;
}

.meal-link {
  color: rgb(var(--v-theme-primary));
  text-decoration: none;
}

.meal-link:hover {
  text-decoration: underline;
}

.meal-ingredients__list {
  margin: 0.4rem 0 0;
  padding-left: 1.15rem;
  font-size: 0.82rem;
  line-height: 1.8;
}

@media (prefers-reduced-motion: reduce) {
  .meal-enter-active,
  .meal-leave-active,
  .meal-move {
    transition: none;
  }
}
</style>
