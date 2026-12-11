// ── アプリの起動と画面の切りかえ ───────────────────────────────────────────

import "./style.css";
import { html, mount, type SafeHtml } from "./html.ts";
import { t, useLang } from "./i18n.ts";
import { icon, type UiIcon } from "./icons.ts";
import { currentDistrict, ensureLanguage, init, languageFailed, muniName, settings, state, subscribe } from "./store.ts";
import { back, on, parseRoute, setupEvents, ui, type Route } from "./ui.ts";
import { calendarView } from "./views/calendar.ts";
import { homeView, searchView } from "./views/home.ts";
import { itemView, myItemView } from "./views/item.ts";
import { regionView, setRegionDone } from "./views/region.ts";
import { scanAfterRender, scanView } from "./views/scan.ts";
import { settingsView } from "./views/settings.ts";
import { welcomeAfterLogin, welcomeView } from "./views/welcome.ts";

const root = document.getElementById("app")!;

const NAV: Array<{ route: Route["name"]; href: string; icon: UiIcon; label: "nav.home" | "nav.scan" | "nav.calendar" | "nav.settings" }> = [
  { route: "home", href: "#/", icon: "home", label: "nav.home" },
  { route: "scan", href: "#/scan", icon: "camera", label: "nav.scan" },
  { route: "calendar", href: "#/calendar", icon: "calendar", label: "nav.calendar" },
  { route: "settings", href: "#/settings", icon: "settings", label: "nav.settings" },
];

// 画面の骨組み（ヘッダーの検索欄は描き直さない → 入力中の文字やカーソルが消えない）
mount(
  root,
  html`
    <header id="app-header" class="sticky top-0 z-30 bg-brand text-white shadow-sm">
      <div class="max-w-lg mx-auto px-4 pt-3 pb-2 flex items-center justify-between gap-2">
        <a href="#/" class="flex items-center gap-2 min-w-0" data-on-click="search.reset">
          <img src="/icons/icon.svg" alt="" class="w-8 h-8 rounded-lg ring-1 ring-white/40" />
          <h1 id="app-title" class="font-bold text-lg truncate"></h1>
        </a>
        <a id="region-chip" href="#/region" class="shrink-0 inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1 text-sm max-w-[55%]"></a>
      </div>
      <div class="max-w-lg mx-auto px-4 pb-3">
        <div class="flex items-center bg-white rounded-2xl px-3 py-2.5 gap-2 shadow-sm focus-within:ring-2 focus-within:ring-white/70">
          ${icon("search", "w-5 h-5 text-gray-400 shrink-0")}
          <input id="search-input" type="search" inputmode="search" autocomplete="off" enterkeyhint="search"
            class="flex-1 bg-transparent text-gray-800 text-base placeholder-gray-400 min-w-0 outline-none"
            data-on-input="search.input" />
          <button id="search-clear" class="hidden text-gray-400 hover:text-gray-600 p-1" data-on-click="search.reset">
            ${icon("close", "w-5 h-5")}
          </button>
        </div>
      </div>
    </header>
    <main id="view" class="max-w-lg mx-auto px-4 pt-4 pb-28"></main>
    <nav id="app-nav" class="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-gray-200 pb-[env(safe-area-inset-bottom)]">
      <div id="nav-items" class="max-w-lg mx-auto grid grid-cols-4"></div>
    </nav>
    <div id="toast" role="status" aria-live="polite" class="fixed inset-x-0 bottom-24 z-40 flex justify-center px-4 pointer-events-none"></div>
  `,
);

const header = document.getElementById("app-header")!;
const nav = document.getElementById("app-nav")!;
const navItems = document.getElementById("nav-items")!;
const view = document.getElementById("view")!;
const toast = document.getElementById("toast")!;
const searchInput = document.getElementById("search-input") as HTMLInputElement;
const searchClear = document.getElementById("search-clear")!;
const titleEl = document.getElementById("app-title")!;
const regionChip = document.getElementById("region-chip")!;

