// ── ログイン・新規登録・パスワードの再設定 ─────────────────────────────────────
// メールは送らないので、パスワードを忘れたときは登録時に表示する「復旧コード」で再設定する。

import { ApiError, api } from "../api.ts";
import { html, type SafeHtml } from "../html.ts";
import { t } from "../i18n.ts";
import { icon } from "../icons.ts";
import { login, notify, register, resetPassword, showToast, state } from "../store.ts";
import { on, reportError } from "../ui.ts";
import { btnPrimary, btnSecondary, inputCls } from "./parts.ts";

type Mode = "login" | "register" | "reset";

const authUi = {
  mode: "login" as Mode,
  busy: false,
  /** 登録・再設定の直後に1回だけ表示する復旧コード */
  recoveryCode: null as string | null,
  /** 登録の通信中（ようこそ画面が復旧コードを出す前に閉じないように） */
  awaitingCode: false,
  showRegen: false,
  /** 入力中のメールアドレス（失敗・タブ切り替えで画面を描き直しても消えないように。保存はしない） */
  email: "",
};

/** 復旧コードの表示が終わっていない（ようこそ画面を閉じない） */
export function hasPendingRecovery(): boolean {
  return authUi.awaitingCode || authUi.recoveryCode !== null;
}

let afterRecoveryDone: (() => void) | null = null;
/** 復旧コードを「保存しました」と閉じたあとの処理（ようこそ画面で使う） */
export function onRecoveryDone(fn: (() => void) | null): void {
  afterRecoveryDone = fn;
}

const min = () => state.config?.passwordMin ?? 8;

function errorText(e: unknown): string | null {
  if (!(e instanceof ApiError)) return null;
  if (e.status === 429) return t("error.tooMany");
  switch (e.code) {
    case "invalid_email":
      return t("auth.err.invalid_email");
    case "password_too_short":
      return t("auth.err.password_too_short", { min: min() });
    case "password_too_long":
      return t("auth.err.password_too_long");
    case "email_taken":
      return t("auth.err.email_taken");
    case "invalid_login":
      return t("auth.err.invalid_login");
    case "invalid_recovery":
      return t("auth.err.invalid_recovery");
    case "login_not_configured":
      return t("auth.err.login_not_configured");
    default:
      return null;
  }
}

function field(label: string, input: SafeHtml, hint = ""): SafeHtml {
  return html`<label class="block">
    <span class="text-sm font-bold text-gray-600">${label}</span>
    ${input}
    ${hint ? html`<span class="block text-xs text-gray-400 mt-1">${hint}</span>` : ""}
  </label>`;
}

function tabs(): SafeHtml {
  const tab = (mode: Mode, label: string) =>
    html`<button type="button" role="tab" aria-selected="${authUi.mode === mode ? "true" : "false"}"
      class="flex-1 rounded-lg py-2 text-sm font-bold ${authUi.mode === mode ? "bg-white shadow text-brand" : "text-gray-500"}"
      data-on-click="auth.mode" data-mode="${mode}">${label}</button>`;
  return html`<div class="flex gap-1 rounded-xl bg-gray-100 p-1 mb-3" role="tablist">
    ${tab("login", t("auth.login"))}${tab("register", t("auth.register"))}
  </div>`;
}

/** ログインしていないときのフォーム */
export function authForm(): SafeHtml {
  const mode = authUi.mode;
  const email = field(
    t("auth.email"),
    html`<input name="email" type="email" required maxlength="254" autocomplete="username" inputmode="email"
      value="${authUi.email}" data-on-input="auth.email" class="${inputCls} mt-1" />`,
  );
  const pwLabel = mode === "reset" ? t("auth.newPassword") : t("auth.password");
  const pw = field(
    pwLabel,
    html`<input name="password" type="password" required minlength="${mode === "login" ? 1 : min()}" maxlength="128"
      autocomplete="${mode === "login" ? "current-password" : "new-password"}" class="${inputCls} mt-1" data-password />`,
    mode === "login" ? "" : t("auth.passwordHint", { min: min() }),
  );
  const code =
    mode === "reset"
      ? field(
          t("auth.recoveryCode"),
          html`<input name="recoveryCode" type="text" required maxlength="40" autocomplete="off" autocapitalize="characters"
            spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" class="${inputCls} mt-1 font-mono tracking-wider" />`,
        )
      : "";
  const submitLabel = mode === "login" ? t("auth.login") : mode === "register" ? t("auth.register") : t("auth.reset");
  return html`
    ${mode === "reset" ? html`<h3 class="font-bold mb-1">${t("auth.reset")}</h3><p class="text-sm text-gray-600 mb-3">${t("auth.resetNote")}</p>` : tabs()}
    ${mode === "register" ? html`<p class="text-xs text-gray-500 mb-3">${t("auth.registerNote")}</p>` : ""}
    <form class="space-y-3" data-on-submit="auth.submit" novalidate>
      ${email}${code}${pw}
      <label class="flex items-center gap-2 text-sm text-gray-600">
        <input type="checkbox" class="w-4 h-4" data-on-change="auth.showPassword" />${t("auth.showPassword")}
      </label>
      <button type="submit" class="${btnPrimary} w-full" ${authUi.busy ? "disabled" : ""}>${submitLabel}</button>
    </form>
    <div class="mt-3 text-center">
      ${mode === "reset"
        ? html`<button type="button" class="text-sm text-brand underline" data-on-click="auth.mode" data-mode="login">${t("auth.backToLogin")}</button>`
        : html`<button type="button" class="text-sm text-gray-500 underline" data-on-click="auth.mode" data-mode="reset">${t("auth.forgot")}</button>`}
    </div>`;
}

