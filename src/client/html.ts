// ── 安全なHTMLの組み立て ──────────────────────────────────────────────────
// 旧バージョンは利用者が入力した文字（自分で登録したゴミの名前など）をそのまま
// innerHTML に入れていたため、<script> などを書くと実行されてしまう（XSS）問題があった。
// ここでは html`...` の ${} に入れた値を必ずエスケープする。
// エスケープしないのは raw() で包んだ「アプリ自身が作ったHTML」だけ。

export class SafeHtml {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "`": "&#96;",
};

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"'`]/g, (c) => ESCAPES[c]!);
}

/** アプリ自身が用意した、信頼できるHTML（アイコンのSVGなど）だけに使う */
export function raw(s: string): SafeHtml {
  return new SafeHtml(s);
}

function toHtml(v: unknown): string {
  if (v === null || v === undefined || v === false) return "";
  if (v instanceof SafeHtml) return v.value;
  if (Array.isArray(v)) return v.map(toHtml).join("");
  return escapeHtml(String(v));
}

export function html(strings: TemplateStringsArray, ...values: unknown[]): SafeHtml {
  let out = strings[0] ?? "";
  for (let i = 0; i < values.length; i++) out += toHtml(values[i]) + (strings[i + 1] ?? "");
  return new SafeHtml(out);
}

/** リンク先として安全なURLか（http / https / tel / mailto / 同じサイト内） */
export function safeHref(url: string | null | undefined): string {
  if (!url) return "#";
  if (url.startsWith("/") || url.startsWith("#")) return url;
  try {
    const u = new URL(url);
    return ["https:", "http:", "tel:", "mailto:", "webcal:"].includes(u.protocol) ? u.toString() : "#";
  } catch {
    return "#";
  }
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}

export function mount(el: Element, content: SafeHtml): void {
  el.innerHTML = content.value;
}
