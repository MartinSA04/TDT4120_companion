/**
 * «Delsum fra en formel» for TDT4120 modul 15 «NP-komplette problemer».
 *
 * The one idea: 3-CNF-SAT reduces to SUBSET-SUM with numbers written in the
 * decimal system, one digit per variable and one per disjunksjon. No digit
 * position can sum to more than 6, so there are no carries and each position
 * can be read alone. A variable's digit in t is 1, so exactly one of v_i and
 * v_i′ is taken: a truth value. A disjunksjon's digit in t is 4; the literals
 * give it 0 to 3, and the slack numbers s_j and s_j′ can add at most 3, so it
 * reaches 4 only when at least one literal is true.
 *
 * System: the lecture's formula (forelesning 14, slides 136–148, and CLRS
 * figure 34.19), φ = (x1 ∨ ¬x2 ∨ ¬x3) ∧ (¬x1 ∨ ¬x2 ∨ ¬x3) ∧ (¬x1 ∨ ¬x2 ∨ x3)
 * ∧ (x1 ∨ x2 ∨ x3), and its 14 numbers v1, v1′, …, v3′, s1, s1′, …, s4′ with
 * t = 1114444. Satisfying assignments (x1 x2 x3): 001, 010, 100, 101
 * (review/facts.mjs); 111 makes the second disjunksjon false.
 *
 * Controls: tap a row to take the number or drop it. Taken rows are tinted in
 * the accent. Under the table the sum of the taken numbers is written digit
 * by digit above t; a digit that matches t is green. When exactly one of v_i
 * and v_i′ is taken for every i, the formula above marks its true literals
 * green and its false ones faint. «Nullstill» drops every number.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { esc } from "../steppers/_graf.js";
import { lit, tokens } from "./_formel.js";

const PHI = [
  [1, -2, -3],
  [-1, -2, -3],
  [-1, -2, 3],
  [1, 2, 3],
];
const NV = 3;
const NC = PHI.length;
/** The 14 numbers: label tokens and digits (variables first, then disjunksjoner). */
const ROWS = [];
for (let i = 1; i <= NV; i++)
  for (const neg of [false, true]) {
    const d = Array(NV + NC).fill(0);
    d[i - 1] = 1;
    PHI.forEach((c, j) => {
      if (c.includes(neg ? -i : i)) d[NV + j] = 1;
    });
    ROWS.push({ id: `v${i}${neg ? "'" : ""}`, label: [neg ? "v" : "v", i], prime: neg, digits: d, aria: `v${i}${neg ? "′" : ""}` });
  }
for (let j = 1; j <= NC; j++)
  for (const two of [false, true]) {
    const d = Array(NV + NC).fill(0);
    d[NV + j - 1] = two ? 2 : 1;
    ROWS.push({ id: `s${j}${two ? "'" : ""}`, label: ["s", j], prime: two, digits: d, aria: `s${j}${two ? "′" : ""}` });
  }
const T = [1, 1, 1, 4, 4, 4, 4];

