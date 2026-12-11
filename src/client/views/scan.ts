// ── カメラでゴミを調べる（AI）────────────────────────────────────────────────
// ・カメラの映像に枠を重ねて撮影 → 写真をサーバーへ送り、AIが「75品目のどれか」の候補を返す
// ・捨て方（区分・条件・次の収集日）はAIではなく、自治体のデータ（state.items）から表示する
// ・画面は描き直すたびに中身を作り直す（innerHTML）ので、<video> だけは1つを使い回し、
//   描き直したあとに scanAfterRender() で差し込み直す
// ・写真はこの画面の中だけで使い、保存しない。画面を離れたらカメラを止める

import type { ClassifyResponse, ItemRule, WasteItem } from "../../shared/api.ts";
import { KIND_STYLE, SCHEDULED_KINDS } from "../../shared/kinds.ts";
import { ApiError, api } from "../api.ts";
import { html, type SafeHtml } from "../html.ts";
import { isJapanese, t, tc, type MessageKey } from "../i18n.ts";
import { icon, kindIcon } from "../icons.ts";
import { kindLabel, nextDates, notify, resolveKind, state } from "../store.ts";
import { on, ui, type Route } from "../ui.ts";
import { btnPrimary, btnSecondary, card, dateWithRelative, kindBadge } from "./parts.ts";

type Phase = "idle" | "starting" | "live" | "checking" | "result";

const scan = {
  phase: "idle" as Phase,
  /** 撮った写真（640px ほどの JPEG の data URL） */
  photo: "",
  /** 最後に使ったのがカメラか、写真を選んだか（撮り直しで同じ方法に戻る） */
  source: "camera" as "camera" | "file",
  result: null as ClassifyResponse | null,
  error: "" as MessageKey | "",
};

let stream: MediaStream | null = null;
let video: HTMLVideoElement | null = null;

/** AIに送る写真の長い辺（px）。大きくしても判定はあまり良くならず、通信と料金が増える */
const MAX_SIDE = 640;
/** 一番の候補がこの確率より低いときは「はっきりわからない」と表示する */
const SURE = 0.3;

function hasCamera(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

function aiOff(): boolean {
  return state.config !== null && !state.config.aiEnabled;
}

// ── カメラ ──
function stopCamera(): void {
  for (const track of stream?.getTracks() ?? []) track.stop();
  stream = null;
  if (video) video.srcObject = null;
  if (scan.phase === "live" || scan.phase === "starting") scan.phase = "idle";
}

async function startCamera(): Promise<void> {
  scan.error = "";
  scan.phase = "starting";
  notify();
  let s: MediaStream;
  try {
    s = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 1280 } },
      audio: false,
    });
  } catch (e) {
    scan.phase = "idle";
    scan.error = e instanceof DOMException && e.name === "NotAllowedError" ? "scan.err.permission" : "scan.err.noCamera";
    notify();
    return;
  }
  // 許可を待っているあいだに別の画面へ移っていたら、すぐ止める
  if (scan.phase !== "starting") {
    for (const track of s.getTracks()) track.stop();
    return;
  }
  stream = s;
  if (!video) {
    video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("playsinline", ""); // 古い iPhone で全画面にならないように
    video.className = "absolute inset-0 w-full h-full object-cover";
  }
  video.srcObject = s;
  scan.source = "camera";
  scan.phase = "live";
  notify();
}

/** 描き直したあとに呼ぶ。カメラの画面なら映像を差し込み、ほかの画面ならカメラを止める */
export function scanAfterRender(route: Route): void {
  if (route.name !== "scan" || ui.query.trim()) {
    stopCamera();
    return;
  }
  const slot = document.querySelector("[data-video-slot]");
  if (slot && video && stream) {
    if (video.parentElement !== slot) slot.append(video);
    if (video.paused) void video.play().catch(() => undefined);
  }
}

// アプリが裏に回ったらカメラを止める（電池とプライバシーのため）
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && stream) {
      stopCamera();
      notify();
    }
  });
}

