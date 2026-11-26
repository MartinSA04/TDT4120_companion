/**
 * «Verifikasjonen som krets» for TDT4120 modul 14 «NP-kompletthet».
 *
 * The one idea: a verification algorithm A that runs T steps is one logical
 * circuit. The computer's memory after each step is a row of bits, and one and
 * the same circuit M computes each row from the row above. The instance's bits
 * and the start of the working memory are locked, the certificate's bits are
 * the circuit's only free inputs, and the output bit is A's answer. «Can the
 * output be 1?» is then «is x a yes-instance?», a question about one circuit.
 *
 * System: a verifier for «is x sammensatt (a product of two integers greater
 * than 1)?». The certificate is a factor y. A divides x by y the way you do
 * long division by hand, in base 2: one step per bit of x. In step 1 it
 * subtracts 4y from r if r ≥ 4y, in step 2 it subtracts 2y if r ≥ 2y, in step
 * 3 it subtracts y if r ≥ y. r starts as x and ends as the remainder (for
 * y ≥ 1). A check after the last step answers 1 when r = 0 and 1 < y < x
 * (1 and x divide every x, so they prove nothing). Memory: a 2-bit step
 * counter s (the program counter: M reads it to know how far to shift y, and
 * adds 1), and 3-bit fields x, y and r. T = 3 steps for 3-bit numbers.
 *
 * Scene: 4 rows of memory, one per value of s (0 to 3), each 11 bit cells in
 * the fields s, x, y and r; between consecutive rows a band labelled M; under
 * the last row a band labelled «sjekk» and the output bit; the value of r in
 * decimal at the right of each row. A bit 1 is a cyan cell, as a 1 on a wire
 * in «Kan kretsen gi 1?». In the first row s, x and r are locked (muted
 * outline); y's bits have the accent outline and are transparent <button>s
 * (at least 40 px tall, over the cell and the field name) that flip the bit.
 * In the rows below, the fields M only copies (x and y) are faded. When y
 * changes, the rows below update one at a time, 220 ms apart (instant with
 * reduced motion); rows not yet updated are faded.
 *
 * A strip of 8 cells, y = 0 to 7, records each y as soon as it is set and
 * colours it once its run has been shown: grey when the output was 0, green
 * when it was 1; the current y is ringed.
 *
 * Controls: «x = 6» / «x = 7» switch the instance (a new circuit, with other
 * locked bits; the strip is cleared), «Nullstill» sets y to 0 and clears the
 * strip. One status line under the strip.
 *
 * Layout: the cell size follows the width and is capped by the height, so the
 * strip and the status line stay inside the stage at every width.
 *
 * Facts the module text uses (run() below):
 *  - x = 6, y = 2: r is 6, 6, 2, 0 and the output is 1.
 *  - x = 6: the output is 1 for y = 2 and y = 3, and 0 for every other y
 *    (y = 6 gives r = 0, but y < x fails).
 *  - x = 7: the output is 0 for all 8 values of y.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { FONT, esc } from "../steppers/_graf.js";

const MOTION = !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const T = 3;
const W3 = [4, 2, 1];
const bitsOf = (v, n) => Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1);

/** The memory after each step, and A's answer. */
export function run(x, y) {
  const rows = [{ s: 0, x, y, r: x }];
  for (let i = 1; i <= T; i++) {
    const { r } = rows[i - 1];
    const d = y << (T - i); // 4y, 2y, y
    rows.push({ s: i, x, y, r: r >= d ? r - d : r });
  }
  const out = rows[T].r === 0 && y > 1 && y < x ? 1 : 0;
  return { rows, out };
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  let x = 6;
  let y = 0;
  let res = run(x, y);
  let shown = T + 1; // rows that show the current y
  let timer = null;
  let tried = new Map([[0, 0]]);
  let lastRows = res.rows;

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

  const yBtns = W3.map((b) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.style.cssText =
      "position:absolute;left:0;top:0;margin:0;padding:0;border:0;border-radius:4px;background:transparent;" +
      "pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent";
    btn.addEventListener("click", () => setY(y ^ b), { signal });
    hits.append(btn);
    return btn;
  });

  const mk = (label, aria, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = label;
    b.setAttribute("aria-label", aria);
    b.addEventListener("click", fn, { signal });
    return b;
  };
  const pick = document.createElement("div");
  pick.setAttribute("role", "group");
  pick.setAttribute("aria-label", "Instansen x");
  pick.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2)";
  const choose = (v) => {
    x = v;
    tried = new Map();
    setY(0, true);
  };
  const b6 = mk("x = 6", "Instansen x = 6", () => choose(6));
  const b7 = mk("x = 7", "Instansen x = 7", () => choose(7));
  pick.append(b6, b7);
  const reset = mk("Nullstill", "Sett y til 0 og tøm raden med forsøk", () => {
    tried = new Map();
    setY(0, true);
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2) var(--space-4);align-items:center";
  row.append(pick, reset);
  controls.append(row);

  function setY(v, instant = false) {
    y = v;
    res = run(x, y);
    tried.set(y, res.out); // recorded now, coloured in the strip once the run has been shown
    if (timer) clearTimeout(timer);
    timer = null;
    if (instant || !MOTION) {
      shown = T + 1;
      render();
      return;
    }
    shown = 1;
    render();
    const step = () => {
      shown++;
      if (shown > T) timer = null;
      else timer = setTimeout(step, 220);
      render();
    };
    timer = setTimeout(step, 220);
  }
  signal.addEventListener("abort", () => timer && clearTimeout(timer));

  function status() {
    if (shown <= T) return { text: "Regner ut steg for steg …", color: "var(--muted)" };
    if (res.out) return { text: `Utverdien er 1 for y = ${y}.`, color: "var(--green)", bold: true };
    if (tried.size === 8 && [...tried.values()].every((o) => o === 0))
      return { text: `Ingen y gir 1 for x = ${x}.`, color: "var(--red)", bold: true };
    return { text: `Utverdien er 0 for y = ${y}.`, color: "var(--fg)" };
  }

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const LINE = Math.round(fsSm * 2);
    const RCOL = 22;
    const FG = 9; // gap between fields
    const HEAD = 20;
    const BAND = 16;
    // Rows (4), bands (3 + the check), output, strip and status must fit the height.
    const byW = (w - RCOL - 3 * FG - 16) / 11;
    const byH = (h - HEAD - 4 * BAND - 22 - 26 - LINE - 24) / 5;
    const c = Math.max(15, Math.min(30, byW, byH));
    const gridW = 11 * c + 3 * FG;
    const x0 = Math.max(8, (w - gridW - RCOL) / 2);
    const fieldX = [x0, x0 + 2 * c + FG, x0 + 5 * c + 2 * FG, x0 + 8 * c + 3 * FG];
    const fieldN = [2, 3, 3, 3];
    const top = 4 + HEAD;
    const rowY = (i) => top + i * (c + BAND);
    const checkY = rowY(T) + c + 2;
    const outY = checkY + BAND;
    const stripY = outY + c + 8;
    const f = (v) => v.toFixed(1);
    let svg = "";

    // Field names over the first row.
    const names = ["s", `x = ${x}`, `y = ${y}`, "r"];
    names.forEach((n, k) => {
      svg += `<text x="${f(fieldX[k] + (fieldN[k] * c) / 2)}" y="${f(top - 6)}" text-anchor="middle" style="fill:${k === 2 ? "var(--accent)" : "var(--muted)"};${FONT};font-weight:600">${esc(n)}</text>`;
    });

    const one = "color-mix(in srgb, var(--cyan) 48%, var(--bg))";
    const rows = res.rows.map((r, i) => (i < shown ? r : lastRows[i]));
    const band = (yy, label) => {
      svg +=
        `<rect x="${f(fieldX[0])}" y="${f(yy + 2)}" width="${f(gridW)}" height="${BAND - 4}" rx="3" ` +
        `style="fill:color-mix(in srgb, var(--muted) 26%, var(--bg));stroke:none"/>` +
        `<text x="${f(fieldX[0] + 6)}" y="${f(yy + BAND - 4.5)}" style="fill:var(--fg);${FONT};font-weight:700">${label}</text>`;
    };
    for (let i = 0; i <= T; i++) {
      const yy = rowY(i);
      const op = i < shown ? 1 : 0.35;
      const vals = [rows[i].s, rows[i].x, rows[i].y, rows[i].r];
      vals.forEach((v, k) => {
        const copied = i > 0 && (k === 1 || k === 2);
        bitsOf(v, fieldN[k]).forEach((b, j) => {
          const cx = fieldX[k] + j * c;
          const tap = i === 0 && k === 2;
          const locked = i === 0 && k !== 2;
          svg +=
            `<g opacity="${copied ? op * 0.45 : op}"><rect x="${f(cx + 1)}" y="${f(yy)}" width="${f(c - 2)}" height="${f(c - 2)}" rx="3" ` +
            `style="fill:${b ? one : "var(--bg)"};stroke:${tap ? "var(--accent)" : locked ? "var(--muted)" : "var(--border)"}" stroke-width="${tap ? 2 : locked ? 1.6 : 1}"/>` +
            `<text x="${f(cx + c / 2 - 1)}" y="${f(yy + c / 2 + 3)}" text-anchor="middle" style="fill:${b ? "var(--fg)" : "var(--muted)"};${FONT}">${b}</text></g>`;
        });
      });
      svg += `<text x="${f(fieldX[3] + 3 * c + 6)}" y="${f(yy + c / 2 + 3)}" style="fill:var(--muted);${FONT};opacity:${op}">${rows[i].r}</text>`;
      if (i < T) band(yy + c - 2, "M");
    }
    band(checkY - 2, "sjekk");

    // The output bit, under the r field.
    const done = shown > T;
    const ob = done ? res.out : null;
    const ox = fieldX[3] + c;
    svg +=
      `<text x="${f(ox - 8)}" y="${f(outY + c / 2 + 4)}" text-anchor="end" style="fill:var(--muted);${FONT}">utverdi</text>` +
      `<rect x="${f(ox)}" y="${f(outY)}" width="${f(c - 2)}" height="${f(c - 2)}" rx="4" ` +
      `style="fill:${ob === 1 ? "color-mix(in srgb, var(--green) 30%, var(--bg))" : "var(--bg)"};stroke:${ob === 1 ? "var(--green)" : "var(--muted)"}" stroke-width="2"/>` +
      `<text x="${f(ox + c / 2 - 1)}" y="${f(outY + c / 2 + 3)}" text-anchor="middle" style="fill:var(--fg);${FONT};font-weight:700">${ob ?? "·"}</text>`;

    // The strip of y values tried.
    const sw = Math.min(34, (w - 16) / 8);
    const sx = (w - 8 * sw) / 2;
    for (let v = 0; v < 8; v++) {
      const t2 = v === y && !done ? undefined : tried.get(v);
      const cur = v === y && done;
      const fill = t2 === 1 ? "color-mix(in srgb, var(--green) 30%, var(--bg))" : t2 === 0 ? "color-mix(in srgb, var(--muted) 26%, var(--bg))" : "var(--bg)";
      svg +=
        `<rect x="${f(sx + v * sw + 1)}" y="${f(stripY)}" width="${f(sw - 2)}" height="22" rx="3" ` +
        `style="fill:${fill};stroke:${cur ? "var(--accent)" : t2 === 1 ? "var(--green)" : "var(--border)"}" stroke-width="${cur ? 2.2 : 1}"/>` +
        `<text x="${f(sx + v * sw + sw / 2)}" y="${f(stripY + 15)}" text-anchor="middle" style="fill:${t2 == null ? "var(--muted)" : "var(--fg)"};${FONT}">${v}</text>`;
    }

    const st = status();
    svg +=
      `<text x="${f(Math.max(8, sx))}" y="${f(stripY + 22 + LINE * 0.8)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)` +
      `${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;
    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;

    // Tap targets for y's bits: the cell and the field name above it, at least 40 px tall.
    yBtns.forEach((btn, j) => {
      const tall = Math.max(40, c + 18);
      btn.style.transform = `translate(${f(fieldX[2] + j * c)}px, ${f(rowY(0) + c - tall)}px)`;
      btn.style.width = `${c.toFixed(0)}px`;
      btn.style.height = `${tall.toFixed(0)}px`;
      btn.setAttribute("aria-label", `Biten for ${W3[j]} i y, nå ${bitsOf(y, 3)[j]}. Trykk for å snu den`);
    });
    b6.setAttribute("aria-pressed", String(x === 6));
    b7.setAttribute("aria-pressed", String(x === 7));
    if (done) {
      live.textContent = st.text;
      lastRows = res.rows;
    }
  }

  onResize(render);
  render();
}
