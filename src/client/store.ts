// ── アプリの状態 ──────────────────────────────────────────────────────────
// ・ログインしていないとき：設定・自分で追加したデータは端末（localStorage）に保存
// ・ログインしているとき　：サーバー（D1）に保存。設定だけは端末にも写しを置く（オフライン用）
// 画面は state を読んで描くだけにし、変更は必ずこのファイルの関数を通す。

import type {
  AppConfig,
  Contacts,
  Lang,
  MeData,
  MunicipalityDetail,
  MunicipalitySummary,
  UserDateEntry,
  UserItem,
  UserSettings,
  WasteItem,
} from "../shared/api.ts";
import { isLang } from "../shared/api.ts";
import { GENERIC_LABEL_JA, isKind, type Kind } from "../shared/kinds.ts";
import { addDays, kindsOn, todayInJapan } from "../shared/schedule.ts";
import { api, setDataVersion, ApiError } from "./api.ts";
import { hasContent, isJapanese, loadDictionary, setContent, t, tc, useLang } from "./i18n.ts";

const STORAGE_KEY = "gomi:v2";

interface LocalData {
  v: 2;
  onboarded: boolean;
  lang: Lang;
  municipalityCode: string | null;
  districtId: string | null;
  items: UserItem[];
  dates: UserDateEntry[];
  contacts: Contacts;
  recent: string[];
}

const EMPTY_CONTACTS: Contacts = { phone: "", url: "", memo: "" };

function detectLang(): Lang {
  for (const l of navigator.languages ?? [navigator.language]) {
    const lower = l.toLowerCase();
    if (lower.startsWith("ja")) return "ja";
    if (lower.startsWith("zh")) return "zh-CN";
    const base = lower.split("-")[0];
    if (isLang(base)) return base;
  }
  return "ja";
}

function loadLocal(): LocalData {
  const fallback: LocalData = {
    v: 2,
    onboarded: false,
    lang: detectLang(),
    municipalityCode: null,
    districtId: null,
    items: [],
    dates: [],
    contacts: { ...EMPTY_CONTACTS },
    recent: [],
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const d = JSON.parse(raw) as Partial<LocalData>;
    return {
      ...fallback,
      onboarded: d.onboarded === true,
      lang: isLang(d.lang) ? d.lang : fallback.lang,
      municipalityCode: typeof d.municipalityCode === "string" ? d.municipalityCode : null,
      districtId: typeof d.districtId === "string" ? d.districtId : null,
      items: Array.isArray(d.items) ? d.items.filter((i) => i && typeof i.name === "string" && isKind(i.kind)) : [],
      dates: Array.isArray(d.dates) ? d.dates.filter((x) => x && typeof x.date === "string" && isKind(x.kind)) : [],
      contacts: { ...EMPTY_CONTACTS, ...(d.contacts ?? {}) },
      recent: Array.isArray(d.recent) ? d.recent.filter((x) => typeof x === "string").slice(0, 10) : [],
    };
  } catch {
    return fallback;
  }
}

export const state = {
  config: null as AppConfig | null,
  local: loadLocal(),
  user: null as MeData | null,
  municipalities: [] as MunicipalitySummary[],
  muni: null as MunicipalityDetail | null,
  items: [] as WasteItem[],
  loading: true,
  /** 画面下に一時的に出すお知らせ */
  toast: null as string | null,
};

// ── 変更を画面に知らせる仕組み ──
const listeners = new Set<() => void>();
export function subscribe(fn: () => void): void {
  listeners.add(fn);
}
export function notify(): void {
  for (const fn of listeners) fn();
}

function saveLocal(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.local));
  } catch {
    // 容量オーバーなどは無視（次回も動くようにする）
  }
}

let toastTimer: number | undefined;
export function showToast(message: string): void {
  state.toast = message;
  notify();
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    state.toast = null;
    notify();
  }, 3000);
}

// ── 読み取り用 ──
export function settings(): UserSettings {
  if (state.user) return state.user.settings;
  return { lang: state.local.lang, municipalityCode: state.local.municipalityCode, districtId: state.local.districtId };
}
export const myItems = (): UserItem[] => state.user?.items ?? state.local.items;
export const myDates = (): UserDateEntry[] => state.user?.dates ?? state.local.dates;
export const myContacts = (): Contacts => state.user?.contacts ?? state.local.contacts;
export const isLoggedIn = (): boolean => state.user !== null;

export function currentDistrict() {
  const s = settings();
  return state.muni?.districts.find((d) => d.id === s.districtId) ?? null;
}

