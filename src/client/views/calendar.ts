// ── カレンダー ───────────────────────────────────────────────────────────
// 自治体の収集日（地区のルール＋年末年始などの変更）と、自分で追加した日をまとめて表示する。

import { isKind, KINDS, SCHEDULED_KINDS, type Kind } from "../../shared/kinds.ts";
import { daysInMonth, todayInJapan, toYmd, weekdayOf } from "../../shared/schedule.ts";
import { html, safeHref, type SafeHtml } from "../html.ts";
import { formatDate, formatMonth, t, weekdayNames } from "../i18n.ts";
import { icon } from "../icons.ts";
import {
  addMyDate,
  deleteMyDate,
  kindLabel,
  kindsOnDate,
  myDates,
  rotateCalendarUrl,
  showToast,
  state,
} from "../store.ts";
import { on, ui } from "../ui.ts";
import { btnPrimary, btnSecondary, card, cardTitle, inputCls, kindBadge, kindDot } from "./parts.ts";
import { notify } from "../store.ts";

function currentMonth(): { y: number; m: number } {
  const base = ui.calendarMonth || todayInJapan().slice(0, 7);
  const [y, m] = base.split("-").map(Number);
  return { y: y!, m: m! };
}

function shiftMonth(delta: number): void {
  const { y, m } = currentMonth();
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  ui.calendarMonth = d.toISOString().slice(0, 7);
  ui.selectedDate = "";
}

const order = (k: string) => KINDS.indexOf(k as Kind);

/** 収集日データの対象期間外か（期間がない自治体は false） */
function outOfPeriod(date: string): boolean {
  const m = state.muni;
  if (!m?.districts.length) return false;
  return (!!m.validFrom && date < m.validFrom) || (!!m.validTo && date > m.validTo);
}

/** 表示中の月に、対象期間外の日が含まれていればお知らせを出す */
function periodNotice(): SafeHtml | "" {
  const m = state.muni;
  const { y, m: mon } = currentMonth();
  if (!m?.validFrom || !m.validTo) return "";
  if (!outOfPeriod(toYmd(y, mon, 1)) && !outOfPeriod(toYmd(y, mon, daysInMonth(y, mon)))) return "";
  return html`<p class="flex gap-2 rounded-lg bg-amber-50 text-amber-800 text-sm p-3 mb-2" role="note">
    ${icon("alert", "w-5 h-5 shrink-0")}
    <span>${t("calendar.outOfPeriod", { from: formatDate(m.validFrom, { year: true }), to: formatDate(m.validTo, { year: true }) })}
      ${m.officialUrl ? html` <a class="underline" href="${safeHref(m.officialUrl)}" target="_blank" rel="noopener">${t("home.officialPage")}</a>` : ""}</span>
  </p>`;
}

