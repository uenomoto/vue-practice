<script setup>
/**
 * ============================================================
 *  RecipeListView.vue  /  @phase 1
 * ------------------------------------------------------------
 *  レシピの一覧・検索・絞り込み・お気に入りを **1ファイルに全部** 書く。
 *
 *  【このファイルで学ぶこと】
 *    Sec2 : ref / reactive とその使い分け
 *    Sec3 : computed（書き込み可能なものを含む）、watch、watchEffect
 *    Sec3 : v-bind / v-on と修飾子、v-model、class・style バインディング
 *    Sec4 : v-if / v-else-if / v-else、v-show、v-for と :key
 *    Sec5 : scoped CSS
 *
 *  【なぜ分割しないのか】
 *    意図的です。1ファイルが膨らんで読みにくくなる感覚を先に味わうことで、
 *    Phase 2 の「なぜコンポーネントに分けるのか」が理屈でなく体感で分かる。
 *    Phase 2 で必ず分割するので、この状態は一時的なものです。
 *
 *  【フォーム部品に Vuetify を使っていない理由】
 *    v-model の土台は素の <input> の挙動。ここを先に理解しておくと、
 *    Phase 3 で defineModel() を学ぶときに「Vuetify のコンポーネントが
 *    v-model で動くのはなぜか」が繋がる。scoped CSS の練習も兼ねている。
 * ============================================================
 */
import { computed, reactive, ref, watch, watchEffect } from 'vue'

import { categories, sampleRecipes } from '@/data/sampleRecipes'
import { formatMinutes } from '@/utils/format'

/* ────────────────────────────────────────────
   1. 状態（state）
   ──────────────────────────────────────────── */

// 【Vue機能 / Sec2 / @p1】ref — リアクティブな値を作る
// 【なぜ】ref() で包むと Vue が値の変化を検知でき、変わった瞬間に
//         テンプレートが自動で再描画される。ただの let では検知できない。
// 【落とし穴】JS の中では .value が必要。テンプレートの中では不要
//             （コンパイラが自動で .value を付けてくれるため）。
const recipes = ref([...sampleRecipes])

// 検索キーワード。ref は文字列のようなプリミティブ値に向く。
const keyword = ref('')

// 【Vue機能 / Sec2 / @p1】reactive — オブジェクトをまるごとリアクティブにする
// 【比較】ref との使い分け
//   ・ref     : 何にでも使える。プリミティブも OK。再代入できる
//   ・reactive: オブジェクト／配列のみ。再代入できない
//   ここは「フィルタ条件」という関連する値のまとまりなので reactive が読みやすい。
// 【落とし穴】分割代入するとリアクティビティが失われる。
//   const { categoryId } = filters と書くと、ただの文字列がコピーされるだけで
//   以降 filters.categoryId を変えても categoryId は変わらない。
// 【実験】上の1行を script の末尾に書いて画面に出してみると、
//         セレクトを変えても表示が更新されないことが確認できる。
const filters = reactive({
  categoryId: 'all',
  favoriteOnly: false,
  maxMinutes: 120,
  sortBy: 'newest',
})

// お気に入りに入れたレシピの id。
// TODO(p4): Pinia ストアに移し、localStorage で永続化する
const favoriteIds = ref([])

// フィルタパネルの開閉。v-show で使う
const isFilterOpen = ref(true)

// 手順を展開中のレシピ id（null なら全部たたまれている）
const expandedId = ref(null)

// 最近の検索キーワード（watch で積む）
const recentKeywords = ref([])

// クイック追加フォームの入力値
const newRecipe = reactive({
  title: '',
  categoryId: 'washoku',
  cookingMinutes: 30,
})

/* ────────────────────────────────────────────
   2. フィルタ条件の保存と復元
   ──────────────────────────────────────────── */

const STORAGE_KEY = 'recipe-box:filters'