/** 種類の名前（自治体での呼び名。なければ共通の名前） */
/** 種類の名前。日本語では自治体での呼び名（例: 燃やせるごみ）、ほかの言語では共通の訳 */
export function kindLabel(kind: string): string {
  const k = (state.muni?.kindMap[kind as Kind] ?? kind) as Kind;
  if (!isKind(k)) return kind;
  if (isJapanese()) return kindOfficialLabel(k);
  return t(`kind.${k}`);
}
/** 自治体での日本語の呼び名（ほかの言語のときに、袋やごみ置き場の表示と見比べられるように添える） */
export function kindOfficialLabel(kind: string): string {
  const k = (state.muni?.kindMap[kind as Kind] ?? kind) as Kind;
  return state.muni?.categories.find((c) => c.kind === k)?.label ?? (isKind(k) ? GENERIC_LABEL_JA[k] : kind);
}
export function kindNote(kind: string): string | null {
  const k = (state.muni?.kindMap[kind as Kind] ?? kind) as Kind;
  const note = state.muni?.categories.find((c) => c.kind === k)?.note;
  return note ? tc(note) : null;
}
/** 市区町村名（日本語以外では英語の名前） */
export function muniName(m: MunicipalitySummary): string {
  return isJapanese() || settings().lang === "ja-easy" ? m.name : m.en;
}
/** 自治体の区分に合わせた種類（例: 目黒区の metal → unburnable） */
export function resolveKind(kind: Kind): Kind {
  return state.muni?.kindMap[kind] ?? kind;
}

/** 自治体データの有効期間内か（例: 宮崎市は令和8年度） */
export function inValidPeriod(date: string): boolean {
  const m = state.muni;
  if (!m) return false;
  return (!m.validFrom || date >= m.validFrom) && (!m.validTo || date <= m.validTo);
}

/** その日に出せる種類（自治体のルール＋自分で追加した日） */
export function kindsOnDate(date: string): Kind[] {
  const d = currentDistrict();
  const valid = d !== null && inValidPeriod(date);
  const kinds = kindsOn(date, valid ? d.rules : [], valid ? d.exceptions : [], myDates());
  return kinds.filter(isKind);
}

/** 種類ごとの次の収集日（今日を含む） */
export function nextDates(from = todayInJapan(), horizon = 62): Array<{ kind: Kind; date: string }> {
  const found = new Map<Kind, string>();
  for (let i = 0; i <= horizon; i++) {
    const date = addDays(from, i);
    for (const k of kindsOnDate(date)) if (!found.has(k)) found.set(k, date);
  }
  return [...found.entries()].map(([kind, date]) => ({ kind, date }));
}

// ── 言語 ──
const languageLoads = new Map<Lang, Promise<void>>();
/** 読み込めなかった言語（描き直しのたびに読み込み直さないように。言語を選び直したときだけ再挑戦） */
const failedLanguages = new Set<Lang>();
export function languageFailed(lang: Lang): boolean {
  return failedLanguages.has(lang);
}

/** 画面の言葉と、データの文の翻訳を読み込んでから、その言語に切り替える */
export function ensureLanguage(lang: Lang): Promise<void> {
  if (useLang(lang) && hasContent(lang)) return Promise.resolve();
  let p = languageLoads.get(lang);
  if (!p) {
    p = (async () => {
      const [ok] = await Promise.all([
        loadDictionary(lang),
        hasContent(lang)
          ? Promise.resolve()
          : api
              .translations(lang)
              .then(setContent)
              .catch((e: unknown) => console.warn("translations", lang, e)), // 訳がなければ日本語で表示する
      ]);
      if (ok) failedLanguages.delete(lang);
      else {
        failedLanguages.add(lang);
        showToast(t("error.offline"));
      }
    })().finally(() => languageLoads.delete(lang));
    languageLoads.set(lang, p);
  }
  return p.then(() => {
    useLang(settings().lang);
    notify();
  });
}

// ── 読み込み ──
async function loadMunicipalityData(code: string | null): Promise<void> {
  const [detail, items] = await Promise.all([
    code ? api.municipality(code).then((r) => r.municipality) : Promise.resolve(null),
    api.items(code),
  ]);
  state.muni = detail;
  state.items = items.items;
}

export async function init(): Promise<void> {
  state.loading = true;
  notify();
  try {
    // 先に設定（データの版）を受け取ってから、版付きの URL でデータを読む
    const config = await api.config();
    setDataVersion(config.dataVersion);
    const [me, munis] = await Promise.all([api.me(), api.municipalities()]);
    state.config = config;
    state.user = me.user;
    state.municipalities = munis.municipalities;
    if (state.user) mirrorSettings(state.user.settings);
    await Promise.all([loadMunicipalityData(settings().municipalityCode), ensureLanguage(settings().lang)]);
  } catch (e) {
    console.error(e);
    if (e instanceof ApiError && e.status === 0) showToast(t("error.offline"));
  } finally {
    state.loading = false;
    notify();
  }
}

function mirrorSettings(s: UserSettings): void {
  state.local.lang = s.lang;
  state.local.municipalityCode = s.municipalityCode;
  state.local.districtId = s.districtId;
  if (s.municipalityCode) state.local.onboarded = true;
  saveLocal();
}

