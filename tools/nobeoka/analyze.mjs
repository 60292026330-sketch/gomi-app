// Infer weekly / nth-weekday rules from extracted day labels, and list deviations.
import { readFileSync } from "node:fs";
const all = JSON.parse(readFileSync(process.argv[2], "utf8"));
const YEAR = 2026;
const WD = "日月火水木金土";
const NAMES = { B: "可燃", U: "不燃粗大", C: "びん缶", P: "ペットプラ", R: "古紙古布" };

const dates = [];
for (let t = Date.UTC(YEAR, 0, 1); t < Date.UTC(YEAR + 1, 0, 1); t += 864e5) {
  const d = new Date(t);
  dates.push({ s: d.toISOString().slice(0, 10), wd: d.getUTCDay(), nth: Math.floor((d.getUTCDate() - 1) / 7) + 1 });
}

const results = [];
for (const cal of all) {
  const rules = {};
  const exceptions = [];
  for (const code of Object.keys(NAMES)) {
    // presence matrix
    const stat = {};
    for (const d of dates) {
      const k = `${d.wd}-${d.nth}`;
      stat[k] ??= { on: 0, n: 0 };
      stat[k].n++;
      if ((cal.days[d.s] ?? "").includes(code)) stat[k].on++;
    }
    const sel = {}; // wd -> [nths]
    for (let wd = 0; wd < 7; wd++) {
      for (let nth = 1; nth <= 5; nth++) {
        const s = stat[`${wd}-${nth}`];
        if (s && s.on / s.n >= 0.5) (sel[wd] ??= []).push(nth);
      }
    }
    const wds = Object.keys(sel).map(Number);
    if (!wds.length) continue;
    const parts = [];
    const weekly = wds.filter((wd) => sel[wd].length === 5 || (sel[wd].length === 4 && !sel[wd].includes(5) && stat[`${wd}-5`].on > 0));
    const nthWds = wds.filter((wd) => !weekly.includes(wd));
    // a weekday is "weekly" if all 1-4 nth are on (5th may be anything → measured)
    const isWeekly = (wd) => [1, 2, 3, 4].every((n) => sel[wd].includes(n)) && (sel[wd].includes(5) || stat[`${wd}-5`].on / stat[`${wd}-5`].n >= 0.5);
    const W = wds.filter(isWeekly);
    const N = wds.filter((wd) => !isWeekly(wd));
    if (W.length) parts.push(W.map((wd) => WD[wd]).join("・"));
    for (const wd of N) parts.push(`第${sel[wd].join("・")}${WD[wd]}`);
    rules[code] = parts;
    const predicted = (d) => W.includes(d.wd) || (N.includes(d.wd) && sel[d.wd].includes(d.nth));
    for (const d of dates) {
      const on = (cal.days[d.s] ?? "").includes(code);
      const p = predicted(d);
      if (on && !p) exceptions.push([d.s, code, "add"]);
      if (!on && p) exceptions.push([d.s, code, "skip"]);
    }
  }
  results.push({ file: cal.file.slice(-10), title: cal.title.slice(0, 40), rules, exceptions });
}
for (const r of results) {
  console.log(`\n== ${r.file} ${r.title}`);
  for (const [c, p] of Object.entries(r.rules)) console.log(`  ${NAMES[c]}: ${p.join(" + ")}`);
  console.log("  exceptions:", r.exceptions.map((e) => `${e[0].slice(5)}${e[1]}${e[2] === "add" ? "+" : "-"}`).join(" "));
}
