// Build district rules + exceptions for Nobeoka from extracted calendars (with manual fixes).
import { readFileSync } from "node:fs";
const all = JSON.parse(readFileSync(process.argv[2], "utf8"));
const YEAR = 2026;
const WD = "日月火水木金土";
const KIND = { B: "burnable", U: "unburnable", C: "can_bottle", P: "plastic", R: "resource" };

// file suffix → district
const MAP = {
  "9u1vpq.pdf": "old-1", "65avx3.pdf": "old-2", "ucjrna.pdf": "old-3", "modjre.pdf": "old-4", "1e9rrj.pdf": "old-5",
  "wbbshl.pdf": "old-6", "jye7e5.pdf": "old-7", "a4wms4.pdf": "old-8", "tqjued.pdf": "old-9", "h7qy89.pdf": "old-10",
  "cil0dc.pdf": "kitakata-1", "ld7uxu.pdf": "kitakata-2", "x2ylx3.pdf": "kitakata-3", "z20put.pdf": "kitakata-4",
  "gz4yug.pdf": "kitakata-5", "x4660u.pdf": "kitakata-6", "430fhp.pdf": "kitakata-7",
  "3495e0.pdf": "kitaura",
  "sn5zjl.pdf": "kitagawa-1", "uli0uo.pdf": "kitagawa-2", "4moepp.pdf": "kitagawa-3", "9izo0r.pdf": "kitagawa-4", "yccksd.pdf": "kitagawa-5",
};
// checked by eye on the rendered calendars (colour-only cells / tiny labels in shared 24/31 cells)
const FIX = {
  kitaura: [["2026-08-24", "B", +1], ["2026-08-31", "B", +1]],
  "kitakata-2": [["2026-08-31", "B", +1]],
  "old-9": [["2026-08-17", "C", -1], ["2026-08-24", "C", +1]],
};

const dates = [];
for (let t = Date.UTC(YEAR, 0, 1); t < Date.UTC(YEAR + 1, 0, 1); t += 864e5) {
  const d = new Date(t);
  dates.push({ s: d.toISOString().slice(0, 10), wd: d.getUTCDay(), nth: Math.floor((d.getUTCDate() - 1) / 7) + 1 });
}

const out = {};
for (const cal of all) {
  const key = MAP[cal.file.slice(-10)];
  if (!key) throw new Error(`unmapped ${cal.file}`);
  const days = {};
  for (const [d, codes] of Object.entries(cal.days)) days[d] = new Set(codes);
  for (const [d, c, op] of FIX[key] ?? []) {
    days[d] ??= new Set();
    if (op > 0) days[d].add(c);
    else days[d].delete(c);
  }
  const rules = {};
  const exceptions = [];
  for (const [code, kind] of Object.entries(KIND)) {
    const stat = {};
    for (const d of dates) {
      const k = `${d.wd}-${d.nth}`;
      stat[k] ??= { on: 0, n: 0 };
      stat[k].n++;
      if (days[d.s]?.has(code)) stat[k].on++;
    }
    const sel = {};
    for (let wd = 0; wd < 7; wd++)
      for (let nth = 1; nth <= 5; nth++) if (stat[`${wd}-${nth}`].on / stat[`${wd}-${nth}`].n >= 0.5) (sel[wd] ??= []).push(nth);
    const wds = Object.keys(sel).map(Number);
    if (!wds.length) continue;
    const isWeekly = (wd) => [1, 2, 3, 4, 5].every((n) => sel[wd].includes(n));
    const W = wds.filter(isWeekly);
    const N = wds.filter((wd) => !isWeekly(wd));
    if (W.length && N.length) throw new Error(`${key}/${kind}: mixed weekly+nth`);
    if (N.length > 1) throw new Error(`${key}/${kind}: nth on several weekdays`);
    rules[kind] = W.length ? W.map((wd) => WD[wd]).join("・") : `第${sel[N[0]].join("・")}${WD[N[0]]}`;
    const predicted = (d) => W.includes(d.wd) || (N.includes(d.wd) && sel[d.wd].includes(d.nth));
    for (const d of dates) {
      const on = !!days[d.s]?.has(code);
      if (on !== predicted(d)) exceptions.push([d.s, kind, on ? "add" : "skip"]);
    }
  }
  // fold "every kind skipped on the same day" into "*"
  const byDate = {};
  for (const e of exceptions) (byDate[e[0]] ??= []).push(e);
  const folded = [];
  for (const [date, list] of Object.entries(byDate).sort()) {
    const scheduled = Object.keys(rules).filter((kind) => {
      const r = rules[kind];
      const d = dates.find((x) => x.s === date);
      const m = /^第([\d・]+)(.)$/.exec(r);
      return m ? WD[d.wd] === m[2] && m[1].split("・").map(Number).includes(d.nth) : r.includes(WD[d.wd]);
    });
    const skips = list.filter((e) => e[2] === "skip").map((e) => e[1]);
    if (scheduled.length > 1 && skips.length === scheduled.length && list.length === skips.length) folded.push([date, "*", "skip"]);
    else folded.push(...list);
  }
  out[key] = { rules, exceptions: folded, title: cal.title };
}
if (process.argv[3] === "--json") { console.log(JSON.stringify(out)); process.exit(0); }
const order = Object.values(MAP);
for (const k of order) {
  const { rules, exceptions } = out[k];
  console.log(`  ${k}: rules: ${JSON.stringify(rules)},`);
  console.log(`    exceptions: ${JSON.stringify(exceptions)},`);
}