export default function init({ stage, controls, getSize, onResize, signal }) {
  let taken = new Set();

  stage.setAttribute("role", "group");
  stage.style.position = "relative";
  const art = document.createElement("div");
  art.setAttribute("aria-hidden", "true");
  art.style.cssText = "position:absolute;inset:0";
  const hits = document.createElement("div");
  hits.style.cssText = "position:absolute;inset:0;pointer-events:none";
  const live = document.createElement("p");
  live.className = "sr-only";
  live.setAttribute("aria-live", "polite");
  stage.replaceChildren(art, hits, live);

  const rowBtns = ROWS.map((r) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.cssText =
      "position:absolute;left:0;top:0;margin:0;padding:0;border:0;border-radius:4px;background:transparent;" +
      "pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent";
    b.addEventListener("click", () => {
      taken = new Set(taken);
      if (taken.has(r.id)) taken.delete(r.id);
      else taken.add(r.id);
      render();
    }, { signal });
    hits.append(b);
    return b;
  });

  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "sim-btn";
  reset.textContent = "Nullstill";
  reset.setAttribute("aria-label", "Ta bort alle tallene");
  reset.addEventListener("click", () => {
    taken = new Set();
    render();
  }, { signal });
  controls.append(reset);

  /** x[i] = 1 / 0 when exactly one of v_i, v_i′ is taken, else null. */
  function assignment() {
    const x = [null];
    for (let i = 1; i <= NV; i++) {
      const a = taken.has(`v${i}`);
      const b = taken.has(`v${i}'`);
      x.push(a !== b ? (a ? 1 : 0) : null);
    }
    return x;
  }

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const STATUS = Math.round(fsSm * 2.4);
    const sums = T.map((_, k) => ROWS.filter((r) => taken.has(r.id)).reduce((s, r) => s + r.digits[k], 0));
    const x = assignment();
    const f = (v) => v.toFixed(1);

    // Layout: the formula on top (one line when wide, two on a phone), the table under it.
    const wide = w >= 620;
    const FL = Math.round(fsSm * 1.6);
    const formH = (wide ? 1 : 2) * FL + 8;
    const tableTop = formH + 6;
    const nRows = ROWS.length + 3; // header, 14 numbers, sum, t
    const RH = Math.max(17, Math.min(24, (h - STATUS - tableTop - 10) / nRows));
    const LW = 40;
    const CW = Math.min(46, (w - LW - 24) / 7);
    const tw = LW + 7 * CW + 8;
    const x0 = (w - tw) / 2;
    const cx = (k) => x0 + LW + 8 + (k + 0.5) * CW + (k >= NV ? 6 : 0);
    let svg = "";

    // The formula, each disjunksjon followed by its number.
    const litTok = (l) => {
      const v = x[Math.abs(l)];
      const tok = tokens([lit(l)], 3);
      if (v == null) return `<tspan>${tok}</tspan>`;
      const truth = l > 0 ? v === 1 : v === 0;
      return `<tspan style="fill:${truth ? "var(--green)" : "var(--muted)"};${truth ? "font-weight:700" : "opacity:0.7"}">${tok}</tspan>`;
    };
    const clause = (c, j) => `<tspan>(</tspan>${c.map(litTok).join("<tspan> ∨ </tspan>")}<tspan>)</tspan><tspan style="fill:var(--muted);font-size:0.8em"> ${j + 1}</tspan>`;
    const lines = wide ? [[0, 1, 2, 3]] : [[0, 1], [2, 3]];
    lines.forEach((ln, li) => {
      const y = FL * (li + 0.85) + 2;
      const parts = ln.map((j) => clause(PHI[j], j)).join("<tspan>  ∧  </tspan>");
      const tail = li < lines.length - 1 ? "<tspan>  ∧</tspan>" : "";
      svg += `<text x="${f(w / 2)}" y="${f(y)}" text-anchor="middle" style="fill:var(--fg);font-size:var(--text-sm)">${parts}${tail}</text>`;
    });

    // Column heads.
    const hy = tableTop + RH * 0.7;
    for (let k = 0; k < 7; k++) {
      const head = k < NV ? tokens([["x", k + 1]], 3) : `<tspan style="fill:var(--muted)">${k - NV + 1}</tspan>`;
      svg += `<text x="${f(cx(k))}" y="${f(hy)}" text-anchor="middle" style="fill:var(--fg);font-size:var(--text-sm)">${head}</text>`;
    }
    // A thin rule between the variable digits and the disjunksjon digits.
    const ruleX = (cx(NV - 1) + cx(NV)) / 2;
    svg += `<path d="M${f(ruleX)} ${f(tableTop + 4)} V${f(tableTop + RH * (ROWS.length + 3) + 4)}" style="stroke:var(--border)" stroke-width="1"/>`;

    // The numbers.
    const rowsY = [];
    ROWS.forEach((r, i) => {
      const y = tableTop + RH * (i + 1);
      rowsY.push(y);
      const on = taken.has(r.id);
      if (on) svg += `<rect x="${f(x0)}" y="${f(y + 1)}" width="${f(tw)}" height="${f(RH - 2)}" rx="4" style="fill:color-mix(in srgb, var(--accent) 16%, var(--bg));stroke:var(--accent)" stroke-width="1.4"/>`;
      if (i === 6) svg += `<path d="M${f(x0)} ${f(y)} H${f(x0 + tw)}" style="stroke:var(--border)" stroke-width="1"/>`;
      const ty = y + RH * 0.7;
      svg += `<text x="${f(x0 + LW)}" y="${f(ty)}" text-anchor="end" style="fill:var(--fg);font-size:var(--text-sm)${on ? ";font-weight:700" : ""}">${tokens([r.label], 3)}${r.prime ? '<tspan dx="1">′</tspan>' : ""}</text>`;
      r.digits.forEach((d, k) => {
        svg += `<text x="${f(cx(k))}" y="${f(ty)}" text-anchor="middle" style="fill:${d ? "var(--fg)" : "var(--muted)"};font-family:var(--font-mono);font-size:var(--text-sm)${d ? ";font-weight:700" : ";opacity:0.6"}">${d}</text>`;
      });
    });

    // Sum and t.
    const sy = tableTop + RH * (ROWS.length + 1);
    svg += `<path d="M${f(x0)} ${f(sy + 2)} H${f(x0 + tw)}" style="stroke:var(--fg)" stroke-width="1.4"/>`;
    const ok = sums.every((v, k) => v === T[k]);
    const sty = sy + RH * 0.75;
    svg += `<text x="${f(x0 + LW)}" y="${f(sty)}" text-anchor="end" style="fill:var(--fg);font-size:var(--text-sm)">sum</text>`;
    sums.forEach((v, k) => {
      const match = v === T[k];
      svg += `<text x="${f(cx(k))}" y="${f(sty)}" text-anchor="middle" style="fill:${match ? "var(--green)" : "var(--fg)"};font-family:var(--font-mono);font-size:var(--text-sm);font-weight:700">${v}</text>`;
      if (match) svg += `<path d="M${f(cx(k) - 7)} ${f(sty + 4)} h14" style="stroke:var(--green)" stroke-width="2"/>`;
    });
    const tty = sy + RH * 1.75;
    svg += `<text x="${f(x0 + LW)}" y="${f(tty)}" text-anchor="end" style="fill:var(--fg);font-size:var(--text-sm);font-style:italic">t</text>`;
    T.forEach((v, k) => {
      svg += `<text x="${f(cx(k))}" y="${f(tty)}" text-anchor="middle" style="fill:var(--fg);font-family:var(--font-mono);font-size:var(--text-sm)">${v}</text>`;
    });

    let st;
    if (!taken.size) st = { text: "Trykk på et tall for å ta det med.", color: "var(--muted)" };
    else if (ok) st = { text: "Delsummen er t.", color: "var(--green)", bold: true };
    else if (sums.some((v, k) => v > T[k])) st = { text: "Et siffer er for stort.", color: "var(--red)", bold: true };
    else st = { text: "Delsummen er ikke t ennå.", color: "var(--fg)" };
    svg += `<text x="${f(x0)}" y="${f(h - STATUS / 2 + fsSm * 0.35)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;

    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;
    ROWS.forEach((r, i) => {
      const b = rowBtns[i];
      b.style.transform = `translate(${f(x0)}px, ${f(rowsY[i])}px)`;
      b.style.width = `${f(tw)}px`;
      b.style.height = `${f(RH)}px`;
      b.setAttribute("aria-pressed", String(taken.has(r.id)));
      b.setAttribute("aria-label", `${r.aria}: sifrene ${r.digits.join(" ")}`);
    });
    reset.disabled = !taken.size;
    live.textContent = `${st.text} Summen har sifrene ${sums.join(" ")}.`;
  }

  onResize(render);
  render();
}
