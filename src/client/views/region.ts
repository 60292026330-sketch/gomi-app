// ── 地域（市区町村・収集地区）を選ぶ ─────────────────────────────────────────
// 1) 現在地 / 郵便番号 / 一覧 から市区町村を選ぶ
// 2) 収集日データがある自治体なら、町名から収集地区を選ぶ

import type { DistrictInfo, MunicipalityDetail, TownInfo } from "../../shared/api.ts";
import { api } from "../api.ts";
import { findByLocation, findByZip, matchTowns } from "../geo.ts";
import { html, mount, type SafeHtml } from "../html.ts";
import { isJapanese, t } from "../i18n.ts";
import { icon } from "../icons.ts";
import { muniName, settings, showToast, state, updateSettings } from "../store.ts";
import { notify } from "../store.ts";
import { on, ui } from "../ui.ts";
import { btnSecondary, card, cardTitle, inputCls } from "./parts.ts";

/** 地区を選んでいる途中の自治体の詳細（まだ設定には保存していない） */
let pending: MunicipalityDetail | null = null;
/** 選び終わったときに呼ぶ処理（ようこそ画面 → 次の手順、設定画面 → 戻る） */
let onDone: () => void = () => {};

export function setRegionDone(fn: () => void): void {
  onDone = fn;
}

function muniList(): SafeHtml {
  const prefs = [
    { code: "45", name: t("pref.45") },
    { code: "13", name: t("pref.13") },
  ];
  const ja = isJapanese() || settings().lang === "ja-easy";
  const list = state.municipalities.filter((m) => m.prefCode === ui.regionPref);
  const current = settings().municipalityCode;
  return html`
    <div class="flex gap-2 mb-3" role="tablist">
      ${prefs.map(
        (p) => html`<button role="tab" aria-selected="${p.code === ui.regionPref}"
          class="flex-1 rounded-xl py-2 font-bold ${p.code === ui.regionPref ? "bg-brand text-white" : "bg-gray-100 text-gray-600"}"
          data-on-click="region.pref" data-pref="${p.code}">${p.name}</button>`,
      )}
    </div>
    <ul class="grid grid-cols-2 gap-2">
      ${list.map(
        (m) => html`<li>
          <button class="w-full text-left rounded-xl border px-3 py-2.5 hover:border-brand ${m.code === current ? "border-brand bg-brand-light" : "border-gray-200"}"
            data-on-click="region.muni" data-code="${m.code}">
            <span class="block font-bold text-gray-800">${ja ? m.name : m.en}</span>
            <span class="block text-xs ${m.verified ? "text-emerald-700" : "text-gray-400"}" ${ja ? "" : 'lang="ja"'}>
              ${m.verified ? html`${icon("check", "inline w-3 h-3")} ${t("region.verified")}` : ja ? m.en : m.name}
            </span>
          </button>
        </li>`,
      )}
    </ul>
  `;
}

function townResults(towns: TownInfo[], districts: DistrictInfo[]): SafeHtml {
  if (!ui.townQuery.trim()) return html``;
  const hits = matchTowns(ui.townQuery, towns).slice(0, 30);
  if (!hits.length) return html`<p class="text-sm text-gray-500 py-2">${t("region.townNone")}</p>`;
  const nameOf = (id: string) => districts.find((d) => d.id === id)?.name ?? "";
  return html`<ul class="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
    ${hits.map(
      (tw) => html`<li>
        <button class="w-full text-left px-3 py-2.5 hover:bg-brand-light flex items-center justify-between gap-2"
          data-on-click="region.district" data-id="${tw.districtId}">
          <span>
            <span class="font-bold">${tw.name}</span>
            ${tw.note ? html`<span class="block text-xs text-gray-500">${tw.note}</span>` : ""}
          </span>
          <span class="shrink-0 text-sm text-brand font-bold">${nameOf(tw.districtId)}</span>
        </button>
      </li>`,
    )}
  </ul>`;
}

function districtStep(m: MunicipalityDetail): SafeHtml {
  const current = settings().districtId;
  return html`<div class="space-y-4">
    <button class="inline-flex items-center gap-1 text-brand font-bold" data-on-click="region.backToMuni">
      ${icon("back", "w-4 h-4")}${t("region.back")}
    </button>
    <h2 class="text-xl font-bold">${muniName(m)}${muniName(m) !== m.name ? html` <span class="text-base font-normal text-gray-500" lang="ja">${m.name}</span>` : ""}</h2>
    ${m.towns.length
      ? card(html`${cardTitle(t("region.town"))}
          <input id="town-input" class="${inputCls}" type="search" autocomplete="off" placeholder="${t("region.townPlaceholder", { example: m.towns[Math.min(5, m.towns.length - 1)]!.name })}"
            value="${ui.townQuery}" data-on-input="region.town" />
          <div id="town-results" class="mt-2">${townResults(m.towns, m.districts)}</div>`)
      : ""}
    ${card(html`${cardTitle(t("region.districtList"))}
      <ul class="space-y-2">
        ${m.districts.map(
          (d) => html`<li>
            <button class="w-full text-left rounded-xl border px-3 py-2.5 hover:border-brand ${d.id === current ? "border-brand bg-brand-light" : "border-gray-200"}"
              data-on-click="region.district" data-id="${d.id}">
              <span class="block font-bold">${d.name}</span>
              ${d.areaNote ? html`<span class="block text-xs text-gray-500 mt-0.5 line-clamp-3">${d.areaNote}</span>` : ""}
            </button>
          </li>`,
        )}
      </ul>`)}
  </div>`;
}