// ── 写真 → AI ──
function toDataUrl(src: CanvasImageSource, sx: number, sy: number, sw: number, sh: number): string {
  const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  canvas.getContext("2d")!.drawImage(src, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function errorFor(e: unknown): MessageKey {
  if (!(e instanceof ApiError)) return "scan.err.failed";
  if (e.status === 0) return "error.offline";
  if (e.status === 429) return "scan.err.limit";
  if (e.status === 503) return "scan.unavailable";
  if (e.status === 400 || e.status === 413) return "scan.err.image";
  return "scan.err.failed";
}

async function identify(photo: string): Promise<void> {
  scan.photo = photo;
  scan.result = null;
  scan.error = "";
  scan.phase = "checking";
  notify();
  try {
    scan.result = await api.classify(photo);
    scan.phase = "result";
  } catch (e) {
    scan.phase = "idle";
    scan.photo = "";
    scan.error = errorFor(e);
  }
  notify();
}

on("scan.start", () => startCamera());

on("scan.close", () => {
  stopCamera();
  notify();
});

on("scan.shoot", async () => {
  if (!video || !stream || !video.videoWidth) return;
  // 画面の枠は正方形（object-cover）なので、映像の真ん中の正方形がそのまま見えている部分
  const w = video.videoWidth;
  const h = video.videoHeight;
  const side = Math.min(w, h);
  const photo = toDataUrl(video, (w - side) / 2, (h - side) / 2, side, side);
  stopCamera();
  await identify(photo);
});

on("scan.file", async (el) => {
  const input = el as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  stopCamera();
  let photo: string;
  try {
    // createImageBitmap は写真の向き（EXIF）を反映する。位置情報などは描き直すときに消える
    const bmp = await createImageBitmap(file);
    photo = toDataUrl(bmp, 0, 0, bmp.width, bmp.height);
    bmp.close();
  } catch {
    scan.phase = "idle";
    scan.error = "scan.err.image";
    notify();
    return;
  }
  scan.source = "file";
  await identify(photo);
});

on("scan.retake", () => {
  scan.phase = "idle";
  scan.photo = "";
  scan.result = null;
  if (scan.source === "camera" && hasCamera()) return startCamera();
  notify();
});

on("scan.search", () => {
  const input = document.getElementById("search-input") as HTMLInputElement | null;
  window.scrollTo(0, 0);
  input?.focus();
});

// ── 画面の部品 ──
function guide(tone: "plain" | "found"): SafeHtml {
  const c = tone === "found" ? "border-emerald-400" : "border-white/85";
  const corner = (pos: string) => html`<span class="absolute w-9 h-9 ${c} ${pos}"></span>`;
  return html`<div class="absolute inset-[12%] pointer-events-none" aria-hidden="true">
    ${corner("top-0 left-0 border-t-4 border-l-4 rounded-tl-2xl")}
    ${corner("top-0 right-0 border-t-4 border-r-4 rounded-tr-2xl")}
    ${corner("bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl")}
    ${corner("bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl")}
  </div>`;
}

function pill(text: string, extra = ""): SafeHtml {
  return html`<p class="absolute top-3 inset-x-3 text-center pointer-events-none">
    <span class="inline-flex items-center gap-1.5 rounded-full bg-black/60 text-white text-sm px-3 py-1 ${extra}">${text}</span>
  </p>`;
}

function stage(inner: SafeHtml): SafeHtml {
  return html`<div class="relative aspect-square w-full rounded-3xl overflow-hidden bg-gray-900 shadow-lg select-none">${inner}</div>`;
}

function photoLayer(): SafeHtml {
  return html`<img src="${scan.photo}" alt="" class="absolute inset-0 w-full h-full object-contain" />`;
}

function pickButton(cls: string, label: SafeHtml | string): SafeHtml {
  return html`<label class="${cls}">
    <input type="file" accept="image/*" class="sr-only" data-on-change="scan.file" />${label}
  </label>`;
}

function startView(): SafeHtml {
  const off = aiOff();
  return card(html`<div class="text-center space-y-4 py-2">
    <span class="mx-auto w-16 h-16 rounded-full bg-brand-light text-brand grid place-items-center">${icon("camera", "w-9 h-9")}</span>
    <h2 class="text-xl font-bold text-gray-800">${t("scan.title")}</h2>
    <p class="text-gray-600 text-left">${t("scan.lead")}</p>
    ${off || scan.error
      ? html`<p role="alert" class="flex gap-2 text-left text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
          ${icon("alert", "w-4 h-4 mt-0.5 shrink-0")}<span>${t(off ? "scan.unavailable" : (scan.error as MessageKey))}</span>
        </p>`
      : ""}
    ${off
      ? html`<button class="${btnSecondary} w-full" data-on-click="scan.search">${icon("search", "w-5 h-5")}${t("scan.search")}</button>`
      : html`<div class="space-y-2">
          ${hasCamera() ? html`<button class="${btnPrimary} w-full" data-on-click="scan.start">${icon("camera", "w-5 h-5")}${t("scan.start")}</button>` : ""}
          ${pickButton(`${hasCamera() ? btnSecondary : btnPrimary} w-full`, html`${icon("image", "w-5 h-5")}${t("scan.pick")}`)}
        </div>`}
    <p class="text-xs text-gray-500">${t("scan.privacy")}</p>
  </div>`);
}

function liveView(): SafeHtml {
  const starting = scan.phase === "starting";
  return html`<div class="space-y-4">
    ${stage(html`
      <div data-video-slot class="absolute inset-0"></div>
      ${guide("plain")}
      ${pill(starting ? t("loading") : t("scan.hint"))}
      <button class="absolute top-2.5 right-2.5 w-10 h-10 rounded-full bg-black/60 text-white grid place-items-center"
        data-on-click="scan.close" aria-label="${t("scan.close")}">${icon("close", "w-5 h-5")}</button>`)}
    <div class="flex items-center justify-center gap-10">
      ${pickButton("w-12 h-12 rounded-full bg-white border border-gray-200 text-gray-600 grid place-items-center cursor-pointer", html`${icon("image", "w-6 h-6")}<span class="sr-only">${t("scan.pick")}</span>`)}
      <button class="w-20 h-20 rounded-full bg-white border-4 border-brand shadow-lg grid place-items-center active:scale-95 transition disabled:opacity-40"
        data-on-click="scan.shoot" aria-label="${t("scan.shoot")}" ${starting ? "disabled" : ""}>
        <span class="w-14 h-14 rounded-full bg-brand"></span>
      </button>
      <span class="w-12"></span>
    </div>
  </div>`;
}

function checkingView(): SafeHtml {
  return stage(html`${photoLayer()}<div class="absolute inset-0 bg-black/25"></div>${guide("plain")}
    <div class="scan-line absolute inset-x-[12%] h-1 rounded-full bg-sky-300"></div>
    ${pill(t("scan.checking"), "font-bold")}`);
}

/** 同じ区分・同じ条件のルールは1つにまとめる */
function uniqueRules(item: WasteItem): ItemRule[] {
  const seen = new Set<string>();
  return item.rules.filter((r) => {
    const key = `${resolveKind(r.kind)}|${r.condition}`;
    return seen.has(key) ? false : (seen.add(key), true);
  });
}

function percent(p: number): string {
  return `${Math.round(p * 100)}%`;
}

function topCard(item: WasteItem, p: number): SafeHtml {
  const name = tc(item.name);
  const rules = uniqueRules(item);
  const scheduled = rules.map((r) => resolveKind(r.kind)).find((k) => SCHEDULED_KINDS.includes(k));
  const next = scheduled ? nextDates().find((d) => d.kind === scheduled) : undefined;
  return card(html`<div class="space-y-3">
    <p class="flex items-center gap-1.5 text-sm font-bold text-brand">${icon("sparkle", "w-4 h-4")}${t("scan.result")}
      <span class="ml-auto text-xs font-normal text-gray-500">${percent(p)}</span></p>
    <div>
      <h2 class="text-2xl font-bold text-gray-800 leading-tight">${name}</h2>
      ${!isJapanese() && name !== item.name ? html`<p class="text-sm text-gray-500" lang="ja">${t("lang.inJapanese", { text: item.name })}</p>` : ""}
    </div>
    <ul class="space-y-2">
      ${rules.map(
        (r) => html`<li class="flex flex-wrap items-center gap-2">${kindBadge(r.kind)}${r.condition ? html`<span class="text-sm text-gray-600">${tc(r.condition)}</span>` : ""}</li>`,
      )}
    </ul>
    ${scheduled
      ? html`<p class="text-sm text-gray-700 flex flex-wrap items-center gap-1">
          ${icon("calendar", "w-4 h-4")} ${t("format.colon", { label: t("item.next") })}${next ? dateWithRelative(next.date) : html`<span class="text-gray-400">${t("home.noNext")}</span>`}
        </p>`
      : ""}
    <a href="#/item/${item.id}" class="${btnPrimary} w-full">${t("scan.details")}${icon("chevron", "w-4 h-4")}</a>
  </div>`);
}

function otherList(list: { item: WasteItem; p: number }[], title: MessageKey): SafeHtml {
  return card(html`<h3 class="font-bold text-gray-700 mb-2">${t(title)}</h3>
    <ul class="divide-y divide-gray-100">
      ${list.map(
        ({ item, p }) => html`<li><a href="#/item/${item.id}" class="flex items-center gap-3 py-2.5">
          <span class="min-w-0 flex-1">
            <span class="block font-bold text-gray-800 truncate">${tc(item.name)}</span>
            <span class="mt-1 block h-1.5 rounded-full bg-gray-100 overflow-hidden"><span class="block h-full bg-brand/60" style="width:${percent(p)}"></span></span>
          </span>
          <span class="text-xs text-gray-500 w-10 text-right">${percent(p)}</span>
          ${icon("chevron", "w-4 h-4 text-gray-300")}
        </a></li>`,
      )}
    </ul>`);
}

function resultView(r: ClassifyResponse): SafeHtml {
  const found = r.candidates
    .map((c) => ({ item: state.items.find((i) => i.id === c.id), p: c.p }))
    .filter((x): x is { item: WasteItem; p: number } => !!x.item);
  const top = found[0];
  const sure = !!top && top.p >= SURE && top.p > r.none;
  const k = sure ? resolveKind(top.item.rules[0]?.kind ?? "burnable") : null;

  // 写真の上に、見つけた品目の札を重ねる（ARのように）
  const tag =
    sure && k
      ? html`<div class="absolute left-3 right-3 bottom-3 rounded-2xl bg-white/90 backdrop-blur px-3 py-2.5 shadow-lg flex items-center gap-3">
          <span class="shrink-0 w-10 h-10 rounded-full ${KIND_STYLE[k].solid} text-white grid place-items-center">${kindIcon(k, "w-6 h-6")}</span>
          <span class="min-w-0">
            <span class="block font-bold text-gray-800 truncate">${tc(top.item.name)}</span>
            <span class="block text-sm ${KIND_STYLE[k].text} truncate">${kindLabel(top.item.rules[0]!.kind)}</span>
          </span>
        </div>`
      : "";

  return html`<div class="space-y-3">
    ${stage(html`${photoLayer()}${guide(sure ? "found" : "plain")}${tag}`)}
    ${r.fake ? html`<p class="text-center text-xs font-bold text-fuchsia-700 bg-fuchsia-50 border border-fuchsia-200 rounded-full py-1">${t("scan.fake")}</p>` : ""}
    ${sure
      ? topCard(top.item, top.p)
      : html`<p role="status" class="flex gap-2 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">${icon("info", "w-4 h-4 mt-0.5 shrink-0")}${t("scan.notSure")}</p>`}
    ${(sure ? found.slice(1) : found).length ? otherList(sure ? found.slice(1) : found, "scan.others") : ""}
    <p class="text-xs text-gray-500 px-1">${t("scan.aiNote")} ${t("scan.remaining", { n: r.remaining })}</p>
    <div class="grid grid-cols-2 gap-2">
      <button class="${btnSecondary}" data-on-click="scan.retake">${icon("camera", "w-5 h-5")}${t("scan.retake")}</button>
      <button class="${btnSecondary}" data-on-click="scan.search">${icon("search", "w-5 h-5")}${t("scan.search")}</button>
    </div>
  </div>`;
}

export function scanView(): SafeHtml {
  switch (scan.phase) {
    case "starting":
    case "live":
      return liveView();
    case "checking":
      return checkingView();
    case "result":
      return scan.result ? resultView(scan.result) : startView();
    case "idle":
      return startView();
  }
}