// 復元は「一度だけ」でよいので、setup のトップレベルで実行する。
const saved = localStorage.getItem(STORAGE_KEY)
if (saved) {
  try {
    // 【なぜ Object.assign なのか】filters = JSON.parse(...) と再代入すると
    //   reactive が作ったプロキシごと差し替わってしまい、リアクティブでなくなる。
    //   中身を上書きするのが正解。
    Object.assign(filters, JSON.parse(saved))
  } catch {
    // 壊れた JSON が残っていた場合は捨てる
    localStorage.removeItem(STORAGE_KEY)
  }
}

// 【Vue機能 / Sec3 / @p1】watchEffect — 依存を「自動で」収集して監視する
// 【比較】watch との違い
//   ・watch       : 何を監視するかを自分で書く（watch(keyword, ...)）
//   ・watchEffect : 中で読んだリアクティブな値を自動で監視対象にする
//   ここは JSON.stringify(filters) が filters の全プロパティを読むので、
//   どれが変わっても保存が走る。監視対象を書き並べなくて済む。
// 【落とし穴】自動なぶん「なぜ動いた／動かない」が追いにくい。
//             依存がはっきりしている場面では watch のほうが読みやすい。
watchEffect(() => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filters))
})

// 【Vue機能 / Sec3 / @p1】watch — 特定の値の変化に反応する
// 【なぜ computed ではないのか】computed は「値を作る」もの。
//   ここでやりたいのは履歴に積むという「副作用」なので watch が適切。
// 【落とし穴】1文字打つたびに走るので「カ」「カレ」「カレー」が全部積まれる。
//             TODO(p4): 入力が落ち着いてから走るよう debounce する
watch(keyword, (value) => {
  const word = value.trim()
  if (!word) return

  recentKeywords.value = [word, ...recentKeywords.value.filter((k) => k !== word)].slice(0, 5)
})

/* ────────────────────────────────────────────
   3. 導出される値（computed）
   ──────────────────────────────────────────── */

// 何かしら絞り込みが掛かっているか
const hasActiveFilter = computed(
  () =>
    keyword.value.trim() !== '' ||
    filters.categoryId !== 'all' ||
    filters.favoriteOnly ||
    filters.maxMinutes < 120,
)

// 【Vue機能 / Sec3 / @p1】computed — 元データから導出される値
// 【なぜ関数ではダメなのか】テンプレートで filteredRecipes を3回参照すると、
//   ただの関数なら絞り込みが3回走る。computed は依存する値が変わるまで
//   結果をキャッシュするので1回で済む。
// 【比較】メソッドは「呼ばれるたび実行」、computed は「依存が変わるまでキャッシュ」。
const filteredRecipes = computed(() => {
  const query = keyword.value.trim().toLowerCase()

  const matched = recipes.value.filter((recipe) => {
    if (query) {
      const haystack = [recipe.title, ...recipe.tags].join(' ').toLowerCase()
      if (!haystack.includes(query)) return false
    }
    if (filters.categoryId !== 'all' && recipe.categoryId !== filters.categoryId) return false
    if (filters.favoriteOnly && !favoriteIds.value.includes(recipe.id)) return false
    if (recipe.cookingMinutes > filters.maxMinutes) return false

    return true
  })

  // 【落とし穴】sort() は配列を破壊的に並べ替える。
  //   ここは filter() が新しい配列を返した直後なので安全だが、
  //   recipes.value.sort(...) と直接書くと元データの順序を壊してしまう。
  return matched.sort((a, b) => {
    if (filters.sortBy === 'time') return a.cookingMinutes - b.cookingMinutes
    if (filters.sortBy === 'difficulty') return a.difficulty - b.difficulty
    return b.createdAt.localeCompare(a.createdAt) // newest
  })
})

// 【@p1】オブジェクトを返す computed。テンプレート側で v-for を使って
//   キーと値をそのまま並べられる（下の「オブジェクトの v-for」参照）。
const stats = computed(() => {
  const list = filteredRecipes.value
  const totalMinutes = list.reduce((sum, recipe) => sum + recipe.cookingMinutes, 0)

  return {
    表示中: `${list.length} 件`,
    全レシピ: `${recipes.value.length} 件`,
    平均調理時間: list.length ? formatMinutes(Math.round(totalMinutes / list.length)) : '—',
    お気に入り: `${favoriteIds.value.length} 件`,
  }
})

