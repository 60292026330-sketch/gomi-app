// ── はじめて使うときの案内（言語 → 地域 → ログイン）─────────────────────────────

import { isLang } from "../../shared/api.ts";
import { html, type SafeHtml } from "../html.ts";
import { t } from "../i18n.ts";
import { finishOnboarding, notify, state, updateSettings } from "../store.ts";
import { go, on, ui } from "../ui.ts";
import { btnPrimary, card } from "./parts.ts";
import { hasPendingRecovery, onRecoveryDone, recoveryPanel } from "./auth.ts";
import { regionPicker, setRegionDone } from "./region.ts";
import { accountSection, languageButtons } from "./settings.ts";

function steps(): SafeHtml {
  return html`<ol class="flex justify-center gap-2 mb-4" aria-hidden="true">
    ${[1, 2, 3].map((n) => html`<li class="h-1.5 w-10 rounded-full ${n <= ui.welcomeStep ? "bg-brand" : "bg-gray-200"}"></li>`)}
  </ol>`;
}

function finish(): void {
  ui.welcomeStep = 1;
  finishOnboarding();
  go("#/", { replace: true });
}

export function welcomeView(): SafeHtml {
  let body: SafeHtml;
  if (ui.welcomeStep === 1) {
    body = html`
      <div class="text-center mb-6">
        <img src="/icons/icon.svg" alt="" class="w-20 h-20 mx-auto rounded-3xl shadow" />
        <h1 class="text-2xl font-bold mt-4">${t("app.title")}</h1>
        <p class="text-gray-600 mt-2">${t("welcome.lead")}</p>
      </div>
      ${card(html`<h2 class="font-bold text-gray-600 mb-3">${t("welcome.chooseLang")}</h2>${languageButtons("welcome.lang")}`)}`;
  } else if (ui.welcomeStep === 2) {
    setRegionDone(() => {
      ui.welcomeStep = 3;
      notify();
    });
    body = html`<h2 class="text-xl font-bold mb-3 px-1">${t("region.title")}</h2>
      ${regionPicker()}
      <button class="w-full text-center text-gray-500 underline py-4" data-on-click="welcome.next">${t("welcome.skip")}</button>`;
  } else if (state.user && hasPendingRecovery()) {
    // 登録した直後：復旧コードを保存してもらってから始める
    onRecoveryDone(() => finish());
    body = html`${recoveryPanel()}`;
  } else {
    body = html`<h2 class="text-xl font-bold mb-3 px-1">${t("welcome.loginTitle")}</h2>
      ${card(accountSection())}
      <button class="${btnPrimary} w-full mt-4" data-on-click="welcome.finish">${t("welcome.start")}</button>`;
  }
  return html`<div class="max-w-lg mx-auto px-4 py-6">${steps()}${body}</div>`;
}

on("welcome.lang", async (el) => {
  const lang = el.dataset.lang;
  if (!isLang(lang)) return;
  await updateSettings({ lang });
  ui.welcomeStep = 2;
  notify();
});
on("welcome.next", () => {
  ui.welcomeStep = 3;
  notify();
});
on("welcome.finish", () => finish());

/** ログインが終わったら、ようこそ画面を閉じる */
export function welcomeAfterLogin(): boolean {
  if (ui.welcomeStep !== 3 || !state.user || hasPendingRecovery()) return false;
  finish();
  return true;
}
