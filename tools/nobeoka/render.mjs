// render a crop of page 1: node render.mjs <pdf> <out.png> x0 y0 x1 y1 (PDF points, top-left origin) [scale]
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const [file, out, x0, y0, x1, y1, sc = "2.5"] = process.argv.slice(2);
const scale = Number(sc);
const doc = await getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0 }).promise;
const page = await doc.getPage(1);
const vp = page.getViewport({ scale });
const full = doc.canvasFactory.create(Math.ceil(vp.width), Math.ceil(vp.height));
await page.render({ canvasContext: full.context, viewport: vp, canvas: full.canvas }).promise;
const w = Math.ceil((x1 - x0) * scale), h = Math.ceil((y1 - y0) * scale);
const crop = doc.canvasFactory.create(w, h);
crop.context.drawImage(full.canvas, x0 * scale, y0 * scale, w, h, 0, 0, w, h);
writeFileSync(out, crop.canvas.toBuffer("image/png"));
console.log("ok", out);
