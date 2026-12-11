// ── 分別の「種類」（kind）の共通定義 ─────────────────────────────────────
// 自治体ごとに呼び名や区分は違うが、アプリ内では次の共通の種類に対応づけて扱う。
// 例）宮崎市「燃やせるごみ」・目黒区「燃やすごみ」→ どちらも burnable

export const KINDS = [
  "burnable", // 燃えるごみ
  "unburnable", // 燃えないごみ
  "plastic", // プラスチック（容器包装など）
  "pet_bottle", // ペットボトル
  "can_bottle", // 缶・びん
  "metal", // 金属類
  "resource", // 古紙・古布
  "hazardous", // 有害ごみ（蛍光管・乾電池・水銀製品など）
  "oversized", // 粗大ごみ（申込制）
  "appliance", // 家電リサイクル法の対象（自治体では収集しない）
  "dropoff", // 拠点回収・店頭回収
  "not_collected", // 自治体では収集しないもの
] as const;

export type Kind = (typeof KINDS)[number];

/** 収集日（曜日）があり、カレンダーに表示できる種類 */
export const SCHEDULED_KINDS: readonly Kind[] = [
  "burnable",
  "unburnable",
  "plastic",
  "pet_bottle",
  "can_bottle",
  "metal",
  "resource",
  "hazardous",
];

export function isKind(v: unknown): v is Kind {
  return typeof v === "string" && (KINDS as readonly string[]).includes(v);
}

/** 共通の日本語ラベル（自治体データがないときに使う） */
export const GENERIC_LABEL_JA: Record<Kind, string> = {
  burnable: "燃えるごみ",
  unburnable: "燃えないごみ",
  plastic: "プラスチック",
  pet_bottle: "ペットボトル",
  can_bottle: "缶・びん",
  metal: "金属類",
  resource: "古紙・古布",
  hazardous: "有害ごみ（蛍光管・電池など）",
  oversized: "粗大ごみ",
  appliance: "家電リサイクル",
  dropoff: "拠点回収・店頭回収",
  not_collected: "市区町村では収集しないもの",
};

/** 未対応の自治体で使う標準の区分（旧バージョンと同じ6種類） */
export const DEFAULT_CATEGORY_KINDS: readonly Kind[] = [
  "burnable",
  "unburnable",
  "can_bottle",
  "pet_bottle",
  "resource",
  "oversized",
];

/** 色はTailwindのクラスを「完全な文字列」で持つ（ビルド時に検出されるようにするため） */
export interface KindStyle {
  /** 薄い背景 */
  bg: string;
  /** 文字色 */
  text: string;
  /** 濃い背景（バッジ・ドット） */
  solid: string;
  /** 枠線 */
  border: string;
}

export const KIND_STYLE: Record<Kind, KindStyle> = {
  burnable: { bg: "bg-red-50", text: "text-red-700", solid: "bg-red-500", border: "border-red-200" },
  unburnable: { bg: "bg-slate-100", text: "text-slate-700", solid: "bg-slate-600", border: "border-slate-300" },
  plastic: { bg: "bg-emerald-50", text: "text-emerald-700", solid: "bg-emerald-500", border: "border-emerald-200" },
  pet_bottle: { bg: "bg-violet-50", text: "text-violet-700", solid: "bg-violet-500", border: "border-violet-200" },
  can_bottle: { bg: "bg-lime-50", text: "text-lime-800", solid: "bg-lime-600", border: "border-lime-300" },
  metal: { bg: "bg-stone-100", text: "text-stone-700", solid: "bg-stone-500", border: "border-stone-300" },
  resource: { bg: "bg-pink-50", text: "text-pink-700", solid: "bg-pink-500", border: "border-pink-200" },
  hazardous: { bg: "bg-orange-50", text: "text-orange-700", solid: "bg-orange-500", border: "border-orange-200" },
  oversized: { bg: "bg-amber-50", text: "text-amber-800", solid: "bg-amber-600", border: "border-amber-300" },
  appliance: { bg: "bg-sky-50", text: "text-sky-700", solid: "bg-sky-500", border: "border-sky-200" },
  dropoff: { bg: "bg-teal-50", text: "text-teal-700", solid: "bg-teal-500", border: "border-teal-200" },
  not_collected: { bg: "bg-zinc-100", text: "text-zinc-700", solid: "bg-zinc-500", border: "border-zinc-300" },
};