// 【Vue機能 / Sec3 / @p1】書き込み可能な computed（get / set）
// 【なぜ】チェックボックスに v-model で繋ぐには「読める」だけでなく
//   「書ける」必要がある。get だけの computed に v-model すると警告が出る。
// 表示中のレシピが全部お気に入りなら true。チェックすると一括で入れ替える。
const allFavorited = computed({
  get() {
    const list = filteredRecipes.value
    return list.length > 0 && list.every((recipe) => favoriteIds.value.includes(recipe.id))
  },
  set(shouldFavorite) {
    const targetIds = filteredRecipes.value.map((recipe) => recipe.id)

    favoriteIds.value = shouldFavorite
      ? [...new Set([...favoriteIds.value, ...targetIds])]
      : favoriteIds.value.filter((id) => !targetIds.includes(id))
  },
})

/* ────────────────────────────────────────────
   4. 操作（methods にあたるもの）
   ──────────────────────────────────────────── */

function isFavorite(id) {
  return favoriteIds.value.includes(id)
}

function toggleFavorite(id) {
  favoriteIds.value = isFavorite(id)
    ? favoriteIds.value.filter((favoriteId) => favoriteId !== id)
    : [...favoriteIds.value, id]
}

function toggleExpand(id) {
  expandedId.value = expandedId.value === id ? null : id
}

function categoryOf(categoryId) {
  return categories.find((category) => category.id === categoryId)
}

function resetFilters() {
  keyword.value = ''
  // reactive は再代入できないので、プロパティを個別に戻す
  filters.categoryId = 'all'
  filters.favoriteOnly = false
  filters.maxMinutes = 120
  filters.sortBy = 'newest'
}

