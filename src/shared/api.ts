// ── サーバー（Workers）と画面（クライアント）でやりとりするデータの形 ─────────────
// 両方から読み込むことで、片方だけ変えて食い違う、という不具合を防ぐ。

import type { Kind } from "./kinds.ts";
import type { CollectionException, CollectionRule } from "./schedule.ts";

export const LANGS = ["ja", "ja-easy", "en", "zh-CN", "ko", "vi", "id", "ne", "my"] as const;
export type Lang = (typeof LANGS)[number];

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

export interface AppConfig {
  /** ログイン機能が使えるか（サーバーに秘密の鍵が設定されているとき） */
  authEnabled: boolean;
  /** パスワードの最小文字数 */
  passwordMin: number;
  /** カメラのAI判定が使えるか */
  aiEnabled: boolean;
  /** データの版。自治体・品目データの URL に付けてキャッシュを分ける */
  dataVersion: string;
}

export interface MunicipalitySummary {
  code: string;
  prefCode: string;
  prefName: string;
  name: string;
  kana: string;
  en: string;
  /** 公式資料で確認したデータがあるか */
  verified: boolean;
}

export interface CategoryInfo {
  kind: Kind;
  label: string;
  note: string | null;
}

export interface DistrictInfo {
  id: string;
  name: string;
  areaNote: string | null;
  rules: CollectionRule[];
  exceptions: CollectionException[];
}

export interface TownInfo {
  name: string;
  kana: string;
  districtId: string;
  note: string | null;
}

export interface MunicipalityDetail extends MunicipalitySummary {
  officialUrl: string | null;
  oversizedPhone: string | null;
  oversizedUrl: string | null;
  putOutTime: string | null;
  validFrom: string | null;
  validTo: string | null;
  notes: string[];
  sources: string[];
  categories: CategoryInfo[];
  /** 区分がない種類の行き先（例: 目黒区 metal → unburnable） */
  kindMap: Partial<Record<Kind, Kind>>;
  districts: DistrictInfo[];
  towns: TownInfo[];
}

export interface ItemRule {
  kind: Kind;
  condition: string;
  notes: string[];
}

export interface WasteItem {
  id: string;
  name: string;
  aliases: string[];
  rules: ItemRule[];
  /** true: 自治体の資料にあるルール / false: 標準ルール（自治体の資料で確認が必要） */
  official: boolean;
}

/** GET /api/translations/:lang ― データの文の翻訳 */
/** カメラのAI判定の結果。AIは「どの品目か」だけを答え、捨て方は自治体のデータから出す */
export interface ClassifyResponse {
  /** 品目の候補（確率の高い順、最大3つ）。p は 0〜1 */
  candidates: { id: string; p: number }[];
  /** 「どれでもない・よく見えない」の確率 */
  none: number;
  /** 今日あと何回使えるか */
  remaining: number;
  /** 開発用の作り物の結果（本物のAIは使っていない） */
  fake?: boolean;
}

export interface TranslationsResponse {
  lang: Lang;
  /** 日本語の原文 → 訳 */
  text: Record<string, string>;
  /** 品目ID → 検索用の別名（この言語と英語） */
  aliases: Record<string, string[]>;
}

export interface ItemsResponse {
  municipalityCode: string | null;
  items: WasteItem[];
}

export interface UserSettings {
  lang: Lang;
  municipalityCode: string | null;
  districtId: string | null;
}

export interface UserItem {
  id: string;
  name: string;
  kind: Kind;
  notes: string[];
}

export interface UserDateEntry {
  date: string;
  kind: Kind;
}

export interface Contacts {
  phone: string;
  url: string;
  memo: string;
}

export interface MeData {
  settings: UserSettings;
  /** カレンダーアプリで購読するURL */
  calendarUrl: string;
  items: UserItem[];
  dates: UserDateEntry[];
  contacts: Contacts;
}

export interface MeResponse {
  user: MeData | null;
}

/** 登録・ログイン・復旧の結果。recoveryCode は登録時と再設定時だけ（1回だけ表示する） */
export interface AuthResponse extends MeResponse {
  recoveryCode?: string;
}

/** ログインしていない間に端末に保存したデータ（ログイン時にアカウントへ移す） */
export interface GuestData {
  settings?: Partial<UserSettings>;
  items?: Omit<UserItem, "id">[];
  dates?: UserDateEntry[];
  contacts?: Partial<Contacts>;
}

export interface RecognizeCandidate {
  itemId: string;
  name: string;
  /** 0〜1 */
  score: number;
}

export interface RecognizeResponse {
  /** AIが見たものの説明（日本語） */
  description: string;
  candidates: RecognizeCandidate[];
}

export const LIMITS = {
  itemName: 40,
  itemNotes: 5,
  noteLength: 100,
  userItems: 200,
  userDates: 500,
  phone: 30,
  url: 300,
  memo: 500,
} as const;
