<script setup>
/**
 * ============================================================
 *  MenuCalendarView.vue  /  @phase 6
 * ------------------------------------------------------------
 *  月単位のカレンダーで献立を見る。日付を押すと編集ダイアログが開く。
 *
 *  【このファイルで学ぶこと】
 *    Sec9  : v-calendar の #day スロット（子から渡される日付情報を受け取る）
 *    Sec3  : ストアの computed（日付 → 献立の辞書）を画面から引く
 *    Sec4  : v-for / v-if による条件表示
 *
 *  【v-calendar を選んだ理由と、確認したこと】
 *    Vuetify 4 の安定版に含まれており、月グリッド（VCalendarWeekly）が
 *    #day スロットを持つことを事前に確認した。
 *    スロットが渡す date は "2026-08-18" 形式の文字列で、
 *    このアプリの dateKey とそのまま一致する（utils/date.js 参照）。
 *
 *  【もし自作するなら】
 *    utils/date.js の buildCalendarDays() が、その月の日付配列を
 *    7の倍数で返すように書いてある。v-row / v-col に流し込めば
 *    同じものが作れる。今は使っていないが、
 *    「computed で日付配列を組む」という発想を残すために置いてある。
 * ============================================================
 */
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'

import MenuDayDialog from '@/components/menu/MenuDayDialog.vue'
import { MEAL_SLOTS, useMenuStore } from '@/stores/menu'
import { useRecipeStore } from '@/stores/recipes'
import { addMonths, formatMonth, startOfMonth, todayKey } from '@/utils/date'

const recipeStore = useRecipeStore()
const menuStore = useMenuStore()

// 分割代入するとリアクティビティが失われるので storeToRefs を使う（@p4）
const { isLoading: isMenuLoading, error: menuError } = storeToRefs(menuStore)
const { error: recipeError } = storeToRefs(recipeStore)

/**
 * 今見ている月。v-calendar には Date を渡す。
 * 【なぜ月初に揃えるのか】「8月31日を見ている状態で翌月へ」を素直に
 *   date.setMonth(+1) でやると 9月31日＝10月1日になる。
 *   常に月初を持てば、この桁あふれが起きない（utils/date.js の解説参照）。
 */
const focusDate = ref(startOfMonth(new Date()))

const monthLabel = computed(() => formatMonth(focusDate.value))
const today = todayKey()

// 日付をクリックしたときに開くダイアログ
const selectedDateKey = ref('')
const isDayDialogOpen = ref(false)

const errorMessage = computed(() => menuError.value ?? recipeError.value)

onMounted(() => {
  // 献立の表示にはレシピ情報も要るので、両方揃える。
  // 互いに独立した通信なので並列で投げる。
  Promise.all([recipeStore.ensureLoaded(), menuStore.ensureLoaded()]).catch(() => {
    // エラーはストアに入っているので、ここでは何もしない。
    // catch を書かないと未処理の Promise 拒否として警告が出る。
  })
})

function goToMonth(diff) {
  focusDate.value = addMonths(focusDate.value, diff)
}

function goToday() {
  focusDate.value = startOfMonth(new Date())
}

function openDay(dateKey) {
  selectedDateKey.value = dateKey
  isDayDialogOpen.value = true
}

/** その日に登録されている献立（枠 → 献立 の辞書） */
function mealsOf(dateKey) {
  return menuStore.entriesOf(dateKey)
}

function hasAnyMeal(dateKey) {
  return Object.keys(mealsOf(dateKey)).length > 0
}
</script>

