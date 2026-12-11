import { readFileSync, writeFileSync } from "node:fs";
const all = JSON.parse(readFileSync("all.json", "utf8"));
const src = readFileSync("gen.mjs", "utf8");
const MAP = eval("(" + /const MAP = (\{[\s\S]*?\});/.exec(src)[1] + ")");
const FIX = eval("(" + /const FIX = (\{[\s\S]*?\});/.exec(src)[1] + ")");
const BITS = { B: 1, U: 2, C: 4, P: 8, R: 16 };
const CH = "0123456789abcdefghijklmnopqrstuv";
const out = {};
for (const cal of all) {
  const key = MAP[cal.file.slice(-10)];
  const days = {};
  for (const [d, codes] of Object.entries(cal.days)) days[d] = new Set(codes);
  for (const [d, c, op] of FIX[key] ?? []) { days[d] ??= new Set(); op > 0 ? days[d].add(c) : days[d].delete(c); }
  let s = "";
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 0, 1); t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10);
    let v = 0;
    for (const c of days[d] ?? []) v |= BITS[c];
    s += CH[v];
  }
  out[key] = s;
}
const ordered = Object.fromEntries(Object.values(MAP).map((k) => [k, out[k]]));
writeFileSync(process.argv[2], JSON.stringify({
  _about: "延岡市 令和8年 地区別ごみカレンダー（23枚）の各日の収集区分。PDFの文字とセルの色で照合して読み取ったもの。1文字=1日（2026-01-01から365日）、値はビットの和を32進数で表す: 1=燃やすごみ 2=燃やさないごみ・粗大ごみ 4=びん・缶 8=ペットボトル・プラスチック製容器包装 16=古紙・古布",
  districts: ordered,
}, null, 1) + "\n");
console.log(Object.keys(ordered).length, Object.values(ordered)[0].length);
