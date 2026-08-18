<script setup>
/**
 * ============================================================
 *  RecipeCard.vue  /  @phase 4.5（Vuetify 全面採用）
 * ------------------------------------------------------------
 *  レシピ1件をカードで表示する。
 *
 *  【このファイルで学ぶこと】
 *    Sec6 : props のバリデーション（type / required / validator）
 *    Sec6 : defineEmits によるカスタムイベント
 *    Sec3 : イベント修飾子 .stop
 *    Sec4 : v-if、ネストした v-for、<template v-for>
 *
 *  【Phase 4.5 で何が変わったか】
 *    自作の BaseCard / BaseBadge を経由せず、v-card / v-chip を直接使う。
 *    props と emit の設計は**まったく変わっていない**。
 *    「見た目をどう作るか」と「データをどう受け渡すか」は別の問題で、
 *    UI ライブラリを変えても後者は影響を受けない、という実例になっている。
 *
 *  【責務の境界】← コンポーネント分割の肝（Phase 2 から不変）
 *    ・データを取りに行かない（親から props で受け取るだけ）
 *    ・お気に入りの状態を自分では持たない。押されたことを emit するだけ
 *    → 「表示に徹するコンポーネント」。状態を持たないので、
 *       どこに置いても同じように動き、テストは props を渡すだけで済む。
 * ============================================================
 */
import BaseDifficultyMeter from '@/components/base/BaseDifficultyMeter.vue'
import { formatMinutes } from '@/utils/format'

// 【Vue機能 / Sec6 / @p2】props — 親から子への一方通行のデータ
// 【なぜ「一方通行」なのか】子が親のデータを勝手に書き換えられると、
//   値がどこで変わったのか追えなくなる。変更は必ず親に依頼する（emit）。
// 【落とし穴】props.recipe.title = '...' と書くと**動いてしまう**。
//   オブジェクトの中身までは Vue が止めてくれないため。
//   動くからこそ危ない。（props 自体の再代入は警告が出る）
defineProps({
  recipe: {
    type: Object,
    required: true,
    // 必要なキーが揃っているかだけ確認する簡易チェック
    validator: (value) => 'id' in value && 'title' in value,
  },
  categoryName: {
    type: String,
    default: '',
  },
  favorite: {
    type: Boolean,
    default: false,
  },
})

// 【Vue機能 / Sec6 / @p2】defineEmits — 子から親へイベントを投げる
// 【なぜイベント名をケバブケースにするのか】
//   HTML の属性は大文字小文字を区別しないため、テンプレート上では
//   @toggle-favorite のように書くのが確実。
// 【比較】配列構文でも書けるが、オブジェクト構文にすると引数の検証関数を
//   書けて、「何を渡すイベントなのか」が宣言として残る。
// 【なぜ RouterLink を中に置かないのか】そうするとこのカードが
//   ルーターに依存し、一覧以外の場所で使い回しにくくなる。
const emit = defineEmits({
  'toggle-favorite': (id) => typeof id === 'string',
  open: (id) => typeof id === 'string',
})
</script>

<template>
  <!--
    【@p4.5】v-card を直接使う
    hover で影が付き、@click があると自動でリンク風の見た目になる。
    height="100%" はグリッドの中で高さを揃えるため。
  -->
  <v-card
    variant="outlined"
    hover
    height="100%"
    class="d-flex flex-column"
    :class="{ 'recipe-card--favorite': favorite }"
    @click="emit('open', recipe.id)"
  >
    <v-card-item>
      <template #title>
        <span class="text-body-1 font-weight-medium">{{ recipe.title }}</span>
      </template>

      <!--
        【Vue機能 / Sec3 / @p2】イベント修飾子 .stop
        カード全体にも @click が付いているので、これが無いと
        ★を押した瞬間に詳細画面へ飛んでしまう。
        .stop はイベントの伝播（バブリング）を止める。
        【実験】.stop を消すと、★を押すたびに詳細へ遷移するのが分かる。
      -->
      <template #append>
        <v-btn
          :icon="favorite ? 'mdi-star' : 'mdi-star-outline'"
          :color="favorite ? 'amber-darken-2' : undefined"
          variant="text"
          density="comfortable"
          :aria-label="favorite ? 'お気に入りから外す' : 'お気に入りに追加'"
          @click.stop="emit('toggle-favorite', recipe.id)"
        />
      </template>
    </v-card-item>

    <v-card-text class="d-flex flex-column ga-2 pt-0">
      <div class="d-flex flex-wrap align-center ga-2">
        <!-- v-chip は自作の BaseBadge を置き換えたもの -->
        <v-chip size="x-small" variant="tonal" color="primary">{{ categoryName }}</v-chip>
        <span class="text-caption">{{ formatMinutes(recipe.cookingMinutes) }}</span>
        <span class="text-caption">{{ recipe.servings }}人前</span>
      </div>

      <!-- 難易度メーターだけは自作のまま。理由はコンポーネント冒頭に記載 -->
      <BaseDifficultyMeter :level="recipe.difficulty" />

      <p v-if="recipe.description" class="text-body-2 mb-0">{{ recipe.description }}</p>

      <div v-if="recipe.tags.length > 0" class="d-flex flex-wrap ga-1">
        <!-- ネストした v-for（親がレシピを回した中で、さらにタグを回す） -->
        <v-chip v-for="tag in recipe.tags" :key="tag" size="x-small" variant="outlined">
          {{ tag }}
        </v-chip>
      </div>

      <p v-if="recipe.ingredients.length > 0" class="text-caption text-medium-emphasis mb-0">
        材料 {{ recipe.ingredients.length }} 品目 ——
        <!--
          【Vue機能 / Sec4 / @p2】<template v-for>
          <span> などの余計な要素を1つも増やさずに繰り返したいときに使う。
          :key は <template> 自身に付けるのが Vue 3 のルール。
          【なぜ区切りを「前」に置くのか】各要素の後ろに「、」を出すと
          最後にも余ってしまう。先頭以外の前に置けば末尾が汚れない。
        -->
        <template
          v-for="(ingredient, index) in recipe.ingredients.slice(0, 3)"
          :key="ingredient.id"
        >
          <template v-if="index > 0">、</template>{{ ingredient.name }}
        </template>
        <template v-if="recipe.ingredients.length > 3">ほか</template>
      </p>
    </v-card-text>
  </v-card>
</template>

<style scoped>
/**
 * 【@p4.5】Vuetify を使っても scoped CSS が不要になるわけではない
 *   お気に入りの左枠線のような「このアプリ固有の表現」は
 *   ユーティリティクラスでは表せない。こういう微調整は
 *   scoped CSS で書くのが素直。
 */
.recipe-card--favorite {
  border-left: 3px solid rgb(var(--v-theme-primary));
}
</style>
