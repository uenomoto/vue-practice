<script setup>
/**
 * ============================================================
 *  RecipeCard.vue  /  @phase 2
 * ------------------------------------------------------------
 *  レシピ1件をカードで表示する。
 *
 *  【このファイルで学ぶこと】
 *    Sec6 : props のバリデーション（type / required / validator）
 *    Sec6 : defineEmits によるカスタムイベント
 *    Sec3 : class バインディング、イベント修飾子 .stop
 *    Sec4 : v-if、ネストした v-for、<template v-for>
 *    Sec5 : scoped CSS
 *
 *  【責務の境界】← ここがコンポーネント分割の肝
 *    ・データを取りに行かない（親から props で受け取るだけ）
 *    ・お気に入りの状態を**自分では持たない**。押されたことを emit するだけ
 *    → 「表示に徹するコンポーネント（presentational component）」。
 *       状態を持たないので、どこに置いても同じように動き、
 *       テストするときも props を渡すだけで済む。
 * ============================================================
 */
import BaseBadge from '@/components/base/BaseBadge.vue'
import BaseCard from '@/components/base/BaseCard.vue'
import BaseDifficultyMeter from '@/components/base/BaseDifficultyMeter.vue'
import { formatMinutes } from '@/utils/format'

// 【Vue機能 / Sec6 / @p2】props — 親から子への一方通行のデータ
// 【なぜ「一方通行」なのか】子が親のデータを勝手に書き換えられると、
//   値がどこで変わったのか追えなくなる。変更は必ず親に依頼する（emit）。
// 【落とし穴】props.recipe.title = '...' と書くと**動いてしまう**。
//   オブジェクトの中身までは Vue が止めてくれないため。
//   動くからこそ危ない。データの流れが壊れるので絶対にやらないこと。
//   （props 自体の再代入 props.recipe = {} は警告が出る）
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
  expanded: {
    type: Boolean,
    default: false,
  },
})

// 【Vue機能 / Sec6 / @p2】defineEmits — 子から親へイベントを投げる
// 【なぜイベント名をケバブケースにするのか】
//   HTML の属性は大文字小文字を区別しないため、テンプレート上では
//   @toggle-favorite のように書くのが確実。
// 【比較】配列構文 ['toggle-favorite'] でも書けるが、オブジェクト構文にすると
//   引数の検証関数を書けて、「何を渡すイベントなのか」が宣言として残る。
const emit = defineEmits({
  'toggle-favorite': (id) => typeof id === 'string',
  'toggle-expand': (id) => typeof id === 'string',
})
</script>

<template>
  <!--
    【Vue機能 / Sec5 / @p2】フォールスルー属性
    ここで付けた class="recipe-card" と @click は BaseCard の props では
    ないので、フォールスルー属性として BaseCard に渡り、
    その中の v-bind="$attrs" 経由で <v-card> の DOM に届く。
    【実験】DevTools の Elements で、v-card の要素に
            class="recipe-card ..." が付いているのを確認する。
  -->
  <BaseCard
    class="recipe-card"
    :class="{ 'recipe-card--favorite': favorite }"
    @click="emit('toggle-expand', recipe.id)"
  >
    <!-- 【Vue機能 / Sec9 / @p2】名前付き slot に差し込む（#header は v-slot:header の略） -->
    <template #header>
      <h2 class="recipe-card__title">{{ recipe.title }}</h2>

      <!--
        【Vue機能 / Sec3 / @p2】イベント修飾子 .stop
        カード全体にも @click が付いているので、これが無いと
        ★を押した瞬間にカードの開閉も同時に起きてしまう。
        .stop はイベントの伝播（バブリング）を止める。
        【実験】.stop を消すと、★を押すたびに手順が開閉するのが分かる。
      -->
      <button
        type="button"
        class="fav"
        :class="{ 'fav--on': favorite }"
        :aria-label="favorite ? 'お気に入りから外す' : 'お気に入りに追加'"
        @click.stop="emit('toggle-favorite', recipe.id)"
      >
        {{ favorite ? '★' : '☆' }}
      </button>
    </template>

    <p class="recipe-card__meta">
      <BaseBadge :label="categoryName" />
      <span>{{ formatMinutes(recipe.cookingMinutes) }}</span>
      <span>{{ recipe.servings }}人前</span>
    </p>

    <BaseDifficultyMeter :level="recipe.difficulty" />

    <p v-if="recipe.description" class="recipe-card__desc">{{ recipe.description }}</p>

    <p v-if="recipe.tags.length > 0" class="tags">
      <!-- ネストした v-for（親がレシピを回した中で、さらにタグを回す） -->
      <span v-for="tag in recipe.tags" :key="tag" class="tag">{{ tag }}</span>
    </p>

    <p v-if="recipe.ingredients.length > 0" class="ingredients">
      材料 {{ recipe.ingredients.length }} 品目 ——
      <!--
        【Vue機能 / Sec4 / @p2】<template v-for>
        <span> などの余計な要素を1つも増やさずに繰り返したいときに使う。
        :key は <template> 自身に付けるのが Vue 3 のルール
        （中の要素に付けるのではない）。
        【なぜ区切りを「前」に置くのか】各要素の後ろに「、」を出すと
        最後にも余ってしまう。先頭以外の前に置けば末尾が汚れない。
      -->
      <template v-for="(ingredient, index) in recipe.ingredients.slice(0, 3)" :key="ingredient.id">
        <template v-if="index > 0">、</template>{{ ingredient.name }}
      </template>
      <template v-if="recipe.ingredients.length > 3">ほか</template>
    </p>

    <!-- 開いている1件だけ DOM を作る（v-show ではなく v-if を選んでいる） -->
    <ol v-if="expanded && recipe.steps.length > 0" class="steps">
      <li v-for="step in recipe.steps" :key="step.id">{{ step.text }}</li>
    </ol>
  </BaseCard>
</template>

<style scoped>
/**
 * 【落とし穴 / Sec5 / @p2】scoped CSS は「子コンポーネントの中」までは届かない
 *   .recipe-card は BaseCard に渡した class なので、BaseCard のルート要素
 *   （= v-card）には届く。ここまでは scoped でも当たる（ルート要素は例外）。
 *   しかし BaseCard の**内側**の .base-card__body などには当たらない。
 *   どうしても当てたいときは :deep(.base-card__body) を使う。
 */
.recipe-card {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 1rem 1.1rem 1.15rem;
  cursor: pointer;
  border-left: 3px solid transparent;
}

/* class バインディングで付け外しされるクラス */
.recipe-card--favorite {
  border-left-color: rgb(var(--v-theme-primary));
}

.recipe-card__title {
  font-size: 1.05rem;
  line-height: 1.45;
  margin: 0;
}

.recipe-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  font-size: 0.82rem;
  opacity: 0.8;
}

.recipe-card__desc {
  margin: 0;
  font-size: 0.85rem;
  opacity: 0.85;
}

.fav {
  border: 0;
  background: none;
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  color: rgba(128, 128, 128, 0.7);
  padding: 0.1rem 0.2rem;
}

.fav--on {
  color: #e0a32e;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
}

.ingredients {
  margin: 0;
  font-size: 0.78rem;
  opacity: 0.75;
}

.steps {
  margin: 0.3rem 0 0;
  padding-left: 1.15rem;
  font-size: 0.82rem;
  line-height: 1.75;
}
</style>
