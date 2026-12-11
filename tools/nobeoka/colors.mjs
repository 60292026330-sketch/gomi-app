// For each day cell, classify the dominant background color and compare with extracted labels.
// usage: node colors.mjs all.json <pdf>...
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
const all = JSON.parse(readFileSync(process.argv[2], "utf8"));
const YEAR = 2026, WD = "日月火水木金土", SC = 1.5;
const half = (s) => s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
function classify(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx - mn < 40) return null; // white/gray/black
  if (r > 200 && g > 100 && g < 190 && b < 80) return "orange";
  if (r > 200 && g > 200 && b < 120) return "yellow";
  if (r < 200 && g > 200 && b < 120) return "green";
  if (r < 230 && g > 220 && b > 220) return "cyan";
  if (r > 200 && g < 170 && b > 200) return "pink";
  return `rgb${r},${g},${b}`;
}
for (const file of process.argv.slice(3)) {
  const cal = all.find((c) => c.file === basename(file));
  const doc = await getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0 }).promise;
  const page = await doc.getPage(1);
  const vp1 = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: SC });
  const cv = doc.canvasFactory.create(Math.ceil(vp.width), Math.ceil(vp.height));
  await page.render({ canvasContext: cv.context, viewport: vp, canvas: cv.canvas }).promise;
  const img = cv.context.getImageData(0, 0, cv.canvas.width, cv.canvas.height);
  const px = (x, y) => { const i = (Math.round(y * SC) * img.width + Math.round(x * SC)) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2]]; };
  const tc = await page.getTextContent();
  const items = tc.items.filter((it) => it.str.trim()).map((it) => ({ s: half(it.str.trim()), x: it.transform[4], y: vp1.height - it.transform[5], h: it.height, w: it.width })).map((it) => ({ ...it, cx: it.x + it.w / 2 }));
  // weekday headers → blocks (same as extract)
  const wdItems = items.filter((it) => it.s.length === 1 && WD.includes(it.s) && it.h < 12.5).sort((a, b) => a.y - b.y);
  const rows = [];
  for (const it of wdItems) { const r = rows.find((r) => Math.abs(r.y - it.y) < 2.5); if (r) r.items.push(it); else rows.push({ y: it.y, items: [it] }); }
  const blocks = [];
  for (const r of rows) { const seq = r.items.sort((a, b) => a.x - b.x); for (let k = 0; k + 7 <= seq.length;) { const run = seq.slice(k, k + 7); if (run.map((q) => q.s).join("") === WD) { blocks.push({ y: r.y, cols: run.map((q) => q.cx) }); k += 7; } else k++; } }
  blocks.sort((a, b) => a.y - b.y || a.cols[0] - b.cols[0]);
  const issues = [];
  blocks.forEach((b, idx) => {
    const m = idx + 1;
    const step = (b.cols[6] - b.cols[0]) / 6;
    const first = new Date(Date.UTC(YEAR, m - 1, 1)).getUTCDay();
    const dim = new Date(Date.UTC(YEAR, m, 0)).getUTCDate();
    const nRows = Math.ceil((first + dim) / 7);
    // grid rows: header bottom → find row tops from day-number items of week starts is complex; use uniform rows
    const top = b.y + 4;
    // bottom = next block header or estimate 5 rows * rowH ; estimate rowH from step
    const rowH = step * 1.04;
    for (let d = 1; d <= dim; d++) {
      const cell = first + d - 1;
      let row = Math.floor(cell / 7);
      if (row >= 5) row = 4; // 24/31 style shared rows
      const col = cell % 7;
      const cx = b.cols[col];
      const y0 = top + row * rowH, y1 = y0 + rowH;
      const counts = {};
      for (let yy = y0 + 2; yy < y1 - 2; yy += 1.2) for (let xx = cx - step * 0.42; xx < cx + step * 0.42; xx += 1.2) { const c = classify(...px(xx, yy)); if (c) counts[c] = (counts[c] ?? 0) + 1; }
      const total = ((y1 - y0 - 4) / 1.2) * ((step * 0.84) / 1.2);
      const colors = Object.entries(counts).filter(([c, n]) => n / total > 0.04 && !c.startsWith("rgb")).map(([c]) => c).sort();
      const key = `${YEAR}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const labels = cal.days[key] ?? "";
      if (colors.length && !labels) issues.push(`${key.slice(5)}(${WD[col]}) colors=${colors.join("+")} labels=-`);
      if (!colors.length && labels) issues.push(`${key.slice(5)}(${WD[col]}) colors=- labels=${labels}`);
    }
  });
  console.log(`== ${basename(file).slice(-10)} ${cal.title.slice(0, 20)}: ${issues.length ? issues.join(" | ") : "ok"}`);
}
