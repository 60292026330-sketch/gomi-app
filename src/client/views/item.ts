// ── 品目の詳しい捨て方 ───────────────────────────────────────────────────

import type { ItemRule } from "../../shared/api.ts";
import { KIND_STYLE, SCHEDULED_KINDS, type Kind } from "../../shared/kinds.ts";
import { html, safeHref, telHref, type SafeHtml } from "../html.ts";
import { isJapanese, t, tc } from "../i18n.ts";
import { icon, kindIcon } from "../icons.ts";
import { kindLabel, kindNote, kindOfficialLabel, muniName, myItems, nextDates, rememberRecent, resolveKind, state } from "../store.ts";
import { back, on } from "../ui.ts";
import { card, dateWithRelative } from "./parts.ts";

function backButton(): SafeHtml {
  return html`<button class="inline-flex items-center gap-1 text-brand font-bold py-2" data-on-click="item.back">
    ${icon("back", "w-4 h-4")}${t("item.back")}
  </button>`;
}

function oversizedContact(): SafeHtml | "" {
  const m = state.muni;
  if (!m?.oversizedPhone && !m?.oversizedUrl) return "";
  return html`<div class="mt-3 rounded-xl bg-white/70 border border-amber-200 p-3 text-sm">
    <p class="font-bold text-amber-800 mb-2">${t("item.oversized")}</p>
    <div class="flex flex-wrap gap-2">
      ${m.oversizedPhone
        ? html`<a class="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 text-white px-3 py-2 font-bold" href="${telHref(m.oversizedPhone)}">${icon("phone", "w-4 h-4")}${m.oversizedPhone}</a>`
        : ""}
      ${m.oversizedUrl
        ? html`<a class="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 text-amber-800 px-3 py-2 font-bold" href="${safeHref(m.oversizedUrl)}" target="_blank" rel="noopener noreferrer">${icon("external", "w-4 h-4")}Web</a>`
        : ""}
    </div>
  </div>`;
}

function ruleCard(rule: ItemRule): SafeHtml {
  const k: Kind = resolveKind(rule.kind);
  const s = KIND_STYLE[k];
  const next = SCHEDULED_KINDS.includes(k) ? nextDates().find((d) => d.kind === k) : undefined;
  const note = kindNote(rule.kind);
  return html`<section class="rounded-2xl border ${s.border} ${s.bg} p-4">
    <div class="flex items-center gap-3">
      <span class="shrink-0 w-12 h-12 rounded-full ${s.solid} text-white grid place-items-center">${kindIcon(k, "w-7 h-7")}</span>
      <div class="min-w-0">
        ${rule.condition ? html`<p class="text-sm text-gray-600">${tc(rule.condition)}</p>` : ""}
        <p class="text-lg font-bold ${s.text} leading-tight">${kindLabel(rule.kind)}</p>
        ${isJapanese() ? "" : html`<p class="text-xs ${s.text}" lang="ja">${t("lang.inJapanese", { text: kindOfficialLabel(rule.kind) })}</p>`}
      </div>
    </div>
    ${note ? html`<p class="mt-2 text-xs ${s.text}">${note}</p>` : ""}
    ${rule.notes.length
      ? html`<ul class="mt-3 space-y-1.5">
          ${rule.notes.map((n) => html`<li class="flex gap-2 text-gray-700">${icon("check", `w-4 h-4 mt-1 shrink-0 ${s.text}`)}<span>${tc(n)}</span></li>`)}
        </ul>`
      : ""}
    ${SCHEDULED_KINDS.includes(k)
      ? html`<p class="mt-3 text-sm text-gray-700 flex flex-wrap items-center gap-1">
          ${icon("calendar", "w-4 h-4")} ${t("format.colon", { label: t("item.next") })}${next ? dateWithRelative(next.date) : html`<span class="text-gray-400">${t("home.noNext")}</span>`}
        </p>`
      : ""}
    ${k === "oversized" ? oversizedContact() : ""}
  </section>`;
}

export function itemView(id: string): SafeHtml {
  const item = state.items.find((i) => i.id === id);
  if (!item) return html`${backButton()}${card(html`<p>${state.loading ? t("loading") : t("item.notFound")}</p>`)}`;
  rememberRecent(item.id);
  const m = state.muni;
  const name = tc(item.name);
  return html`<div class="space-y-3">
    ${backButton()}
    <h2 class="text-2xl font-bold text-gray-800 px-1">${name}</h2>
    ${name !== item.name ? html`<p class="text-sm text-gray-500 px-1 -mt-2" lang="ja">${t("lang.inJapanese", { text: item.name })}</p>` : ""}
    ${item.official && m
      ? html`<p class="flex items-center gap-1.5 text-sm text-emerald-700 px-1">${icon("check", "w-4 h-4")}${t("item.official", { name: muniName(m) })}</p>`
      : html`<p class="flex gap-1.5 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">${icon("info", "w-4 h-4 mt-0.5 shrink-0")}${t("item.standard")}</p>`}
    ${item.rules.map(ruleCard)}
  </div>`;
}

export function myItemView(id: string): SafeHtml {
  const item = myItems().find((i) => i.id === id);
  if (!item) return html`${backButton()}${card(html`<p>${t("item.notFound")}</p>`)}`;
  return html`<div class="space-y-3">
    ${backButton()}
    <h2 class="text-2xl font-bold text-gray-800 px-1">${item.name}</h2>
    <p class="text-sm text-gray-500 px-1">${t("item.mine")}</p>
    ${ruleCard({ kind: item.kind, condition: "", notes: item.notes })}
  </div>`;
}

on("item.back", () => back());