function monthGrid(): SafeHtml {
  const { y, m } = currentMonth();
  const today = todayInJapan();
  const first = toYmd(y, m, 1);
  const lead = weekdayOf(first);
  const total = daysInMonth(y, m);
  const cells: SafeHtml[] = [];
  for (let i = 0; i < lead; i++) cells.push(html`<div></div>`);
  for (let d = 1; d <= total; d++) {
    const date = toYmd(y, m, d);
    const kinds = kindsOnDate(date).sort((a, b) => order(a) - order(b));
    const wd = weekdayOf(date);
    const isToday = date === today;
    const isSel = date === ui.selectedDate;
    const numCls = isToday
      ? "bg-brand text-white"
      : wd === 0
        ? "text-red-500"
        : wd === 6
          ? "text-blue-500"
          : "text-gray-700";
    cells.push(html`<button
      class="flex flex-col items-center gap-1 rounded-lg py-1.5 min-h-14 ${isSel ? "ring-2 ring-brand bg-brand-light" : "hover:bg-gray-50"}"
      data-on-click="calendar.select" data-date="${date}" aria-label="${formatDate(date)} ${kinds.map(kindLabel).join("、")}">
      <span class="w-7 h-7 grid place-items-center rounded-full text-sm font-bold ${numCls}">${d}</span>
      <span class="flex flex-wrap justify-center gap-0.5 max-w-10">${kinds.slice(0, 4).map(kindDot)}</span>
    </button>`);
  }
  const names = weekdayNames();
  return html`<div class="grid grid-cols-7 gap-0.5 text-center">
    ${names.map(
      (n, i) => html`<div class="text-xs font-bold py-1 ${i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-gray-400"}">${n}</div>`,
    )}
    ${cells}
  </div>`;
}

function dayDetail(): SafeHtml | "" {
  const date = ui.selectedDate;
  if (!date) return "";
  const kinds = kindsOnDate(date).sort((a, b) => order(a) - order(b));
  const mine = myDates().filter((d) => d.date === date);
  const mineKinds = new Set(mine.map((d) => d.kind));
  return card(html`
    ${cardTitle(formatDate(date, { year: true }))}
    ${kinds.length
      ? html`<ul class="space-y-2">
          ${kinds.map(
            (k) => html`<li class="flex items-center justify-between gap-2">
              ${kindBadge(k)}
              ${mineKinds.has(k)
                ? html`<button class="inline-flex items-center gap-1 text-sm text-red-600 px-2 py-1 rounded-lg hover:bg-red-50"
                    data-on-click="calendar.removeDate" data-date="${date}" data-kind="${k}">
                    ${icon("trash", "w-4 h-4")}${t("calendar.remove")}
                  </button>`
                : ""}
            </li>`,
          )}
        </ul>`
      : html`<p class="text-gray-400">${t(outOfPeriod(date) ? "calendar.noData" : "calendar.noCollection")}</p>`}
    <form class="mt-4 flex gap-2" data-on-submit="calendar.addDate" data-date="${date}">
      <label class="sr-only" for="add-kind">${t("calendar.addDate")}</label>
      <select id="add-kind" name="kind" class="${inputCls} flex-1">
        ${KINDS.filter((k) => !kinds.includes(k)).map((k) => html`<option value="${k}">${kindLabel(k)}</option>`)}
      </select>
      <button class="${btnSecondary} shrink-0 py-2!">${icon("plus", "w-4 h-4")}${t("calendar.add")}</button>
    </form>
    <p class="text-xs text-gray-400 mt-1">${t("calendar.addDate")}</p>
  `);
}

function legend(): SafeHtml {
  const kinds = state.muni?.categories.map((c) => c.kind).filter((k) => SCHEDULED_KINDS.includes(k)) ?? [];
  if (!kinds.length) return html``;
  return card(html`${cardTitle(t("calendar.legend"))}
    <div class="flex flex-wrap gap-2">${kinds.map((k) => kindBadge(k, "sm"))}</div>`);
}

function subscribeCard(): SafeHtml {
  const user = state.user;
  if (!user) {
    return card(html`${cardTitle(t("calendar.subscribe"))}
      <p class="text-sm text-gray-600">${t("calendar.subscribeHint")}</p>
      <p class="text-sm text-gray-400 mt-2">${t("calendar.subscribeLogin")}</p>`);
  }
  const webcal = user.calendarUrl.replace(/^https?:/, "webcal:");
  return card(html`${cardTitle(t("calendar.subscribe"))}
    <p class="text-sm text-gray-600 mb-3">${t("calendar.subscribeHint")}</p>
    <div class="grid gap-2">
      <a class="${btnPrimary}" href="${safeHref(webcal)}">${icon("calendar")}${t("calendar.openApp")}</a>
      <button class="${btnSecondary}" data-on-click="calendar.copy">${icon("copy")}${t("calendar.copyUrl")}</button>
      <button class="text-xs text-gray-400 underline justify-self-start" data-on-click="calendar.rotate">${t("calendar.rotate")}</button>
    </div>`);
}

export function calendarView(): SafeHtml {
  const { y, m } = currentMonth();
  return html`<div class="space-y-4">
    ${card(html`
      <div class="flex items-center justify-between mb-2">
        <button class="p-2 rounded-full hover:bg-gray-100" data-on-click="calendar.prev" aria-label="${t("calendar.prev")}">${icon("left")}</button>
        <div class="text-center">
          <h2 class="text-lg font-bold">${formatMonth(y, m)}</h2>
          <button class="text-xs text-brand" data-on-click="calendar.today">${t("calendar.thisMonth")}</button>
        </div>
        <button class="p-2 rounded-full hover:bg-gray-100" data-on-click="calendar.next" aria-label="${t("calendar.next")}">${icon("right")}</button>
      </div>
      ${periodNotice()}
      ${monthGrid()}
    `)}
    ${dayDetail()} ${legend()} ${subscribeCard()}
  </div>`;
}

on("calendar.prev", () => {
  shiftMonth(-1);
  notify();
});
on("calendar.next", () => {
  shiftMonth(1);
  notify();
});
on("calendar.today", () => {
  ui.calendarMonth = "";
  ui.selectedDate = todayInJapan();
  notify();
});
on("calendar.select", (el) => {
  const date = el.dataset.date ?? "";
  ui.selectedDate = ui.selectedDate === date ? "" : date;
  notify();
});
on("calendar.addDate", async (el) => {
  const form = el as HTMLFormElement;
  const kind = new FormData(form).get("kind");
  const date = form.dataset.date ?? "";
  if (typeof kind !== "string" || !isKind(kind) || !date) return;
  await addMyDate({ date, kind });
});
on("calendar.removeDate", async (el) => {
  const { date, kind } = el.dataset;
  if (!date || !kind || !isKind(kind)) return;
  await deleteMyDate({ date, kind });
});
on("calendar.copy", async () => {
  if (!state.user) return;
  await navigator.clipboard.writeText(state.user.calendarUrl);
  showToast(t("calendar.copied"));
});
on("calendar.rotate", async () => {
  if (!confirm(t("calendar.rotateConfirm"))) return;
  await rotateCalendarUrl();
});