/** 登録・再設定の直後に表示する復旧コード */
export function recoveryPanel(): SafeHtml {
  const code = authUi.recoveryCode;
  if (!code) return html``;
  return html`<div class="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 my-3" role="alert">
    <p class="flex items-center gap-2 font-bold text-amber-900">${icon("alert")}${t("auth.recoveryTitle")}</p>
    <p class="text-sm text-amber-900 mt-1">${t("auth.recoveryText")}</p>
    <p class="mt-3 text-center font-mono text-xl font-bold tracking-wider bg-white rounded-lg py-3 select-all">${code}</p>
    <div class="flex gap-2 mt-3">
      <button type="button" class="${btnSecondary} flex-1 py-2! px-2! text-sm whitespace-nowrap" data-on-click="auth.copyRecovery">${icon("copy")}${t("auth.copy")}</button>
      <button type="button" class="${btnPrimary} flex-1 py-2! px-2! text-sm whitespace-nowrap" data-on-click="auth.recoveryDone">${icon("check")}${t("auth.recoverySaved")}</button>
    </div>
  </div>`;
}

/** ログイン中：復旧コードの作り直し */
export function recoveryRegenSection(): SafeHtml {
  if (authUi.recoveryCode) return recoveryPanel();
  if (!authUi.showRegen) {
    return html`<button type="button" class="text-sm text-gray-500 underline mt-3" data-on-click="auth.toggleRegen">${t("auth.recoveryRegen")}</button>`;
  }
  return html`<form class="mt-3 space-y-2 rounded-xl bg-gray-50 p-3" data-on-submit="auth.regenerate">
    <p class="text-sm text-gray-600">${t("auth.recoveryRegenNote")}</p>
    <input type="text" name="username" autocomplete="username" class="hidden" aria-hidden="true" tabindex="-1" />
    <input name="password" type="password" required maxlength="128" autocomplete="current-password" class="${inputCls}"
      aria-label="${t("auth.password")}" />
    <div class="flex gap-2">
      <button type="button" class="${btnSecondary} flex-1 py-2!" data-on-click="auth.toggleRegen">${t("auth.cancel")}</button>
      <button type="submit" class="${btnPrimary} flex-1 py-2!">${t("auth.recoveryRegenSubmit")}</button>
    </div>
  </form>`;
}

on("auth.mode", (el) => {
  const mode = el.dataset.mode as Mode | undefined;
  if (mode === "login" || mode === "register" || mode === "reset") {
    authUi.mode = mode;
    notify();
  }
});

on("auth.email", (el) => {
  authUi.email = (el as HTMLInputElement).value;
});

on("auth.showPassword", (el) => {
  const show = (el as HTMLInputElement).checked;
  el.closest("form")?.querySelectorAll<HTMLInputElement>("[data-password]").forEach((i) => (i.type = show ? "text" : "password"));
});

on("auth.submit", async (el) => {
  if (authUi.busy) return;
  const fd = new FormData(el as HTMLFormElement);
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const code = String(fd.get("recoveryCode") ?? "");
  const mode = authUi.mode;
  if (!email || !password || (mode === "reset" && !code)) {
    showToast(t("error.invalid"));
    return;
  }
  if (mode !== "login" && [...password].length < min()) {
    showToast(t("auth.err.password_too_short", { min: min() }));
    return;
  }
  authUi.busy = true;
  authUi.awaitingCode = mode !== "login";
  try {
    if (mode === "login") {
      await login(email, password);
      showToast(t("auth.loggedIn"));
    } else {
      const recovery = mode === "register" ? await register(email, password) : await resetPassword(email, code, password);
      authUi.recoveryCode = recovery;
      showToast(t(mode === "register" ? "auth.registered" : "auth.resetDone"));
    }
    authUi.mode = "login";
    authUi.email = "";
  } catch (e) {
    const msg = errorText(e);
    if (msg) showToast(msg);
    else reportError(e);
  } finally {
    authUi.busy = false;
    authUi.awaitingCode = false;
    notify();
  }
});

on("auth.copyRecovery", async () => {
  if (!authUi.recoveryCode) return;
  try {
    await navigator.clipboard.writeText(authUi.recoveryCode);
    showToast(t("auth.copied"));
  } catch {
    // コピーできない環境では、表示されたコードを選んで保存してもらう
  }
});

on("auth.recoveryDone", () => {
  authUi.recoveryCode = null;
  notify();
  afterRecoveryDone?.();
});

on("auth.toggleRegen", () => {
  authUi.showRegen = !authUi.showRegen;
  notify();
});

on("auth.regenerate", async (el) => {
  const password = String(new FormData(el as HTMLFormElement).get("password") ?? "");
  if (!password) return;
  try {
    const { recoveryCode } = await api.regenerateRecovery(password);
    authUi.recoveryCode = recoveryCode;
    authUi.showRegen = false;
  } catch (e) {
    const msg = errorText(e);
    if (msg) showToast(msg);
    else reportError(e);
  }
  notify();
});

/** ログアウト・アカウント削除のときに表示状態を戻す */
export function resetAuthUi(): void {
  authUi.mode = "login";
  authUi.email = "";
  authUi.recoveryCode = null;
  authUi.showRegen = false;
}
