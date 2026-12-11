// ── 設定（言語・地域・アカウント・自分で登録したゴミ・連絡先・このアプリについて）─────

import { LANGS } from "../../shared/api.ts";
import { isKind, KINDS } from "../../shared/kinds.ts";
import { html, safeHref, telHref, type SafeHtml } from "../html.ts";
import { LANG_INFO, t } from "../i18n.ts";
import { icon } from "../icons.ts";
import {
  addMyItem,
  currentDistrict,
  deleteAccount,
  deleteMyItem,
  kindLabel,
  logout,
  muniName,
  myContacts,
  myItems,
  saveMyContacts,
  settings,
  showToast,
  state,
  updateSettings,
} from "../store.ts";
import { go, on } from "../ui.ts";
import { authForm, recoveryRegenSection, resetAuthUi } from "./auth.ts";
import { btnDanger, btnPrimary, btnSecondary, card, cardTitle, inputCls, kindBadge } from "./parts.ts";

export const APP_VERSION = "2.0.0";

export function languageButtons(action = "settings.lang"): SafeHtml {
  const current = settings().lang;
  return html`<div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
    ${LANGS.map(
      (l) => html`<button lang="${LANG_INFO[l].htmlLang}"
        class="rounded-xl border px-3 py-3 font-bold text-left ${l === current ? "border-brand bg-brand-light text-brand" : "border-gray-200 text-gray-700 hover:border-brand"}"
        data-on-click="${action}" data-lang="${l}">${LANG_INFO[l].native}</button>`,
    )}
  </div>
  ${current !== "ja" ? html`<p class="flex gap-2 text-xs text-gray-500 mt-3">${icon("info", "w-4 h-4 shrink-0")}${t("lang.aiNote")}</p>` : ""}`;
}

export function accountSection(): SafeHtml {
  const cfg = state.config;
  if (state.user) {
    return html`
      <p class="flex items-center gap-2 font-bold text-gray-700">${icon("user")}${t("settings.loggedIn")}</p>
      <p class="text-xs text-gray-500 mt-1">${t("settings.privacyLogin")}</p>
      ${recoveryRegenSection()}
      <div class="flex flex-wrap gap-2 mt-3">
        <button class="${btnSecondary} py-2!" data-on-click="settings.logout">${t("settings.logout")}</button>
        <button class="${btnDanger}" data-on-click="settings.deleteAccount">${icon("trash", "w-4 h-4")}${t("settings.deleteAccount")}</button>
      </div>`;
  }
  return html`
    <p class="text-sm text-gray-600">${t("settings.loginBenefit")}</p>
    <p class="text-xs text-gray-500 mt-1 mb-3">${t("settings.privacyLogin")}</p>
    ${cfg?.authEnabled ? authForm() : html`<p class="text-sm text-gray-400">${t("settings.loginNotReady")}</p>`}`;
}

function regionSection(): SafeHtml {
  const m = state.muni;
  const d = currentDistrict();
  return html`
    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt class="text-gray-500">${t("settings.municipality")}</dt>
      <dd class="font-bold">${m ? `${t(m.prefCode === "13" ? "pref.13" : "pref.45")} ${muniName(m)}` : t("settings.notSet")}</dd>
      ${m?.districts.length
        ? html`<dt class="text-gray-500">${t("settings.district")}</dt><dd class="font-bold">${d?.name ?? t("settings.notSet")}</dd>`
        : ""}
    </dl>
    <button class="${btnSecondary} w-full mt-3 py-2!" data-on-click="settings.region">${icon("location")}${t("settings.change")}</button>`;
}

function myItemsSection(): SafeHtml {
  const items = myItems();
  const preset = sessionStorage.getItem("gomi:newItemName") ?? "";
  return html`
    <p class="text-sm text-gray-500 mb-3">${t("settings.myItemsHint")}</p>
    <form class="space-y-2" data-on-submit="settings.addItem">
      <input name="name" class="${inputCls}" maxlength="40" required placeholder="${t("settings.itemName")}" aria-label="${t("settings.itemName")}" value="${preset}" />
      <select name="kind" class="${inputCls}" aria-label="${t("settings.itemKind")}">
        ${KINDS.map((k) => html`<option value="${k}">${kindLabel(k)}</option>`)}
      </select>
      <input name="note" class="${inputCls}" maxlength="100" placeholder="${t("settings.itemNote")}" aria-label="${t("settings.itemNote")}" />
      <button class="${btnPrimary} w-full py-2.5!">${icon("plus", "w-4 h-4")}${t("settings.add")}</button>
    </form>
    <ul class="mt-4 divide-y divide-gray-100">
      ${items.length
        ? items.map(
            (it) => html`<li class="flex items-center gap-2 py-2">
              <a class="flex-1 min-w-0" href="#/mine/${encodeURIComponent(it.id)}">
                <span class="block font-bold truncate">${it.name}</span>
                ${it.notes[0] ? html`<span class="block text-xs text-gray-500 truncate">${it.notes[0]}</span>` : ""}
              </a>
              ${kindBadge(it.kind, "sm")}
              <button class="p-2 text-gray-400 hover:text-red-600" data-on-click="settings.deleteItem" data-id="${it.id}" aria-label="${t("settings.delete")}">
                ${icon("trash", "w-4 h-4")}
              </button>
            </li>`,
          )
        : html`<li class="text-sm text-gray-400 py-2">${t("settings.noItems")}</li>`}
    </ul>`;
}

