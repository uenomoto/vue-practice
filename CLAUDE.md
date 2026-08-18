# Recipe Box — Vue 学習プロジェクト

Udemy「[超Vue.js 完全ガイド2026](https://www.udemy.com/course/vue-js-complete-guide/)」で扱う
Vue の主要機能を、**1つのアプリを段階的に育てながら**、**コード内の日本語コメントで解説付き**に
習得するための学習用プロジェクト。

**単に動くアプリではなく「読み返せる教材としてのコード」を作ることが目的。**

---

## 現在地

**Phase 6 完了**（献立カレンダー）。レシピの CRUD と、月単位の献立管理が動く。
**`npm run dev:all` で起動しないとデータが出ない**（json-server が必要）。

画面は **一覧 `/` / 詳細 `/recipes/:id` / 献立 `/menu` / 404** の4つ。
レシピの追加・編集は**モーダル**（`RecipeFormDialog.vue`）で、専用のルートは持たない。

> 到達点は `git tag -l | tail -1` で確認するのが確実。
> `phase4.5` は「Vuetify を全面採用」への方針転換のタグ。

## プラン全文

**https://claude.ai/code/artifact/62cd8a3e-3589-4d19-8411-00e6ecee671c**

フェーズ構成・Vue機能と実装箇所の対応表・落とし穴・AWS + Neon Postgres への移行パスは
すべてこのページにある。**作業を再開するときは、まずここを読む。**

---

## プロジェクトの約束事

### 全体

- **学習用。動くことより「なぜそう書くか」がコメントで説明されていることを優先する**
- 言語は **JavaScript**（TypeScript は入れない。型エラーとの格闘が学習ノイズになるため）
- 各 Phase 完了時に `git tag phaseN` を打つ

### コード

- **`fetch` は `src/services/` の中だけ。** コンポーネントから直接呼ばない
  （→ 将来 API を差し替えるとき、変更が1ファイルに閉じる）
- **Vuetify を全面的に使う**（Phase 4.5 で方針転換）。`views/` から `v-card` /
  `v-text-field` などを直接使ってよい。素の `<input>` / `<button>` は使わない
- **例外は `BaseDifficultyMeter.vue` だけ。** これはラッパーではなく独自ウィジェットで、
  範囲 `v-for` / style バインディング / scoped CSS の教材として維持している
- **`Teleport` は自作せず「観察」する。** `v-dialog` の DOM が `#app` の外に
  出ることを DevTools で確認する形で学ぶ（`RecipeFormDialog.vue` に解説）
- コンポーネント名は必ず **2語以上**（`vue/multi-word-component-names` が有効）
- ID は**文字列**（`"r1"`）
- **日時は用途で2形式を使い分ける** — 「瞬間」は ISO 8601 UTC、
  「カレンダー上の日付」（献立）は `"2026-08-18"`。混ぜると1日ずれる。
  変換は `src/utils/date.js` の1か所に閉じ込めてある

### コメント記法

ファイル冒頭に「このファイルで学ぶこと」ブロック、機能の**初出箇所のみ**に以下のタグ。

| タグ | 用途 |
|---|---|
| `【Vue機能 / SecN / @pN】` | 機能の初出。2回目以降は書かない |
| `【なぜ】` | 設計理由。**これを伴わないコメントは書かない**（自明なコメント禁止） |
| `【比較】` | 他の書き方との差（`v-if` vs `v-show` など） |
| `【落とし穴】` | 「こうすると壊れる」を具体的に |
| `【実験】` | 手を動かして確かめる手順 |
| `TODO(pN):` | 将来フェーズへの予告 |

タグを揃えているので、コメントが**検索可能な学習インデックス**になる:

```bash
grep -rn "@p1" src/          # Phase 1 で学んだ箇所
grep -rn "【落とし穴】" src/  # 罠だけ一覧で復習
grep -rn "【実験】" src/      # 手を動かす課題の一覧
grep -rn "TODO(p3)" src/     # 次にやることの一覧
```

---

## 開発

作業ディレクトリは **`vue-practice/`**（リポジトリ直下ではない）。

```bash
cd /workspace/vue-practice
npm run dev:all    # json-server(3000) と Vite(5173) を同時起動
```

ホスト側ブラウザで `http://localhost:5173`。

| コマンド | 用途 |
|---|---|
| `npm run dev` | Vite だけ起動（API 不要な Phase 1〜3 はこれで足りる） |
| `npm run api` | json-server だけ起動 |
| `npm run api:reset` | `db.json` を `db.seed.json` から復元 |
| `npm run lint` | oxlint + eslint（`--fix` 付き） |
| `npm run format` | oxfmt |
| `npm run build` | 本番ビルド。**型がないので、これが唯一の静的検査** |

> `vite.config.js` に `server.host: true` があるので `-- --host` は不要
>（`docs/vue-setup.md` の記述はこの点だけ古い）。

### 環境の要点

- Docker / WSL2 コンテナ内。**ホストに公開しているポートは 5173 のみ**
  → json-server(3000) へは Vite の `server.proxy` が `/api` を中継する
- proxy の宛先は `127.0.0.1`。`localhost` にすると Node 18+ が IPv6 `::1` を
  優先解決して `ECONNREFUSED` になりうる（json-server 側も `--host 127.0.0.1` で揃えてある）
- HMR が効かないときは `vite.config.js` の `server.watch.usePolling` を有効化

### 踏みやすい落とし穴

- **`src/assets/main.css` に `#app` や `body` のレイアウト指定を書かない。**
  `<v-app>` が画面いっぱいに広がらなくなる（Phase 0 で削除済み。再発させないこと）
- **vue-router 5 では `next()` が非推奨。** 型定義に
  `@deprecated Return a value from the guard instead of calling next(value).` と明記。
  コース動画が `next()` で教えていたら `return true` / `return { name: 'x' }` に読み替える
- **`vuetify()` プラグインは `vue()` より後ろに置く**

---

## ドキュメント

| ファイル | 内容 |
|---|---|
| [プラン全文（アーティファクト）](https://claude.ai/code/artifact/62cd8a3e-3589-4d19-8411-00e6ecee671c) | フェーズ構成・機能対応表・移行パス |
| `docs/api-contract.md` | API の契約。json-server は今これを満たすモック |
| `docs/vue-setup.md` | Docker 環境のセットアップ手順 |
