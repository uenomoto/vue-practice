/**
 * ============================================================
 *  date.js  /  @phase 6
 * ------------------------------------------------------------
 *  日付の変換をこの1ファイルに閉じ込める。
 *
 *  【なぜ閉じ込めるのか / 最重要】
 *    日付はタイムゾーンで簡単に1日ずれる。あちこちで new Date() を
 *    書くと、どこでずれたのか追えなくなる。変換の入口と出口を
 *    ここだけにしておけば、疑う場所が1つで済む。
 *
 *  【このアプリの約束】
 *    献立の日付は **"2026-08-18" という文字列**で持つ。
 *
 *  【なぜ ISO datetime にしないのか】
 *    「8月18日の夕食」はカレンダー上の日付であって、
 *    時刻を持つ瞬間ではない。もし "2026-08-18T00:00:00.000Z" で持つと、
 *    日本（UTC+9）では 8月18日 9:00 と解釈される。ここまでは問題ないが、
 *    逆に日本時間の 0:00 を UTC に直すと "2026-08-17T15:00:00Z" になり、
 *    **前日の日付**として保存される。この混在が「1日ずれる」の正体。
 *    最初から時刻を持たない文字列にしておけば、この事故は起こらない。
 *
 *  【将来 Postgres へ移すとき】
 *    この形式は `date` 型にそのまま入る（`timestamptz` ではない）。
 *    レシピの createdAt は「登録した瞬間」なので ISO datetime のままでよい。
 *    同じアプリの中で2種類を使い分けている点に注意。
 * ============================================================
 */

/** 曜日の表示名。日曜始まり（getDay() が 0 を返すのが日曜のため） */
export const WEEKDAY_LABELS = ['日', '月', '火', '水', '木', '金', '土']

/**
 * Date オブジェクトを "YYYY-MM-DD" に変換する。
 *
 * 【落とし穴】date.toISOString().slice(0, 10) と書いてはいけない。
 *   toISOString は UTC に変換するので、日本時間の 0:00〜8:59 は
 *   前日の日付になってしまう。
 *   getFullYear / getMonth / getDate は**ローカル時刻**を返すので、
 *   こちらを使えばずれない。
 *
 * @param {Date} date
 * @returns {string} 例: "2026-08-18"
 */
export function toDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

/**
 * "YYYY-MM-DD" を Date オブジェクトに戻す。
 *
 * 【落とし穴】new Date("2026-08-18") と書いてはいけない。
 *   ハイフン区切りの日付だけの文字列は **UTC として解釈される**仕様で、
 *   日本時間では 8月18日 9:00 になる。日付の計算には使えるが、
 *   月をまたぐ演算で混乱の元になる。
 *   new Date(年, 月, 日) の形なら**ローカル時刻の 0:00**になる。
 * 【落とし穴】第2引数の月は 0 始まり。8月なら 7 を渡す。
 *
 * @param {string} dateKey 例: "2026-08-18"
 * @returns {Date}
 */
export function fromDateKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)

  return new Date(year, month - 1, day)
}

/** 今日の "YYYY-MM-DD" */
export function todayKey() {
  return toDateKey(new Date())
}

/**
 * "2026-08-18" → "2026年8月18日(火)"
 * @param {string} dateKey
 */
export function formatDateKey(dateKey) {
  const date = fromDateKey(dateKey)

  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日(${
    WEEKDAY_LABELS[date.getDay()]
  })`
}

/**
 * その日付が属する月の初日を返す。
 * 【なぜ必要か】カレンダーの「今どの月を見ているか」を表すのに使う。
 */
export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

/**
 * 月を進める / 戻す。
 * 【落とし穴】date.setMonth(date.getMonth() + 1) は**元の Date を書き換える**。
 *   1月31日に +1 すると「2月31日」＝3月3日になる、という罠もある。
 *   月初（1日）を基準にすれば桁あふれが起きないので、そこから作り直す。
 *
 * @param {Date} date
 * @param {number} diff 例: 1 で翌月、-1 で前月
 */
export function addMonths(date, diff) {
  return new Date(date.getFullYear(), date.getMonth() + diff, 1)
}

/** "2026年8月" のような見出し用の文字列 */
export function formatMonth(date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月`
}

/**
 * カレンダーに並べる日付の配列を作る。
 *
 * 月の初日が何曜日かに応じて前月の末尾を、最終日に応じて翌月の頭を足し、
 * **必ず7の倍数**になるようにする。そうしないとグリッドの最終行が欠ける。
 *
 * @param {Date} monthDate その月のいずれかの日付
 * @returns {{ key: string, date: Date, inMonth: boolean }[]}
 */
export function buildCalendarDays(monthDate) {
  const first = startOfMonth(monthDate)
  const month = first.getMonth()

  // 週の始まり（日曜）まで巻き戻す
  const cursor = new Date(first)
  cursor.setDate(cursor.getDate() - cursor.getDay())

  const days = []

  // 6週ぶん（42日）作れば、どの月でも必ず収まる。
  // 【なぜ 42 なのか】最長のケースは「31日の月が土曜始まり」で 6 週になる。
  //   ただし 5 週で収まる月に空の 1 行が出ると間延びするので、
  //   下で「その月の日を含まない最終週」を切り落としている。
  for (let i = 0; i < 42; i += 1) {
    days.push({
      key: toDateKey(cursor),
      date: new Date(cursor),
      inMonth: cursor.getMonth() === month,
    })
    cursor.setDate(cursor.getDate() + 1)
  }

  // 末尾の週がまるごと翌月なら削る
  while (days.length > 28 && days.slice(-7).every((day) => !day.inMonth)) {
    days.splice(-7)
  }

  return days
}