<template>
  <div class="d-flex flex-column ga-4">
    <header class="d-flex flex-wrap align-center ga-3">
      <h1 class="text-h4">献立カレンダー</h1>
      <v-spacer />

      <v-btn variant="text" size="small" @click="goToday">今月</v-btn>
      <v-btn icon="mdi-chevron-left" variant="text" aria-label="前の月" @click="goToMonth(-1)" />
      <span class="text-h6" style="min-width: 7rem; text-align: center">{{ monthLabel }}</span>
      <v-btn icon="mdi-chevron-right" variant="text" aria-label="次の月" @click="goToMonth(1)" />
    </header>

    <v-alert v-if="errorMessage" type="error" variant="tonal" title="読み込みに失敗しました">
      <p class="mb-3">{{ errorMessage }}</p>
      <v-btn color="error" size="small" @click="menuStore.fetchAll()">再読み込み</v-btn>
    </v-alert>

    <div v-else-if="isMenuLoading && menuStore.entries.length === 0" class="text-center pa-12">
      <v-progress-circular indeterminate color="primary" />
      <p class="text-body-2 text-medium-emphasis mt-3 mb-0">読み込んでいます…</p>
    </div>

    <template v-else>
      <p class="text-body-2 text-medium-emphasis mb-0">
        日付を押すと、その日の朝・昼・夕を設定できます。
      </p>

      <v-sheet border rounded class="calendar-wrap">
        <!--
          【@p6】v-calendar の #day スロット
          月グリッドの各セルの中身を、自分で描ける。
          スロットは date（"2026-08-18" 形式）や outside（当月外か）、
          present（今日か）などを渡してくれる。
        -->
        <v-calendar v-model="focusDate" type="month" :weekdays="[0, 1, 2, 3, 4, 5, 6]">
          <template #day="{ date, outside }">
            <!--
              セル全体を押せるようにする。
              【なぜ button 要素にするのか】div に @click を付けると
              キーボードで操作できない。button ならタブ移動もできる。
            -->
            <button
              type="button"
              class="day-cell"
              :class="{ 'day-cell--outside': outside, 'day-cell--today': date === today }"
              :aria-label="`${date} の献立を編集`"
              @click="openDay(date)"
            >
              <!-- その日の献立を、朝・昼・夕の順に並べる -->
              <span v-if="hasAnyMeal(date)" class="day-cell__meals">
                <template v-for="slot in MEAL_SLOTS" :key="slot.value">
                  <span v-if="mealsOf(date)[slot.value]" class="day-cell__meal">
                    <span class="day-cell__meal-label">{{ slot.label }}</span>
                    <span class="day-cell__meal-title">
                      {{ mealsOf(date)[slot.value].recipe.title }}
                    </span>
                  </span>
                </template>
              </span>

              <!-- 何も登録されていない日は、押せることだけ控えめに示す -->
              <span v-else class="day-cell__empty">＋</span>
            </button>
          </template>
        </v-calendar>
      </v-sheet>
    </template>

    <MenuDayDialog v-model="isDayDialogOpen" :date-key="selectedDateKey" />
  </div>
</template>

<style scoped>
/**
 * 【@p6】v-calendar のセル高さを揃える
 *   既定だと中身の量でセルの高さがばらつき、月ごとに印象が変わる。
 *   :deep() を使うのは、この指定を当てたい要素が
 *   v-calendar の**内側**にあり、scoped CSS では届かないため。
 */
.calendar-wrap :deep(.v-calendar-weekly__day) {
  min-height: 6.5rem;
}

.day-cell {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.15rem;
  width: 100%;
  height: 100%;
  min-height: 4.5rem;
  padding: 0.2rem 0.3rem;
  border: 0;
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: 4px;
}

.day-cell:hover {
  background: rgba(128, 128, 128, 0.1);
}

.day-cell:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: -2px;
}

/* 当月以外の日は控えめにする */
.day-cell--outside {
  opacity: 0.4;
}

.day-cell--today {
  background: rgba(var(--v-theme-primary), 0.08);
}

.day-cell__meals {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.day-cell__meal {
  display: flex;
  align-items: baseline;
  gap: 0.25rem;
  font-size: 0.68rem;
  line-height: 1.3;
}

.day-cell__meal-label {
  flex: none;
  padding: 0 0.2rem;
  border-radius: 2px;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
}

/* 長いレシピ名は1行に収めて省略する */
.day-cell__meal-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day-cell__empty {
  font-size: 0.9rem;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.day-cell:hover .day-cell__empty,
.day-cell:focus-visible .day-cell__empty {
  opacity: 0.5;
}

@media (prefers-reduced-motion: reduce) {
  .day-cell__empty {
    transition: none;
  }
}
</style>