function viewFor(route: Route): SafeHtml {
  if (route.name !== "welcome" && ui.query.trim()) return searchView(ui.query);
  if (state.loading && !state.items.length) {
    return html`<p class="text-center text-gray-400 py-12">${t("loading")}</p>`;
  }
  switch (route.name) {
    case "home":
      return homeView();
    case "item":
      return itemView(route.id);
    case "mine":
      return myItemView(route.id);
    case "scan":
      return scanView();
    case "calendar":
      return calendarView();
    case "settings":
      return settingsView();
    case "region":
      setRegionDone(() => back("#/settings"));
      return regionView();
    case "welcome":
      return welcomeView();
  }
}

function render(): void {
  // 選んだ言語がまだ読み込めていなければ、読み込みが終わってから描き直す（それまでは今の言語）
  const lang = settings().lang;
  if (!useLang(lang) && !languageFailed(lang)) void ensureLanguage(lang);
  const route = parseRoute();

  // はじめて使うときは、ようこそ画面へ
  if (!state.loading && !state.local.onboarded && route.name !== "welcome") {
    history.replaceState(null, "", "#/welcome");
    render();
    return;
  }
  // ログインが終わったら、ようこそ画面を閉じる（画面の切りかえは finish の中で済んでいる）
  if (route.name === "welcome" && welcomeAfterLogin()) return;

  const isWelcome = route.name === "welcome";
  header.hidden = isWelcome;
  nav.hidden = isWelcome;
  view.className = isWelcome ? "" : "max-w-lg mx-auto px-4 pt-4 pb-28";
  document.title = t("app.title");

  // ヘッダー
  titleEl.textContent = t("app.title");
  searchInput.placeholder = t("search.placeholder");
  searchInput.setAttribute("aria-label", t("search.label"));
  searchClear.setAttribute("aria-label", t("search.clear"));
  searchClear.classList.toggle("hidden", !ui.query);
  const m = state.muni;
  const d = currentDistrict();
  mount(
    regionChip,
    html`${icon("location", "w-4 h-4 shrink-0")}<span class="truncate">${m ? `${muniName(m)}${d ? ` ${d.name}` : ""}` : t("settings.notSet")}</span>`,
  );

  // 本体
  mount(view, viewFor(route));
  scanAfterRender(route);

  // 下のメニュー
  const active = route.name === "item" || route.name === "mine" ? "home" : route.name;
  mount(
    navItems,
    html`${NAV.map(
      (n) => html`<a href="${n.href}" data-on-click="search.reset"
        class="flex flex-col items-center gap-0.5 py-2 text-xs font-bold border-t-2 ${n.route === active && !ui.query ? "border-brand text-brand" : "border-transparent text-gray-400"}"
        ${n.route === active ? html`aria-current="page"` : ""}>
        ${icon(n.icon, "w-6 h-6")}<span>${t(n.label)}</span>
      </a>`,
    )}`,
  );

  mount(
    toast,
    state.toast
      ? html`<div class="rounded-full bg-gray-900/90 text-white text-sm px-4 py-2 shadow-lg">${state.toast}</div>`
      : html``,
  );

}

// ── 検索欄 ──
on("search.input", () => {
  ui.query = searchInput.value;
  searchClear.classList.toggle("hidden", !ui.query);
  const route = parseRoute();
  mount(view, viewFor(route));
  scanAfterRender(route);
  window.scrollTo(0, 0);
});
on("search.reset", () => {
  if (!ui.query) return;
  ui.query = "";
  searchInput.value = "";
  render();
});

setupEvents(document.body);
subscribe(render);
window.addEventListener("popstate", render);
window.addEventListener("hashchange", render);
render();
void init();

// オフラインでも開けるように（本番だけ）
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((e: unknown) => console.warn("SW", e));
  });
}
