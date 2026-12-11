// Dump text items with positions from a PDF (first page)
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";

const file = process.argv[2];
const data = new Uint8Array(readFileSync(file));
const doc = await getDocument({ data, verbosity: 0 }).promise;
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
const tc = await page.getTextContent();
const items = tc.items
  .filter((it) => it.str.trim())
  .map((it) => ({ s: it.str, x: +it.transform[4].toFixed(1), y: +(vp.height - it.transform[5]).toFixed(1), h: +it.height.toFixed(1), w: +it.width.toFixed(1) }));
console.log(JSON.stringify({ w: vp.width, h: vp.height, n: items.length }));
for (const it of items.sort((a, b) => a.y - b.y || a.x - b.x)) console.log(`${it.y}\t${it.x}\t${it.h}\t${it.w}\t${it.s}`);
