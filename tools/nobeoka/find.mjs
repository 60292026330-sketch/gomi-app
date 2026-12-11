import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";
const doc = await getDocument({ data: new Uint8Array(readFileSync(process.argv[2])), verbosity: 0 }).promise;
const page = await doc.getPage(1);
const vp = page.getViewport({ scale: 1 });
const tc = await page.getTextContent();
for (const it of tc.items) if (it.str.includes(process.argv[3])) console.log(JSON.stringify(it.str), [...it.str].map(c=>c.codePointAt(0).toString(16)).join(" "), (vp.height - it.transform[5]).toFixed(1), it.transform[4].toFixed(1), it.height.toFixed(1));