function contactsSection(): SafeHtml {
  const m = state.muni;
  const ct = myContacts();
  return html`
    ${m?.oversizedPhone || m?.oversizedUrl
      ? html`<div class="rounded-xl bg-amber-50 border border-amber-200 p-3 mb-4">
          <p class="text-sm font-bold text-amber-800 mb-2">${t("settings.oversizedOfficial")}${t("format.paren", { text: muniName(m) })}</p>
          <div class="flex flex-wrap gap-2">
            ${m.oversizedPhone ? html`<a class="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 text-white px-3 py-2 font-bold text-sm" href="${telHref(m.oversizedPhone)}">${icon("phone", "w-4 h-4")}${m.oversizedPhone}</a>` : ""}
            ${m.oversizedUrl ? html`<a class="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 text-amber-800 px-3 py-2 font-bold text-sm" href="${safeHref(m.oversizedUrl)}" target="_blank" rel="noopener noreferrer">${icon("external", "w-4 h-4")}Web</a>` : ""}
          </div>
        </div>`
      : ""}
    <form class="space-y-2" data-on-submit="settings.saveContacts">
      <label class="block text-sm text-gray-600">${t("settings.myPhone")}
        <input name="phone" type="tel" class="${inputCls} mt-1" maxlength="30" value="${ct.phone}" />
      </label>
      <label class="block text-sm text-gray-600">${t("settings.myUrl")}
        <input name="url" type="url" class="${inputCls} mt-1" maxlength="300" value="${ct.url}" placeholder="https://" />
      </label>
      <label class="block text-sm text-gray-600">${t("settings.memo")}
        <textarea name="memo" class="${inputCls} mt-1" rows="3" maxlength="500">${ct.memo}</textarea>
      </label>
      <button class="${btnPrimary} w-full py-2.5!">${t("settings.save")}</button>
    </form>`;
}

function aboutSection(): SafeHtml {
  const sources = state.muni?.sources ?? [];
  return html`
    <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt class="text-gray-500">${t("settings.version")}</dt><dd class="font-mono">${APP_VERSION}</dd>
    </dl>
    <p class="text-sm text-gray-600 mt-3">${t("settings.disclaimer")}</p>
    ${sources.length
      ? html`<h3 class="text-sm font-bold text-gray-500 mt-4">${t("settings.sources")}</h3>
          <ul class="text-xs mt-1 space-y-1 break-all">
            ${sources.map((s) => html`<li><a class="text-brand underline" href="${safeHref(s)}" target="_blank" rel="noopener noreferrer">${s}</a></li>`)}
          </ul>`
      : ""}
    <h3 class="text-sm font-bold text-gray-500 mt-4">${t("settings.privacy")}</h3>
    <p class="text-xs text-gray-600 mt-1 leading-relaxed">${t("settings.privacyText")}</p>`;
}

export function settingsView(): SafeHtml {
  return html`<div class="space-y-4">
    ${card(html`${cardTitle(t("settings.language"), icon("globe", "w-5 h-5 text-gray-400"))}${languageButtons()}`)}
    ${card(html`${cardTitle(t("settings.region"))}${regionSection()}`)}
    ${card(html`${cardTitle(t("settings.account"))}${accountSection()}`)}
    <div id="my-items">${card(html`${cardTitle(t("settings.myItems"))}${myItemsSection()}`)}</div>
    ${card(html`${cardTitle(t("settings.contacts"))}${contactsSection()}`)}
    ${card(html`${cardTitle(t("settings.about"))}${aboutSection()}`)}
  </div>`;
}

on("settings.lang", async (el) => {
  const lang = el.dataset.lang;
  if (lang && (LANGS as readonly string[]).includes(lang)) await updateSettings({ lang: lang as (typeof LANGS)[number] });
});
on("settings.region", () => go("#/region"));
on("settings.logout", async () => {
  resetAuthUi();
  await logout();
});
on("settings.deleteAccount", async () => {
  if (!confirm(t("settings.deleteConfirm"))) return;
  resetAuthUi();
  await deleteAccount();
  showToast(t("settings.deleted"));
});
on("settings.addItem", async (el) => {
  const form = el as HTMLFormElement;
  const fd = new FormData(form);
  const name = String(fd.get("name") ?? "").trim();
  const kind = fd.get("kind");
  const note = String(fd.get("note") ?? "").trim();
  if (!name || !isKind(kind)) {
    showToast(t("error.invalid"));
    return;
  }
  await addMyItem({ name, kind, notes: note ? [note] : [] });
  sessionStorage.removeItem("gomi:newItemName");
  showToast(t("settings.saved"));
});
on("settings.deleteItem", async (el) => {
  if (el.dataset.id) await deleteMyItem(el.dataset.id);
});
on("settings.saveContacts", async (el) => {
  const fd = new FormData(el as HTMLFormElement);
  await saveMyContacts({
    phone: String(fd.get("phone") ?? "").trim(),
    url: String(fd.get("url") ?? "").trim(),
    memo: String(fd.get("memo") ?? "").trim(),
  });
  showToast(t("settings.saved"));
});
