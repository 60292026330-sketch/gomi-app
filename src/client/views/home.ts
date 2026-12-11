// ── ホーム画面（今日・明日の収集、次の収集日、検索結果）─────────────────────────

import type { WasteItem } from "../../shared/api.ts";
import { addDays, todayInJapan } from "../../shared/schedule.ts";
import { html, safeHref, type SafeHtml } from "../html.ts";
import { formatDate, formatTime, isJapanese, t, tc } from "../i18n.ts";
import { icon } from "../icons.ts";
import { searchItems } from "../search.ts";
import { currentDistrict, kindsOnDate, muniName, resolveKind, myDates, myItems, nextDates, settings, state } from "../store.ts";
import { go, on, ui } from "../ui.ts";
import { btnPrimary, btnSecondary, card, cardTitle, dateWithRelative, kindBadge, kindTile } from "./parts.ts";

const POPULAR = ["spray-can", "battery", "frying-pan", "pet-bottle", "cardboard", "fluorescent-lamp", "clothes", "tv"];

/** 自治体の公式情報を探すための検索リンク（データがない自治体用） */
export function officialSearchUrl(prefName: string, name: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(`${prefName} ${name} ごみ 収集日 カレンダー`)}`;
}

function dayCard(title: string, date: string): SafeHtml {
  const kinds = kindsOnDate(date);
  const time = state.muni?.putOutTime;
  return card(html`
    ${cardTitle(title, html`<span class="text-xs text-gray-400">${formatDate(date)}</span>`)}
    ${kinds.length
      ? html`<div class="grid gap-2 ${kinds.length > 1 ? "sm:grid-cols-2" : ""}">${kinds.map(kindTile)}</div>
          ${time ? html`<p class="mt-3 flex items-center gap-1.5 text-sm text-gray-600">${icon("clock", "w-4 h-4")}${t("home.putOut", { time: formatTime(time) })}</p>` : ""}`
      : html`<p class="text-gray-400 py-2">${t("home.none")}</p>`}
  `);
}

function regionNotice(): SafeHtml | "" {
  const s = settings();
  const m = state.muni;
  if (!s.municipalityCode || !m) {
    return card(html`
      <p class="text-gray-600 mb-3">${t("home.noRegion")}</p>
      <button class="${btnPrimary} w-full" data-on-click="nav.region">${icon("location")}${t("home.setRegion")}</button>
    `);
  }
  if (!m.verified) {
    return card(
      html`
        <div class="flex gap-2 text-amber-800">
          ${icon("info", "w-5 h-5 shrink-0 mt-0.5")}
          <div>
            <p class="font-bold">${t("home.unverified", { name: muniName(m) })}</p>
            <p class="text-sm mt-1">${t("home.unverifiedHint")}</p>
          </div>
        </div>
        <a class="${btnSecondary} w-full mt-3" href="${safeHref(officialSearchUrl(m.prefName, m.name))}" target="_blank" rel="noopener noreferrer">
          ${icon("external")}${t("home.officialSearch")}
        </a>
      `,
      "bg-amber-50! border-amber-200!",
    );
  }
  if (m.districts.length && !currentDistrict()) {
    return card(html`
      <p class="text-gray-600 mb-3">${t("home.noDistrict")}</p>
      <button class="${btnPrimary} w-full" data-on-click="nav.region">${icon("location")}${t("home.chooseDistrict")}</button>
    `);
  }
  return "";
}

function nextCard(): SafeHtml {
  const list = nextDates();
  return card(html`
    ${cardTitle(t("home.next"))}
    ${list.length
      ? html`<ul class="divide-y divide-gray-100">
          ${list.map(
            ({ kind, date }) => html`<li class="flex items-center justify-between gap-2 py-2">
              ${kindBadge(kind, "sm")}
              <span class="text-sm text-gray-700 text-right">${dateWithRelative(date)}</span>
            </li>`,
          )}
        </ul>`
      : html`<p class="text-gray-400 text-sm">${t("home.noNext")}</p>`}
  `);
}

function chips(ids: string[]): SafeHtml {
  const items = ids.map((id) => state.items.find((i) => i.id === id)).filter((i): i is WasteItem => !!i);
  return html`<div class="flex flex-wrap gap-2">
    ${items.map(
      (it) => html`<a href="#/item/${encodeURIComponent(it.id)}" class="px-3 py-1.5 rounded-full bg-gray-100 hover:bg-brand-light hover:text-brand text-sm transition">${tc(it.name)}</a>`,
    )}
  </div>`;
}

/** 自治体の「ごみの出し方の基本」（時間・袋・量など） */
function rulesCard(): SafeHtml | "" {
  const m = state.muni;
  if (!m?.verified || !m.notes.length) return "";
  return html`<details class="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 group">
    <summary class="flex items-center justify-between gap-2 font-bold text-gray-700 cursor-pointer list-none">
      <span class="flex items-center gap-2">${icon("info", "w-5 h-5 text-brand")}${t("home.rules")}</span>
      ${icon("chevron", "w-4 h-4 text-gray-400 transition group-open:rotate-90")}
    </summary>
    <ul class="mt-3 space-y-2 text-sm text-gray-700">
      ${m.notes.map((n) => html`<li class="flex gap-2">${icon("check", "w-4 h-4 mt-0.5 shrink-0 text-brand")}<span>${tc(n)}</span></li>`)}
    </ul>
  </details>`;
}

function sourceNote(): SafeHtml | "" {
  const m = state.muni;
  if (!m?.verified) return "";
  const today = todayInJapan();
  const out = m.validTo && today > m.validTo;
  return html`<div class="text-xs text-gray-500 px-1 space-y-1">
    ${out ? html`<p class="text-amber-700 font-bold">${t("home.outOfPeriod", { to: formatDate(m.validTo!, { year: true }) })}</p>` : ""}
    <p>
      ${t("home.basedOn", { name: muniName(m) })}
      ${m.validFrom && m.validTo ? html`<br />${t("home.period", { from: formatDate(m.validFrom, { year: true }), to: formatDate(m.validTo, { year: true }) })}` : ""}
    </p>
    ${m.officialUrl ? html`<a class="inline-flex items-center gap-1 text-brand underline" href="${safeHref(m.officialUrl)}" target="_blank" rel="noopener noreferrer">${t("home.officialPage")}${icon("external", "w-3.5 h-3.5")}</a>` : ""}
  </div>`;
}

export function homeView(): SafeHtml {
  if (ui.query.trim()) return searchView(ui.query);
  const today = todayInJapan();
  const showSchedule = (state.muni?.verified && currentDistrict()) || myDates().length > 0;
  const recent = state.local.recent;
  return html`<div class="space-y-4">
    ${regionNotice()}
    ${showSchedule
      ? html`${dayCard(t("home.today"), today)} ${dayCard(t("home.tomorrow"), addDays(today, 1))} ${nextCard()}`
      : ""}
    ${recent.length ? card(html`${cardTitle(t("home.recent"))}${chips(recent)}`) : ""}
    ${card(html`${cardTitle(t("home.popular"))}${chips(POPULAR)}`)}
    ${rulesCard()}
    ${sourceNote()}
  </div>`;
}

// ── 検索結果 ──
export function searchView(query: string): SafeHtml {
  const hits = searchItems(query, state.items, myItems());
  if (!hits.length) {
    return card(html`
      <p class="font-bold text-gray-700">${t("search.none", { q: query })}</p>
      <p class="text-sm text-gray-500 mt-1">${t("search.noneHint")}</p>
      <div class="grid grid-cols-2 gap-2 mt-4">
        <a class="${btnSecondary}" href="#/scan">${icon("camera")}${t("nav.scan")}</a>
        <button class="${btnSecondary}" data-on-click="search.addMine">${icon("plus")}${t("search.addMine")}</button>
      </div>
    `);
  }
  return html`<div class="space-y-2">
    <h2 class="text-sm font-bold text-gray-500 px-1">${t("search.results", { q: query })}</h2>
    <ul class="bg-white rounded-2xl shadow-sm border border-gray-100 divide-y divide-gray-100 overflow-hidden">
      ${hits.map((h) => {
        const kinds = h.type === "item" ? [...new Set(h.item.rules.map((r) => resolveKind(r.kind)))] : [h.item.kind];
        const href = h.type === "item" ? `#/item/${encodeURIComponent(h.item.id)}` : `#/mine/${encodeURIComponent(h.item.id)}`;
        return html`<li>
          <a href="${href}" data-on-click="search.open" class="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
            <span class="flex-1 min-w-0">
              <span class="block font-bold text-gray-800 truncate">${h.type === "item" ? tc(h.item.name) : h.item.name}</span>
              ${h.type === "item" && !isJapanese() && tc(h.item.name) !== h.item.name ? html`<span class="block text-xs text-gray-400 truncate" lang="ja">${h.item.name}</span>` : ""}
              <span class="flex flex-wrap gap-1 mt-1">
                ${kinds.slice(0, 3).map((k) => kindBadge(k, "sm"))}
                ${h.type === "mine" ? html`<span class="text-xs text-gray-400 self-center">${t("search.myItem")}</span>` : ""}
              </span>
            </span>
            ${icon("chevron", "w-4 h-4 text-gray-300 shrink-0")}
          </a>
        </li>`;
      })}
    </ul>
  </div>`;
}

on("nav.region", () => go("#/region"));
on("search.open", () => {
  ui.query = "";
  const input = document.querySelector<HTMLInputElement>("#search-input");
  if (input) input.value = "";
});
on("search.addMine", () => {
  const name = ui.query.trim();
  ui.query = "";
  const input = document.querySelector<HTMLInputElement>("#search-input");
  if (input) input.value = "";
  sessionStorage.setItem("gomi:newItemName", name);
  go("#/settings");
  requestAnimationFrame(() => document.getElementById("my-items")?.scrollIntoView({ behavior: "smooth" }));
});

