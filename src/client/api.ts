// ── サーバーAPIの呼び出し ────────────────────────────────────────────────

import type {
  AppConfig,
  AuthResponse,
  Contacts,
  GuestData,
  ItemsResponse,
  Lang,
  TranslationsResponse,
  MeResponse,
  MunicipalityDetail,
  MunicipalitySummary,
  UserDateEntry,
  UserItem,
  UserSettings,
  ClassifyResponse,
} from "../shared/api.ts";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "offline");
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(res.status, data.error ?? "error");
  return data as T;
}

// データの版（/config で受け取る）。URL に付けて、データを更新したら古いキャッシュを使わないようにする
let dataVersion = "";
export function setDataVersion(v: string): void {
  dataVersion = v;
}
function versioned(path: string): string {
  if (!dataVersion) return path;
  return `${path}${path.includes("?") ? "&" : "?"}v=${encodeURIComponent(dataVersion)}`;
}

export const api = {
  config: () => request<AppConfig>("GET", "/config"),
  municipalities: () => request<{ municipalities: MunicipalitySummary[] }>("GET", versioned("/municipalities")),
  municipality: (code: string) =>
    request<{ municipality: MunicipalityDetail }>("GET", versioned(`/municipalities/${code}`)),
  translations: (lang: Lang) => request<TranslationsResponse>("GET", versioned(`/translations/${lang}`)),
  items: (code: string | null) => request<ItemsResponse>("GET", versioned(code ? `/items?muni=${code}` : "/items")),
  /** 写真（640px ほどの JPEG の data URL）から品目の候補を出す */
  classify: (image: string) => request<ClassifyResponse>("POST", "/classify", { image }),

  me: () => request<MeResponse>("GET", "/me"),
  register: (email: string, password: string) => request<AuthResponse>("POST", "/auth/register", { email, password }),
  login: (email: string, password: string) => request<AuthResponse>("POST", "/auth/login", { email, password }),
  resetPassword: (email: string, recoveryCode: string, password: string) =>
    request<AuthResponse>("POST", "/auth/reset", { email, recoveryCode, password }),
  regenerateRecovery: (password: string) => request<{ recoveryCode: string }>("POST", "/auth/recovery", { password }),
  logout: () => request<void>("POST", "/auth/logout", {}),

  saveSettings: (s: Partial<UserSettings>) => request<{ settings: UserSettings }>("PUT", "/me/settings", s),
  importGuest: (g: GuestData) => request<MeResponse>("POST", "/me/import", g),
  addItem: (it: Omit<UserItem, "id">) => request<{ item: UserItem }>("POST", "/me/items", it),
  deleteItem: (id: string) => request<void>("DELETE", `/me/items/${encodeURIComponent(id)}`),
  addDate: (d: UserDateEntry) => request<{ date: UserDateEntry }>("POST", "/me/dates", d),
  deleteDate: (d: UserDateEntry) =>
    request<void>("DELETE", `/me/dates/${encodeURIComponent(d.date)}/${encodeURIComponent(d.kind)}`),
  saveContacts: (ct: Contacts) => request<{ contacts: Contacts }>("PUT", "/me/contacts", ct),
  rotateCalendar: () => request<{ calendarUrl: string }>("POST", "/me/calendar/rotate", {}),
  deleteAccount: () => request<void>("DELETE", "/me"),
};
