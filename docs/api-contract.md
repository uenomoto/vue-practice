# API 契約（Recipe Box）

このドキュメントは **「フロントエンドが期待するリクエスト／レスポンスの形」** を定義する。

- **今**: `json-server` がこの契約を満たす**モック**として振る舞う
- **将来**: AWS Lambda（+ Neon Postgres）が**同じ契約**を実装する

フロントエンド（`src/services/`）はこの契約だけを見て書く。
契約が変わらない限り、バックエンドが json-server から Lambda に入れ替わっても
**Vue 側のコードは1行も変わらない。**

---

## ベース URL

| 環境 | 値 | 経路 |
|---|---|---|
| 開発 | `/api` | Vite proxy → `127.0.0.1:3000`（json-server） |
| 本番（予定） | `/api` | CloudFront パスルーティング → API Gateway → Lambda |

`src/services/config.js` の `API_BASE_URL` が唯一の参照点。

> 本番でも `/api` のままにできるのは、CloudFront で `/api/*` を API へ、
> `/*` を S3 へ振り分ける構成にするため。同一オリジンになるので **CORS 設定が不要**。

---

## リソース

### `GET /recipes`

レシピ全件を返す。

```jsonc
[
  {
    "id": "r1",                          // 文字列。連番 int にしないこと（後述）
    "title": "基本の肉じゃが",
    "categoryId": "washoku",             // categories.id への参照
    "description": "だしの効いた定番の煮物。",
    "imageUrl": "",
    "servings": 4,                       // 何人前として書かれたレシピか
    "cookingMinutes": 40,
    "difficulty": 2,                     // 1〜3
    "tags": ["煮物", "作り置き"],
    "ingredients": [                     // ← 入れ子で返す（重要）
      { "id": "r1-i1", "name": "じゃがいも", "amount": 3, "unit": "個" }
    ],
    "steps": [                           // ← 入れ子で返す（重要）
      { "id": "r1-s1", "order": 1, "text": "じゃがいもを一口大に切る。" }
    ],
    "note": "",
    "createdAt": "2026-05-02T09:00:00.000Z",  // ISO 8601 / UTC
    "updatedAt": "2026-05-02T09:00:00.000Z"
  }
]
```

### `GET /recipes/:id`

上記オブジェクトを1件返す。存在しなければ `404`。

### `POST /recipes`

`id` / `createdAt` / `updatedAt` を除いたオブジェクトを送る。サーバーが採番して返す。

### `PUT /recipes/:id` / `PATCH /recipes/:id`

| メソッド | 意味 |
|---|---|
| `PUT` | オブジェクト**全体**を置き換える。送らなかったフィールドは消える |
| `PATCH` | 送ったフィールド**だけ**を更新する |

### `DELETE /recipes/:id`

### `GET /menuEntries`   @phase 6

献立の全件。1件＝「ある日の、ある枠（朝/昼/夕）の1レシピ」。

```jsonc
[
  {
    "id": "m1",
    "date": "2026-08-18",     // YYYY-MM-DD。**ISO datetime にしない**（後述）
    "meal": "dinner",         // breakfast | lunch | dinner
    "recipeId": "r1",         // recipes.id への参照
    "servings": 4,            // 何人前で作るか
    "createdAt": "2026-08-10T09:00:00.000Z",
    "updatedAt": "2026-08-10T09:00:00.000Z"
  }
]
```

### `POST /menuEntries` / `PUT /menuEntries/:id` / `DELETE /menuEntries/:id`

**`(date, meal)` の組で1件まで**、という制約をクライアント側で守っている。
同じ枠に既存があれば `PUT`（差し替え）、無ければ `POST`（新規）を選ぶ。

> `DELETE + POST` にしない理由: id が変わってしまう。
> 「同じ枠は同じ id のまま中身だけ変わる」と考えるほうが素直。

### `GET /categories`

```jsonc
[
  { "id": "washoku", "name": "和食", "color": "orange", "icon": "mdi-rice" }
]
```

---

## 設計上の約束（これを守ると移行が楽になる）

### 1. ID は文字列にする

`"r1"` のように、**数字に見えない文字列**にしている。

- `route.params.id` は Vue Router では**常に文字列**。数値 ID だと
  `recipe.id === route.params.id` が `false` になる古典的なバグを踏む
- Postgres 移行時も `text` / `uuid` にそのまま載る

### 2. 日時は用途で2種類を使い分ける   @phase 6 で追記

| 用途 | 形式 | 例 | Postgres |
|---|---|---|---|
| **瞬間**（登録した時刻など） | ISO 8601 / UTC | `"2026-05-02T09:00:00.000Z"` | `timestamptz` |
| **カレンダー上の日付**（献立の日） | `YYYY-MM-DD` | `"2026-08-18"` | `date` |

**献立の `date` を ISO datetime にしてはいけない。**
「8月18日の夕食」はカレンダー上の日付であって、時刻を持つ瞬間ではない。
ISO datetime にすると、日本時間の 0:00 を UTC へ直したとき
`"2026-08-17T15:00:00Z"` となり、**前日として保存される**。
この混在が「1日ずれる」バグの正体。最初から時刻を持たない形式にしておけば起きない。

> 変換は `src/utils/date.js` の1か所に閉じ込めてある。
> `new Date("2026-08-18")` は UTC 解釈になる、`toISOString()` は UTC に倒す、
> といった罠も同ファイルに解説つきで書いてある。

### 3. `ingredients` / `steps` は入れ子で返す

**DB のスキーマと API の契約は別物。** これが一番大事な設計判断。

| 今の `db.json` | 将来の Postgres | API のレスポンス |
|---|---|---|
| `recipes[].ingredients[]` | `ingredients` テーブル（`recipe_id` で FK） | **入れ子のまま** |
| `recipes[].steps[]` | `steps` テーブル（`recipe_id` + `step_no`） | **入れ子のまま** |
| `categories[]` | `categories` テーブル | 変わらない |

Postgres では当然 3 テーブルに正規化するが、**バックエンドが JOIN して
同じ形の JSON を返せばフロントは無変更**。だから今は「DB をどう正規化するか」
ではなく「API がどんな JSON を返すか」だけを決めておけばよい。

### 4. 検索・絞り込み・並び替えはクライアント側でやる

サーバーのクエリパラメータには依存しない。

- **学習上の理由**: `computed` の良い教材になる
- **実務上の理由**: json-server v1 は全文検索 `q` を持たず、フィルタ演算子も
  `?cookingMinutes:lt=30` という独自形式。ここに依存すると Lambda 移行時に
  全部書き直しになる

> データ件数が増えたらサーバー側ページネーションに移す。そのときは
> このドキュメントに `GET /recipes?page=&perPage=` を追記してから実装する。

### 5. お気に入りは API に持たせない

`Pinia + localStorage` で端末ローカルに保持する。
ユーザー認証を入れていない段階でサーバーに持たせても意味がないため。

> 認証を導入したら `GET /me/favorites` などに移す。そのときこの節を書き換える。

---

## json-server 固有の注意（今だけの話）

- `db.json` は json-server が**実際に書き換える**。壊したら `npm run api:reset` で
  `db.seed.json` から復元できる
- v1 系は `--watch` 不要（既定で監視する）
- `db.json` は Git 管理下に置いている。差分が出ること自体が
  「HTTP が本当に効いている」証拠になるので、確認手段として使う