export function regionPicker(): SafeHtml {
  if (pending && ui.regionMuni === pending.code) return districtStep(pending);
  return html`<div class="space-y-4">
    ${card(html`
      <button class="${btnSecondary} w-full" data-on-click="region.gps" ${ui.busy ? "disabled" : ""}>
        ${icon("location")}${t("region.gps")}
      </button>
      <p class="text-xs text-gray-400 mt-2">${t("region.gpsHint")}</p>
      <form class="flex gap-2 mt-4" data-on-submit="region.zip">
        <label class="sr-only" for="zip-input">${t("region.zip")}</label>
        <input id="zip-input" name="zip" class="${inputCls}" inputmode="numeric" autocomplete="postal-code" maxlength="8"
          placeholder="${t("region.zipPlaceholder")}" />
        <button class="${btnSecondary} shrink-0 py-2!">${t("region.search")}</button>
      </form>
      <p class="text-xs text-gray-400 mt-1">${t("region.zip")}</p>
    `)}
    ${card(html`${cardTitle(t("region.or"))}${muniList()}`)}
  </div>`;
}

export function regionView(): SafeHtml {
  return html`<div class="space-y-3">
    <h2 class="text-xl font-bold px-1">${t("region.title")}</h2>
    ${regionPicker()}
  </div>`;
}

/** 市区町村を選んだとき：地区があれば地区選びへ、なければ保存して終わり */
async function chooseMunicipality(code: string, town = ""): Promise<void> {
  const summary = state.municipalities.find((m) => m.code === code);
  if (!summary) {
    showToast(t("region.outside"));
    return;
  }
  ui.regionPref = summary.prefCode;
  if (!summary.verified) {
    await updateSettings({ municipalityCode: code, districtId: null });
    pending = null;
    ui.regionMuni = "";
    onDone();
    return;
  }
  pending = (await api.municipality(code)).municipality;
  ui.regionMuni = code;
  ui.townQuery = town;
  // 町名から地区が1つに決まるなら、そのまま決定
  if (town) {
    const hits = matchTowns(town, pending.towns);
    const ids = [...new Set(hits.map((h) => h.districtId))];
    if (ids.length === 1) {
      await chooseDistrict(ids[0]!);
      return;
    }
  }
  showToast(t("region.found", { name: muniName(summary) }));
  notify();
}

async function chooseDistrict(id: string): Promise<void> {
  if (!pending) return;
  await updateSettings({ municipalityCode: pending.code, districtId: id });
  pending = null;
  ui.regionMuni = "";
  ui.townQuery = "";
  onDone();
}

on("region.pref", (el) => {
  ui.regionPref = el.dataset.pref ?? "45";
  notify();
});
on("region.muni", async (el) => {
  if (el.dataset.code) await chooseMunicipality(el.dataset.code);
});
on("region.backToMuni", () => {
  pending = null;
  ui.regionMuni = "";
  ui.townQuery = "";
  notify();
});
on("region.district", async (el) => {
  if (el.dataset.id) await chooseDistrict(el.dataset.id);
});
on("region.town", (el) => {
  // 入力のたびに画面全体を描き直すと文字入力が途切れるので、結果の部分だけ更新する
  ui.townQuery = (el as HTMLInputElement).value;
  const box = document.getElementById("town-results");
  if (box && pending) mount(box, townResults(pending.towns, pending.districts));
});
on("region.gps", async () => {
  ui.busy = true;
  notify();
  try {
    const place = await findByLocation();
    await chooseMunicipality(place.municipalityCode, place.town);
  } catch (e) {
    console.warn(e);
    showToast(t("region.gpsFail"));
  } finally {
    ui.busy = false;
    notify();
  }
});
on("region.zip", async (el) => {
  const zip = new FormData(el as HTMLFormElement).get("zip");
  if (typeof zip !== "string") return;
  const place = await findByZip(zip, state.municipalities).catch(() => null);
  if (!place) {
    showToast(t("region.zipFail"));
    return;
  }
  if (!place.municipalityCode) {
    showToast(t("region.outside"));
    return;
  }
  await chooseMunicipality(place.municipalityCode, place.town);
});
