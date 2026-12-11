// ── 収集日の計算 ─────────────────────────────────────────────────────────
// 日付はすべて "YYYY-MM-DD" の文字列で扱い、曜日の計算は UTC で行う。
// → 端末のタイムゾーン（海外の設定のままのスマホなど）に左右されない。

export interface CollectionRule {
  kind: string;
  /** weekly: 毎週 / nth: 第n○曜日 */
  pattern: "weekly" | "nth";
  /** 0=日 1=月 … 6=土 */
  weekdays: number[];
  /** pattern = nth のとき、第何週か（その月で何回目のその曜日か） */
  nths?: number[];
  /** 自治体の資料に書かれていた元の表記（例: "第1・3火"） */
  label?: string;
}

export interface CollectionException {
  date: string;
  /** "*" はその日のすべての種類 */
  kind: string;
  action: "skip" | "add";
}

export interface UserDate {
  date: string;
  kind: string;
}

const DAY_MS = 86_400_000;

export function toYmd(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function parseYmd(s: string): { y: number; m: number; d: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!match) throw new Error(`invalid date: ${s}`);
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

function utcMs(s: string): number {
  const { y, m, d } = parseYmd(s);
  return Date.UTC(y, m - 1, d);
}

/** 曜日（0=日〜6=土） */
export function weekdayOf(s: string): number {
  return new Date(utcMs(s)).getUTCDay();
}

/** その日が「その月の第何○曜日」か。例: 8月14日(金) → 第2金曜 → 2 */
export function nthWeekdayOfMonth(s: string): number {
  return Math.floor((parseYmd(s).d - 1) / 7) + 1;
}

export function addDays(s: string, n: number): string {
  const t = new Date(utcMs(s) + n * DAY_MS);
  return toYmd(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function daysBetween(from: string, to: string): number {
  return Math.round((utcMs(to) - utcMs(from)) / DAY_MS);
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** 日本時間での「今日」。ごみ出しは日本の日付で考える */
export function todayInJapan(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parts; // en-CA は YYYY-MM-DD 形式
}

export function ruleMatches(rule: CollectionRule, date: string): boolean {
  if (!rule.weekdays.includes(weekdayOf(date))) return false;
  if (rule.pattern === "weekly") return true;
  return (rule.nths ?? []).includes(nthWeekdayOfMonth(date));
}

/**
 * ある日に収集される種類の一覧
 * 1. 曜日のルール → 2. 自治体の臨時変更（年末年始の休み・振替）→ 3. 利用者が追加した日
 */
export function kindsOn(
  date: string,
  rules: readonly CollectionRule[],
  exceptions: readonly CollectionException[] = [],
  userDates: readonly UserDate[] = [],
): string[] {
  const result = new Set<string>();
  for (const rule of rules) {
    if (ruleMatches(rule, date)) result.add(rule.kind);
  }
  for (const ex of exceptions) {
    if (ex.date !== date) continue;
    if (ex.action === "skip") {
      if (ex.kind === "*") result.clear();
      else result.delete(ex.kind);
    }
  }
  for (const ex of exceptions) {
    if (ex.date === date && ex.action === "add" && ex.kind !== "*") result.add(ex.kind);
  }
  for (const u of userDates) {
    if (u.date === date) result.add(u.kind);
  }
  return [...result];
}

/** from（その日を含む）以降で、最初に kind が収集される日。見つからなければ null */
export function nextCollectionDate(
  kind: string,
  from: string,
  rules: readonly CollectionRule[],
  exceptions: readonly CollectionException[] = [],
  userDates: readonly UserDate[] = [],
  horizonDays = 120,
): string | null {
  for (let i = 0; i <= horizonDays; i++) {
    const date = addDays(from, i);
    if (kindsOn(date, rules, exceptions, userDates).includes(kind)) return date;
  }
  return null;
}

/** 期間内の収集日をすべて書き出す（カレンダー・ICS 用） */
export function expandRange(
  from: string,
  to: string,
  rules: readonly CollectionRule[],
  exceptions: readonly CollectionException[] = [],
  userDates: readonly UserDate[] = [],
): Array<{ date: string; kinds: string[] }> {
  const out: Array<{ date: string; kinds: string[] }> = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const kinds = kindsOn(date, rules, exceptions, userDates);
    if (kinds.length) out.push({ date, kinds });
  }
  return out;
}
