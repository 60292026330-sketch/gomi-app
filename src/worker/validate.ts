// ── 利用者から届いたデータの検査 ───────────────────────────────────────────
// 画面側でも入力チェックはするが、サーバーでも必ず確かめる（画面は改造できるため）。

import type { Contacts, UserDateEntry, UserItem } from "../shared/api.ts";
import { LIMITS } from "../shared/api.ts";
import { isKind } from "../shared/kinds.ts";
import { cleanText, cleanUrl, isYmd } from "./util.ts";

export function cleanItem(v: unknown): Omit<UserItem, "id"> | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const name = cleanText(o.name, LIMITS.itemName);
  if (!name || !isKind(o.kind)) return null;
  const rawNotes = Array.isArray(o.notes) ? o.notes : [];
  if (rawNotes.length > LIMITS.itemNotes) return null;
  const notes: string[] = [];
  for (const n of rawNotes) {
    const t = cleanText(n, LIMITS.noteLength);
    if (t === null) return null;
    notes.push(t);
  }
  return { name, kind: o.kind, notes };
}

export function cleanDate(v: unknown): UserDateEntry | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!isYmd(o.date) || !isKind(o.kind)) return null;
  // ありえない遠い日付は受け付けない
  if (o.date < "2020-01-01" || o.date > "2099-12-31") return null;
  return { date: o.date, kind: o.kind };
}

export function cleanContacts(v: unknown): Contacts | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const phone = cleanText(o.phone ?? "", LIMITS.phone, { allowEmpty: true });
  const url = cleanUrl(o.url ?? "", LIMITS.url);
  const memo = cleanText(o.memo ?? "", LIMITS.memo, { allowEmpty: true });
  if (phone === null || url === null || memo === null) return null;
  if (!/^[0-9０-９+\-−ー()（） ]*$/.test(phone)) return null;
  return { phone, url, memo };
}