// ── 設定の変更 ──
export async function updateSettings(patch: Partial<UserSettings>): Promise<void> {
  const before = settings();
  const next: UserSettings = { ...before, ...patch };
  if (patch.municipalityCode !== undefined && patch.municipalityCode !== before.municipalityCode && patch.districtId === undefined) {
    next.districtId = null;
  }
  if (state.user) {
    const res = await api.saveSettings(next);
    state.user.settings = res.settings;
  }
  mirrorSettings(next);
  await Promise.all([
    next.municipalityCode !== before.municipalityCode ? loadMunicipalityData(next.municipalityCode) : null,
    next.lang !== before.lang ? (failedLanguages.delete(next.lang), ensureLanguage(next.lang)) : null,
  ]);
  notify();
}

export function finishOnboarding(): void {
  state.local.onboarded = true;
  saveLocal();
  notify();
}

export function rememberRecent(itemId: string): void {
  state.local.recent = [itemId, ...state.local.recent.filter((x) => x !== itemId)].slice(0, 10);
  saveLocal();
}

// ── 自分で追加したゴミ・収集日・連絡先 ──
export async function addMyItem(it: Omit<UserItem, "id">): Promise<void> {
  if (state.user) {
    const res = await api.addItem(it);
    state.user.items.push(res.item);
  } else {
    state.local.items.push({ id: crypto.randomUUID(), ...it });
    saveLocal();
  }
  notify();
}

export async function deleteMyItem(id: string): Promise<void> {
  if (state.user) {
    await api.deleteItem(id);
    state.user.items = state.user.items.filter((i) => i.id !== id);
  } else {
    state.local.items = state.local.items.filter((i) => i.id !== id);
    saveLocal();
  }
  notify();
}

export async function addMyDate(d: UserDateEntry): Promise<void> {
  const list = myDates();
  if (list.some((x) => x.date === d.date && x.kind === d.kind)) return;
  if (state.user) {
    await api.addDate(d);
    state.user.dates.push(d);
  } else {
    state.local.dates.push(d);
    saveLocal();
  }
  notify();
}

export async function deleteMyDate(d: UserDateEntry): Promise<void> {
  const keep = (x: UserDateEntry) => !(x.date === d.date && x.kind === d.kind);
  if (state.user) {
    await api.deleteDate(d);
    state.user.dates = state.user.dates.filter(keep);
  } else {
    state.local.dates = state.local.dates.filter(keep);
    saveLocal();
  }
  notify();
}

export async function saveMyContacts(ct: Contacts): Promise<void> {
  if (state.user) {
    const res = await api.saveContacts(ct);
    state.user.contacts = res.contacts;
  } else {
    state.local.contacts = ct;
    saveLocal();
  }
  notify();
}

// ── ログイン・ログアウト ──
/** ログインした直後：端末に保存していたデータをアカウントへ移す */
async function afterLogin(user: MeData | null): Promise<void> {
  if (!user) return;
  state.user = user;
  const local = state.local;
  const hasGuestData = local.items.length || local.dates.length || local.contacts.phone || local.contacts.url || local.contacts.memo;
  if (hasGuestData || (local.municipalityCode && !user.settings.municipalityCode)) {
    const res = await api.importGuest({
      settings: { lang: local.lang, municipalityCode: local.municipalityCode, districtId: local.districtId },
      items: local.items.map(({ name, kind, notes }) => ({ name, kind, notes })),
      dates: local.dates,
      contacts: local.contacts,
    });
    if (res.user) state.user = res.user;
    local.items = [];
    local.dates = [];
    local.contacts = { ...EMPTY_CONTACTS };
  }
  const before = local.municipalityCode;
  mirrorSettings(state.user.settings);
  if (state.user.settings.municipalityCode !== before) await loadMunicipalityData(state.user.settings.municipalityCode);
  notify();
}

/** 新規登録。復旧コード（1回だけ表示する）を返す */
export async function register(email: string, password: string): Promise<string | null> {
  const res = await api.register(email, password);
  await afterLogin(res.user);
  return res.recoveryCode ?? null;
}

export async function login(email: string, password: string): Promise<void> {
  await afterLogin((await api.login(email, password)).user);
}

/** 復旧コードでパスワードを再設定。新しい復旧コードを返す */
export async function resetPassword(email: string, recoveryCode: string, password: string): Promise<string | null> {
  const res = await api.resetPassword(email, recoveryCode, password);
  await afterLogin(res.user);
  return res.recoveryCode ?? null;
}

export async function logout(): Promise<void> {
  await api.logout();
  state.user = null;
  notify();
}

export async function deleteAccount(): Promise<void> {
  await api.deleteAccount();
  state.user = null;
  notify();
}

export async function rotateCalendarUrl(): Promise<void> {
  if (!state.user) return;
  const res = await api.rotateCalendar();
  state.user.calendarUrl = res.calendarUrl;
  notify();
}
