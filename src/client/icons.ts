// ── アイコン（SVG）────────────────────────────────────────────────────────
// 文字が読めなくても形で分かるように、分別の種類ごとにピクトグラムを用意した。
// 絵文字は端末によって見た目が違うため使わない。すべてこのアプリのオリジナル。

import type { Kind } from "../shared/kinds.ts";
import { raw, type SafeHtml } from "./html.ts";

function svg(paths: string, cls: string): SafeHtml {
  return raw(
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`,
  );
}

const KIND_PATHS: Record<Kind, string> = {
  // 炎
  burnable:
    '<path d="M12 2.5c.6 3.2 4.8 5.6 4.8 10.3a4.8 4.8 0 0 1-9.6 0c0-2.6 1.5-4.2 2.6-5.2.2 1.9 1 3.1 2.3 3.4C11.4 8.6 11 5.6 12 2.5z"/><path d="M12 21c-1.5 0-2.5-1-2.5-2.4 0-1.3 1-2.1 1.6-2.7.2.9.6 1.4 1.2 1.5.4-.9.4-1.7.1-2.6 1.3.8 2.1 2.1 2.1 3.8 0 1.4-1 2.4-2.5 2.4z"/>',
  // ひびの入った器
  unburnable:
    '<path d="M4.5 8h12v5.5a6 6 0 0 1-6 6 6 6 0 0 1-6-6z"/><path d="M16.5 10h1.3a2.6 2.6 0 0 1 0 5.2h-1.6"/><path d="M10.5 8l1.2 3.2-1.8 2.3 1.3 2.5"/>',
  // ふた付きの容器
  plastic:
    '<path d="M5 9.5h14l-1.3 9.2a2 2 0 0 1-2 1.8H8.3a2 2 0 0 1-2-1.8z"/><path d="M3.5 6.5h17v3h-17z"/><path d="M10 13.5h4"/>',
  // ペットボトル
  pet_bottle:
    '<path d="M10 2.5h4v2.8l2 3V19a2.5 2.5 0 0 1-2.5 2.5h-3A2.5 2.5 0 0 1 8 19V8.3l2-3z"/><path d="M8 11.5h8M8 15.5h8"/>',
  // 缶とびん
  can_bottle:
    '<path d="M3.5 7.5h7V20a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 20z"/><path d="M3.5 7.5c0-1.2 1.5-2 3.5-2s3.5.8 3.5 2"/><path d="M16 2.5h2.5v3l2 3V20a1.5 1.5 0 0 1-1.5 1.5h-3.5A1.5 1.5 0 0 1 14 20V8.5l2-3z"/>',
  // フライパン
  metal: '<circle cx="9" cy="13" r="6.5"/><path d="M15.5 13h6"/><path d="M6.5 13a2.5 2.5 0 0 1 2.5-2.5"/>',
  // ひもでしばった紙の束
  resource:
    '<path d="M4 8.5l8-4 8 4-8 4z"/><path d="M4 8.5v7l8 4 8-4v-7"/><path d="M8 6.5l8 4v8.5"/>',
  // 電池
  hazardous:
    '<rect x="6.5" y="5" width="11" height="16.5" rx="2"/><path d="M10 2.5h4V5"/><path d="M12.8 9l-2.3 4h3l-2.3 4"/>',
  // ソファ
  oversized:
    '<path d="M5 11V8.5a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 8.5V11"/><path d="M2.5 13a2 2 0 0 1 4 0v1.5h11V13a2 2 0 0 1 4 0v5h-19z"/><path d="M5 18v2M19 18v2"/>',
  // テレビ
  appliance: '<rect x="3" y="6.5" width="18" height="12" rx="2"/><path d="M8.5 2.5L12 6l3.5-3.5"/><path d="M8 21.5h8"/>',
  // 回収ボックス
  dropoff:
    '<rect x="4" y="10" width="16" height="11" rx="1.5"/><path d="M9 14h6"/><path d="M12 2.5v6M9.2 5.8L12 8.6l2.8-2.8"/>',
  // 収集しない
  not_collected: '<circle cx="12" cy="12" r="9"/><path d="M5.7 5.7l12.6 12.6"/>',
};

export function kindIcon(kind: Kind, cls = "w-6 h-6"): SafeHtml {
  return svg(KIND_PATHS[kind], cls);
}

const UI_PATHS = {
  home: '<path d="M3 11l9-7.5 9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
  camera:
    '<path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H7l1.5-2.5h7L17 6h1.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/><circle cx="12" cy="12.5" r="3.8"/>',
  calendar:
    '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5l-4.5-4.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  location:
    '<path d="M12 21.5s-7-6.2-7-11.5a7 7 0 0 1 14 0c0 5.3-7 11.5-7 11.5z"/><circle cx="12" cy="10" r="2.5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6.5 7l1 13h9l1-13"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H10"/>',
  phone:
    '<path d="M5 3.5h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.6 6.6l1.4-2.3 4.5 1.8V19a2 2 0 0 1-2 2A17 17 0 0 1 3 5.5a2 2 0 0 1 2-2z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.5"/>',
  alert: '<path d="M12 3.5L2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.5"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4.5V11h-6.5"/>',
} as const;

export type UiIcon = keyof typeof UI_PATHS;

export function icon(name: UiIcon, cls = "w-5 h-5"): SafeHtml {
  return svg(UI_PATHS[name], cls);
}