function addRecipe() {
  const title = newRecipe.title.trim()
  if (!title) return

  recipes.value = [
    {
      id: `local-${Date.now()}`,
      title,
      categoryId: newRecipe.categoryId,
      description: '',
      imageUrl: '',
      servings: 2,
      // 【落とし穴】素の <input type="number"> の v-model は **文字列** を返す。
      //   Number() を挟まないと "30" のまま入り、並び替えの比較が壊れる。
      //   Phase 3 で v-model.number 修飾子を使うと、この変換が不要になる。
      cookingMinutes: Number(newRecipe.cookingMinutes),
      difficulty: 1,
      tags: [],
      ingredients: [],
      steps: [],
      note: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    ...recipes.value,
  ]

  newRecipe.title = ''
}
</script>

<template>
  <div class="recipe-list">
    <header class="page-head">
      <h1 class="text-h4">レシピ一覧</h1>
      <p class="text-body-2 text-medium-emphasis">キーワード・カテゴリ・調理時間で絞り込めます。</p>
    </header>

    <!--
      【Vue機能 / Sec4 / @p1】オブジェクトに対する v-for
      (値, キー) の順で受け取る。配列の (要素, インデックス) と同じ並び。
      stats は computed が返すオブジェクトなので、中身が変われば自動で再描画される。
    -->
    <section class="stats">
      <div v-for="(value, label) in stats" :key="label" class="stats__item">
        <span class="stats__label">{{ label }}</span>
        <strong class="stats__value">{{ value }}</strong>
      </div>
    </section>

    <!--
      【Vue機能 / Sec3 / @p1】v-on の省略記法 @
      @click は v-on:click と同じ。
    -->
    <button type="button" class="btn btn--ghost" @click="isFilterOpen = !isFilterOpen">
      {{ isFilterOpen ? 'フィルタを隠す' : 'フィルタを表示' }}
    </button>

    <!--
      【Vue機能 / Sec4 / @p1】v-show
      【比較】v-if との違い
        ・v-if   : 条件が false のとき DOM ごと作らない／捨てる
        ・v-show : DOM は常にあり、display: none を切り替えるだけ
        開閉を頻繁に繰り返すここは v-show が向く（作り直しのコストがない）。
      【実験】DevTools の Elements で、閉じても要素が残っていることを確認する。
    -->
    <section v-show="isFilterOpen" class="filters">
      <label class="field">
        <span class="field__label">キーワード</span>
        <!--
          【Vue機能 / Sec3 / @p1】v-model
          入力の value を読み、入力のたびに keyword を書き戻す双方向バインディング。
          :value="keyword" と @input="keyword = $event.target.value" の糖衣構文。
          TODO(p3): .trim 修飾子と、自作の BaseTextField（defineModel）に置き換える
        -->
        <input v-model="keyword" type="search" placeholder="肉じゃが、作り置き…" />
      </label>

      <label class="field">
        <span class="field__label">カテゴリ</span>
        <select v-model="filters.categoryId">
          <option value="all">すべて</option>
          <!-- 配列の v-for。:key はリストの各項目を一意に識別するための目印 -->
          <option v-for="category in categories" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
        </select>
      </label>

      <label class="field">
        <span class="field__label">
          調理時間 <em class="field__hint">{{ formatMinutes(Number(filters.maxMinutes)) }}以内</em>
        </span>
        <input v-model="filters.maxMinutes" type="range" min="10" max="120" step="5" />
      </label>

      <label class="field">
        <span class="field__label">並び替え</span>
        <select v-model="filters.sortBy">
          <option value="newest">新しい順</option>
          <option value="time">調理時間が短い順</option>
          <option value="difficulty">やさしい順</option>
        </select>
      </label>

      <div class="filters__checks">
        <!-- チェックボックスの v-model は真偽値を扱う -->
        <label class="check">
          <input v-model="filters.favoriteOnly" type="checkbox" />
          <span>お気に入りのみ</span>
        </label>

        <!--
          書き込み可能な computed に v-model で繋いでいる。
          チェックすると set() が走り、表示中のレシピを一括でお気に入りにする。
        -->
        <label class="check">
          <input v-model="allFavorited" type="checkbox" :disabled="filteredRecipes.length === 0" />
          <span>表示中をすべてお気に入り</span>
        </label>

        <button type="button" class="btn btn--ghost" @click="resetFilters">条件をリセット</button>
      </div>

      <!-- v-if は「そもそも履歴が無いときは要素ごと作らない」用途に合う -->
      <div v-if="recentKeywords.length > 0" class="recent">
        <span class="recent__label">最近の検索</span>
        <button
          v-for="word in recentKeywords"
          :key="word"
          type="button"
          class="tag tag--button"
          @click="keyword = word"
        >
          {{ word }}
        </button>
      </div>
    </section>

    <!--
      【Vue機能 / Sec3 / @p1】イベント修飾子 .prevent
      submit の既定動作（ページ遷移）を止める。
      JS 側で event.preventDefault() を書かずに済む。
    -->
    <form class="quick-add" @submit.prevent="addRecipe">
      <input v-model="newRecipe.title" type="text" placeholder="新しいレシピ名" />
      <select v-model="newRecipe.categoryId">
        <option v-for="category in categories" :key="category.id" :value="category.id">
          {{ category.name }}
        </option>
      </select>
      <input v-model="newRecipe.cookingMinutes" type="number" min="1" max="600" />
      <span class="quick-add__unit">分</span>
      <!-- :disabled は v-bind:disabled の省略記法 -->
      <button type="submit" class="btn" :disabled="newRecipe.title.trim() === ''">追加</button>
    </form>

    <!--
      【Vue機能 / Sec4 / @p1】v-if / v-else-if / v-else
      3つは隣り合っていないと繋がらない（間に別の要素を挟めない）。
    -->
    <p v-if="filteredRecipes.length === 0 && hasActiveFilter" class="empty">
      条件に合うレシピがありません。<br />
      <button type="button" class="btn btn--ghost" @click="resetFilters">条件をリセット</button>
    </p>

    <p v-else-if="filteredRecipes.length === 0" class="empty">
      レシピがまだありません。上のフォームから追加してみてください。
    </p>

    <!--
      【落とし穴 / Sec4 / @p1】v-for と v-if を同じ要素に書いてはいけない
      Vue 3 では v-if のほうが先に評価されるため、v-for の変数（recipe）を
      v-if の条件に使えない。そもそも「描くかどうか」の判定を毎回の描画で
      やるより、上の computed で先に絞っておくほうが速く、意図も明確。
    -->
    <div v-else class="recipe-grid">
      <v-card
        v-for="recipe in filteredRecipes"
        :key="recipe.id"
        class="recipe-card"
        :class="{ 'recipe-card--favorite': isFavorite(recipe.id) }"
        @click="toggleExpand(recipe.id)"
      >
        <div class="recipe-card__head">
          <h2 class="recipe-card__title">{{ recipe.title }}</h2>

          <!--
            【Vue機能 / Sec3 / @p1】イベント修飾子 .stop
            カード全体にも @click が付いているので、これが無いと
            ★を押した瞬間にカードの開閉も同時に起きてしまう。
            .stop はイベントの伝播（バブリング）を止める。
            【実験】.stop を消すと、★を押すたびに手順が開閉するのが分かる。
          -->
          <button
            type="button"
            class="fav"
            :class="{ 'fav--on': isFavorite(recipe.id) }"
            :aria-label="isFavorite(recipe.id) ? 'お気に入りから外す' : 'お気に入りに追加'"
            @click.stop="toggleFavorite(recipe.id)"
          >
            {{ isFavorite(recipe.id) ? '★' : '☆' }}
          </button>
        </div>

        <p class="recipe-card__meta">
          <span class="badge">{{ categoryOf(recipe.categoryId)?.name }}</span>
          <span>{{ formatMinutes(recipe.cookingMinutes) }}</span>
          <span>{{ recipe.servings }}人前</span>
        </p>

        <!--
          【Vue機能 / Sec4 / @p1】範囲の v-for
          v-for="n in 3" は n が 1, 2, 3 と回る（0 始まりではない）。
          難易度を★の数で表す。
        -->
        <p class="difficulty">
          <span
            v-for="n in 3"
            :key="n"
            class="difficulty__star"
            :class="{ 'difficulty__star--on': n <= recipe.difficulty }"
            >★</span
          >
          <!--
            【Vue機能 / Sec3 / @p1】style バインディングと CSS 変数
            :style にオブジェクトを渡すと、そのままインラインスタイルになる。
            CSS 変数（--で始まる名前）も渡せるので、色や幅の計算を
            CSS 側に任せつつ、値だけを JS から差し込める。
          -->
          <span class="difficulty__bar" :style="{ '--level': recipe.difficulty / 3 }" />
        </p>

        <p v-if="recipe.description" class="recipe-card__desc">{{ recipe.description }}</p>

        <p v-if="recipe.tags.length > 0" class="tags">
          <!-- ネストした v-for（レシピを回した中で、さらにタグを回す） -->
          <span v-for="tag in recipe.tags" :key="tag" class="tag">{{ tag }}</span>
        </p>

        <p v-if="recipe.ingredients.length > 0" class="ingredients">
          材料 {{ recipe.ingredients.length }} 品目 ——
          <!--
            【Vue機能 / Sec4 / @p1】<template v-for>
            <span> などの余計な要素を1つも増やさずに繰り返したいときに使う。
            :key は <template> 自身に付けるのが Vue 3 のルール
            （中の要素に付けるのではない）。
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

        <!-- カードをクリックすると手順が開く。開いている1件だけ DOM を作る -->
        <ol v-if="expandedId === recipe.id && recipe.steps.length > 0" class="steps">
          <li v-for="step in recipe.steps" :key="step.id">{{ step.text }}</li>
        </ol>
      </v-card>
    </div>
  </div>
</template>

<!--
  【Vue機能 / Sec5 / @p1】scoped CSS
  scoped を付けると、このファイルのテンプレートにある要素だけにスタイルが当たる。
  ビルド時に data-v-xxxxx という属性が付き、セレクタもそれに合わせて書き換えられる。
  【なぜ】CSS がアプリ全体に漏れないので、クラス名の衝突を気にしなくてよくなる。
  【実験】DevTools の Elements で、要素に data-v-... が付いているのを見てみる。
-->
<style scoped>
.recipe-list {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.page-head h1 {
  margin-bottom: 0.25rem;
}

/* ── 統計 ───────────────────────── */
.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  padding: 0.9rem 1.1rem;
  border: 1px solid rgba(128, 128, 128, 0.25);
  border-radius: 4px;
}

.stats__item {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.stats__label {
  font-size: 0.72rem;
  opacity: 0.7;
}

.stats__value {
  font-size: 1.05rem;
  font-variant-numeric: tabular-nums;
}

/* ── フィルタ ───────────────────── */
.filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
  gap: 1rem;
  padding: 1.1rem;
  border: 1px solid rgba(128, 128, 128, 0.25);
  border-radius: 4px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field__label {
  font-size: 0.78rem;
  opacity: 0.85;
}

.field__hint {
  font-style: normal;
  opacity: 0.65;
}

.filters input[type='search'],
.filters input[type='number'],
.filters select,
.quick-add input,
.quick-add select {
  padding: 0.45rem 0.6rem;
  border: 1px solid rgba(128, 128, 128, 0.45);
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  width: 100%;
}

.filters input[type='range'] {
  width: 100%;
  accent-color: rgb(var(--v-theme-primary));
}

.filters__checks,
.recent {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
}

.recent__label {
  font-size: 0.75rem;
  opacity: 0.7;
}

/* ── クイック追加 ───────────────── */
.quick-add {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
}

.quick-add input[type='text'] {
  flex: 1 1 14rem;
}

.quick-add input[type='number'] {
  width: 5.5rem;
}

.quick-add__unit {
  font-size: 0.85rem;
  opacity: 0.75;
}

/* ── ボタン ─────────────────────── */
.btn {
  padding: 0.45rem 0.9rem;
  border: 1px solid rgb(var(--v-theme-primary));
  border-radius: 4px;
  background: rgb(var(--v-theme-primary));
  color: rgb(var(--v-theme-on-primary));
  font: inherit;
  cursor: pointer;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn--ghost {
  background: transparent;
  color: rgb(var(--v-theme-primary));
  align-self: flex-start;
}

/* ── 一覧 ───────────────────────── */
.recipe-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
  gap: 1rem;
}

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

.recipe-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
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

.badge {
  padding: 0.1rem 0.45rem;
  border: 1px solid currentColor;
  border-radius: 999px;
  font-size: 0.72rem;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
}

.tag {
  padding: 0.1rem 0.45rem;
  border-radius: 3px;
  background: rgba(128, 128, 128, 0.16);
  font-size: 0.72rem;
}

.tag--button {
  border: 0;
  font: inherit;
  font-size: 0.72rem;
  cursor: pointer;
  color: inherit;
}

/* ── 難易度 ─────────────────────── */
.difficulty {
  display: flex;
  align-items: center;
  gap: 0.15rem;
  margin: 0;
}

.difficulty__star {
  font-size: 0.8rem;
  color: rgba(128, 128, 128, 0.4);
}

.difficulty__star--on {
  color: rgb(var(--v-theme-primary));
}

/* --level は :style から差し込まれる（0〜1） */
.difficulty__bar {
  margin-left: 0.4rem;
  height: 4px;
  flex: 1;
  border-radius: 2px;
  background: linear-gradient(
    to right,
    rgb(var(--v-theme-primary)) calc(var(--level) * 100%),
    rgba(128, 128, 128, 0.2) calc(var(--level) * 100%)
  );
}

/* ── 材料・手順 ─────────────────── */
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

.empty {
  padding: 2.5rem 1rem;
  text-align: center;
  opacity: 0.8;
}
</style>
