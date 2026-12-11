// Extract per-day collection labels from Nobeoka 2026 calendar PDFs (3 layouts).
// Anchors on weekday header rows (日月火水木金土 x7) → 12 month blocks.
// usage: node extract.mjs <pdf>...  → JSON to stdout
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

const YEAR = 2026;
const WD = "日月火水木金土";
const ymd = (m, d) => `${YEAR}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const weekday = (m, d) => new Date(Date.UTC(YEAR, m - 1, d)).getUTCDay();
const half = (s) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));

// label text → normalized codes
const LABEL_MAP = {
  "可燃": ["B"],
  "不燃・粗大": ["U"],
  "不・粗": ["U"],
  "びん・缶": ["C"],
  "古紙・古布": ["R"],
  "古紙･布": ["R"],
  "古紙": ["R"],
  "古布": ["R"],
  "ペット・プラ": ["P"],
  "ペット": ["P"],
  "プラ": ["P"],
  "缶・ぺ": ["C", "P"],
  "缶・ペ": ["C", "P"],
};

async function extract(file) {
  const doc = await getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0 }).promise;
  const page = await doc.getPage(1);
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();
  const items = tc.items
    .filter((it) => it.str.trim())
    .map((it, i) => {
      const x = it.transform[4];
      const y = vp.height - it.transform[5];
      return { i, s: half(it.str.trim()), x, y, h: it.height, w: it.width, cx: x + it.width / 2 };
    });
  const warnings = [];

  // 1) weekday header runs
  const wdItems = items.filter((it) => it.s.length === 1 && WD.includes(it.s) && it.h < 12.5);
  const rowsByY = [];
  for (const it of wdItems.sort((a, b) => a.y - b.y)) {
    const r = rowsByY.find((r) => Math.abs(r.y - it.y) < 2.5);
    if (r) r.items.push(it);
    else rowsByY.push({ y: it.y, items: [it] });
  }
  const blocksRaw = [];
  for (const r of rowsByY) {
    const seq = r.items.sort((a, b) => a.x - b.x);
    for (let k = 0; k + 7 <= seq.length; ) {
      const run = seq.slice(k, k + 7);
      if (run.map((q) => q.s).join("") === WD) {
        blocksRaw.push({ y: r.y, cols: run.map((q) => q.cx) });
        k += 7;
      } else k++;
    }
  }
  blocksRaw.sort((a, b) => a.y - b.y || a.cols[0] - b.cols[0]);
  if (blocksRaw.length !== 12) {
    warnings.push(`weekday header blocks: ${blocksRaw.length}`);
    return { file: basename(file), title: "", unknown: {}, warnings, days: {} };
  }
  const headerYs = [...new Set(blocksRaw.map((b) => Math.round(b.y)))].sort((a, b) => a - b);
  const blocks = blocksRaw.map((b, idx) => {
    const step = (b.cols[6] - b.cols[0]) / 6;
    const ri = headerYs.indexOf(Math.round(b.y));
    const nextY = headerYs[ri + 1];
    return {
      m: idx + 1,
      y0: b.y + 3,
      y1: nextY !== undefined ? nextY - 18 : vp.height - 4,
      x0: b.cols[0] - step / 2,
      x1: b.cols[6] + step / 2,
      cols: b.cols,
      step,
    };
  });
  const blockOf = (it) => blocks.find((b) => it.y > b.y0 && it.y < b.y1 && it.cx >= b.x0 && it.cx < b.x1);
  const colOf = (b, cx) => {
    let best = 0;
    for (let i = 1; i < 7; i++) if (Math.abs(b.cols[i] - cx) < Math.abs(b.cols[best] - cx)) best = i;
    return best;
  };

  // month numerals (a number with 月 right next to it) are not days
  const isMonthNumeral = (it) =>
    /^\d{1,2}月?$/.test(it.s) &&
    (it.s.endsWith("月") ||
      items.some((q) => q.s === "月" && Math.abs(q.y - it.y) < 5 && q.x > it.x + it.w - 3 && q.x < it.x + it.w + 30 && q.h > it.h * 0.5));

  // 2) day numbers (items may be "24/31", "24 /31", "/31")
  const nums = [];
  for (const it of items) {
    if (!/^[\d\s/]+$/.test(it.s) || isMonthNumeral(it)) continue;
    const b = blockOf(it);
    if (!b) continue;
    const parts = it.s.split(/[\s/]+/).filter(Boolean).map(Number);
    for (const d of parts) nums.push({ ...it, m: b.m, d, col: colOf(b, it.cx), b });
  }
  for (const n of nums) if (weekday(n.m, n.d) !== n.col) warnings.push(`weekday mismatch ${ymd(n.m, n.d)} col=${n.col}`);
  for (let m = 1; m <= 12; m++) {
    const dim = new Date(Date.UTC(YEAR, m, 0)).getUTCDate();
    for (let d = 1; d <= dim; d++) {
      const c = nums.filter((n) => n.m === m && n.d === d).length;
      if (c !== 1) warnings.push(`day ${ymd(m, d)} found ${c} times`);
    }
  }

  // 3) labels → nearest day number above in the same column (same cell)
  const days = {};
  const unknown = {};
  for (const it of items) {
    if (/^[\d\s/]+$/.test(it.s) || (it.s.length === 1 && WD.includes(it.s))) continue;
    const b = blockOf(it);
    if (!b) continue;
    // "24びん・缶": a label that applies only to the 24th of a shared "24/31" cell
    const only = /^(\d{1,2})(\D+)$/.exec(it.s.replace(/\s+/g, ""));
    const codes = LABEL_MAP[only ? only[2] : it.s.replace(/\s+/g, "")];
    if (!codes) {
      unknown[it.s] = (unknown[it.s] ?? 0) + 1;
      continue;
    }
    const col = colOf(b, it.cx);
    let cands = nums.filter((n) => n.m === b.m && n.col === col && n.y <= it.y + 4 && it.y - n.y < b.step * 1.6);
    if (only) {
      cands = nums.filter((n) => n.m === b.m && n.col === col && n.d === Number(only[1]));
      warnings.push(`note: "${it.s}" → ${b.m}/${only[1]} only`);
    }
    if (!cands.length) {
      warnings.push(`no day for "${it.s}" at ${it.x.toFixed(0)},${it.y.toFixed(0)} month ${b.m}`);
      continue;
    }
    const maxY = Math.max(...cands.map((n) => n.y));
    const top = cands.filter((n) => n.y > maxY - 2);
    // a combined "24/31" item gives the label to both days
    for (const n of top) for (const c of codes) (days[ymd(n.m, n.d)] ??= new Set()).add(c);
  }
  const out = {};
  for (const k of Object.keys(days).sort()) out[k] = [...days[k]].sort().join("");

  // 4) cross-check: cell background colour vs. labels (some cells are colour-only)
  const SC = 1.5;
  const vpx = page.getViewport({ scale: SC });
  const cv = doc.canvasFactory.create(Math.ceil(vpx.width), Math.ceil(vpx.height));
  await page.render({ canvasContext: cv.context, viewport: vpx, canvas: cv.canvas }).promise;
  const img = cv.context.getImageData(0, 0, cv.canvas.width, cv.canvas.height);
  const px = (x, y) => {
    const i = (Math.round(y * SC) * img.width + Math.round(x * SC)) * 4;
    return [img.data[i], img.data[i + 1], img.data[i + 2]];
  };
  const classify = (r, g, b) => {
    if (Math.max(r, g, b) - Math.min(r, g, b) < 40) return null;
    if (r > 200 && g > 100 && g < 190 && b < 80) return "orange";
    if (r > 200 && g > 200 && b < 120) return "yellow";
    if (r < 200 && g > 200 && b < 120) return "green";
    if (r < 230 && g > 220 && b > 220) return "cyan";
    if (r > 200 && g < 170 && b > 200) return "pink";
    return null;
  };
  const colorIssues = [];
  const cellColors = {};
  for (const b of blocks) {
    const mine = nums.filter((n) => n.b === b);
    const gaps = [];
    for (const n of mine) {
      const below = mine.find((q) => q.d === n.d + 7 && q.col === n.col);
      if (below && below.y - n.y > 15) gaps.push(below.y - n.y);
    }
    gaps.sort((a, c) => a - c);
    const rowH = gaps[Math.floor(gaps.length / 2)];
    for (const n of mine) {
      const shared = mine.some((q) => q !== n && q.col === n.col && Math.abs(q.y - n.y) < rowH * 0.7);
      const x0 = b.cols[n.col] - b.step * 0.42, x1 = b.cols[n.col] + b.step * 0.42;
      const y0 = n.y - n.h * 0.8, y1 = y0 + rowH * 0.92;
      const counts = {};
      let total = 0;
      for (let yy = y0; yy < y1; yy += 1) for (let xx = x0; xx < x1; xx += 1) {
        total++;
        const c = classify(...px(xx, yy));
        if (c) counts[c] = (counts[c] ?? 0) + 1;
      }
      const colors = Object.entries(counts).filter(([, k]) => k / total > 0.05).map(([c]) => c).sort().join("+");
      const key = ymd(n.m, n.d);
      const labels = out[key] ?? "";
      cellColors[key] = { colors, shared };
      if ((colors && !labels) || (!colors && labels) || shared)
        colorIssues.push(`${key.slice(5)}(${WD[n.col]})${shared ? "[shared]" : ""} colors=${colors || "-"} labels=${labels || "-"}`);
    }
  }

  const title = items
    .filter((it) => /町|全域|地区）|^[①-⑩]$/.test(it.s) && it.y < blocks[0].y0 - 20 && it.h >= 13)
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((it) => it.s)
    .join(" ");
  return { file: basename(file), title, unknown, warnings, colorIssues, cellColors, days: out };
}

const res = [];
for (const f of process.argv.slice(2)) res.push(await extract(f));
console.log(JSON.stringify(res, null, 1));
