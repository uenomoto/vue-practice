/**
 * ── このファイルで学ぶこと ──────────────────────────
 *  ・ Phase 1〜3 の間だけ使う「仮のデータ源」
 *  ・ Vite は JSON をそのまま import できる
 *  【コース Sec.2】
 */

// 【なぜ db.json ではなく db.seed.json を読むのか】
//   db.json は json-server が実際に書き換えるファイル。そちらを import すると
//   API 経由で作ったデータがハードコードのデータにも混ざり、
//   「今どっちを見ているのか」が分からなくなる。
//   db.seed.json は書き換わらない原本なので、Phase 1〜3 の土台に向いている。
import seed from '../../db.seed.json'

// 【なぜ配列をそのまま export しないのか】
//   下の recipes は「元データ」。画面側で複製してから使う（構造化データを
//   直接書き換えると、リロードしないと元に戻せなくなるため）。
export const sampleRecipes = seed.recipes

export const categories = seed.categories

// TODO(p4): このファイルは Phase 4 で役目を終える。
//   services/recipeApi.js から fetch('/api/recipes') でサーバーから取得し、
//   Pinia ストアに載せる形に変える。そのとき import 元を差し替えるだけで
//   済むよう、画面側は「配列が手に入る」ことだけに依存させておく。
