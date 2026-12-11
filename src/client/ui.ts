// ── 画面の一時的な状態・画面遷移・イベント ───────────────────────────────────

import { showToast, notify } from "./store.ts";
import { ApiError } from "./api.ts";
import { t } from "./i18n.ts";

// ── 画面遷移（URLの # 以降で表す。戻るボタンが使える）──
export type Route =
  | { name: "home" }
  | { name: "item"; id: string }
  | { name: "mine"; id: string }
  | { name: "scan" }
  | { name: "calendar" }
  | { name: "settings" }
  | { name: "region" }
  | { name: "welcome" };

export function parseRoute(hash = location.hash): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  switch (parts[0]) {
    case "item":
      return parts[1] ? { name: "item", id: parts[1] } : { name: "home" };
    case "mine":
      return parts[1] ? { name: "mine", id: parts[1] } : { name: "home" };
    case "scan":
    case "calendar":
    case "settings":
    case "region":
    case "welcome":
      return { name: parts[0] };
    default:
      return { name: "home" };
  }
}

export function go(path: string, { replace = false } = {}): void {
  if (location.hash !== path) {
    if (replace) history.replaceState({ inApp: true }, "", path);
    else history.pushState({ inApp: true }, "", path);
  }
  window.scrollTo(0, 0);
  notify();
}

/** 前の画面に戻る（このアプリ内で移動してきたときだけ履歴を戻る。そうでなければ fallback へ） */
export function back(fallback = "#/"): void {
  if ((history.state as { inApp?: boolean } | null)?.inApp) history.back();
  else go(fallback, { replace: true });
}

// ── 画面ごとの一時的な状態 ──
export const ui = {
  query: "",
  calendarMonth: "", // "YYYY-MM"
  selectedDate: "",
  regionPref: "45",
  regionMuni: "" as string, // 地区を選んでいる途中の自治体
  townQuery: "",
  welcomeStep: 1,
  busy: false,
};

// ── イベント（data-on-click="名前" などを書いた要素に反応する）──
type Handler = (el: HTMLElement, ev: Event) => void | Promise<void>;
const handlers = new Map<string, Handler>();

export function on(name: string, fn: Handler): void {
  handlers.set(name, fn);
}

export function reportError(e: unknown): void {
  console.error(e);
  if (e instanceof ApiError && e.status === 0) showToast(t("error.offline"));
  else if (e instanceof ApiError && e.status === 400) showToast(t("error.invalid"));
  else showToast(t("error.generic"));
}

export function setupEvents(root: HTMLElement): void {
  for (const type of ["click", "change", "input", "submit", "keydown"] as const) {
    root.addEventListener(type, (ev) => {
      const attr = `data-on-${type}`;
      const el = (ev.target as Element | null)?.closest<HTMLElement>(`[${attr}]`);
      if (!el) return;
      const fn = handlers.get(el.getAttribute(attr)!);
      if (!fn) return;
      if (type === "submit") ev.preventDefault();
      Promise.resolve(fn(el, ev)).catch(reportError);
    });
  }
}
