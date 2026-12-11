// ── 画面の部品 ────────────────────────────────────────────────────────────

import { KIND_STYLE, type Kind } from "../../shared/kinds.ts";
import { daysBetween, todayInJapan } from "../../shared/schedule.ts";
import { html, type SafeHtml } from "../html.ts";
import { formatDate, t } from "../i18n.ts";
import { kindIcon } from "../icons.ts";
import { kindLabel, resolveKind } from "../store.ts";

export function card(content: SafeHtml, cls = ""): SafeHtml {
  return html`<section class="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 ${cls}">${content}</section>`;
}

export function cardTitle(text: string, extra: SafeHtml | string = ""): SafeHtml {
  return html`<div class="flex items-center justify-between mb-3">
    <h2 class="text-sm font-bold text-gray-500">${text}</h2>
    ${extra}
  </div>`;
}

/** 種類のバッジ（アイコン＋自治体での呼び名） */
export function kindBadge(kind: Kind, size: "sm" | "md" = "md"): SafeHtml {
  const k = resolveKind(kind);
  const s = KIND_STYLE[k];
  const pad = size === "sm" ? "px-2 py-0.5 text-xs gap-1" : "px-3 py-1 text-sm gap-1.5";
  const iconSize = size === "sm" ? "w-4 h-4" : "w-5 h-5";
  return html`<span class="inline-flex items-center ${pad} rounded-full font-bold ${s.bg} ${s.text} border ${s.border}">
    ${kindIcon(k, iconSize)}<span>${kindLabel(kind)}</span>
  </span>`;
}

/** 大きなタイル（今日の収集などに使う） */
export function kindTile(kind: Kind): SafeHtml {
  const k = resolveKind(kind);
  const s = KIND_STYLE[k];
  return html`<div class="flex items-center gap-3 rounded-xl ${s.bg} border ${s.border} p-3">
    <span class="shrink-0 w-12 h-12 rounded-full ${s.solid} text-white grid place-items-center">${kindIcon(k, "w-7 h-7")}</span>
    <span class="font-bold ${s.text} leading-tight">${kindLabel(kind)}</span>
  </div>`;
}

export function kindDot(kind: Kind): SafeHtml {
  return html`<span class="inline-block w-2 h-2 rounded-full ${KIND_STYLE[resolveKind(kind)].solid}"></span>`;
}

/** 「今日」「明日」「3日後」 */
export function relativeDay(date: string, today = todayInJapan()): string {
  const n = daysBetween(today, date);
  if (n === 0) return t("date.today");
  if (n === 1) return t("date.tomorrow");
  return t("date.inDays", { n });
}

export function dateWithRelative(date: string): SafeHtml {
  return html`<span class="whitespace-nowrap">${formatDate(date)}</span>
    <span class="text-xs text-gray-400 whitespace-nowrap">${t("format.paren", { text: relativeDay(date) })}</span>`;
}

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-brand text-white font-bold px-4 py-3 hover:bg-brand-dark active:scale-[.98] transition disabled:opacity-50";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-white text-brand border border-brand/30 font-bold px-4 py-3 hover:bg-brand-light active:scale-[.98] transition disabled:opacity-50";
export const btnDanger =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-white text-red-600 border border-red-200 font-bold px-4 py-2.5 hover:bg-red-50 transition";
export const inputCls =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-base focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none";
