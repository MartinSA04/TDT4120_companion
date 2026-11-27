/**
 * «Fra krets til formel» for TDT4120 modul 15 «NP-komplette problemer».
 *
 * The one idea: CIRCUIT-SAT reduces to SAT with one variable per wire and one
 * ledd per gate. The formula φ is true exactly when every wire has the value
 * its gate computes and the output wire is 1, so φ can be made true exactly
 * when the circuit can give 1.
 *
 * System: krets 1 from module 14's sim «Kan kretsen gi 1?». Inputs x1, x2,
 * x3; x4 = ¬x2; x5 = x1 ∧ x4; x6 = x2 ∨ x3; x7 = x5 ∧ x6, the output. x2
 * splits and feeds two gates. Under the circuit (beside it on a wide screen)
 * stands φ = x7 ∧ (x4 ↔ ¬x2) ∧ (x5 ↔ (x1 ∧ x4)) ∧ (x6 ↔ (x2 ∨ x3)) ∧
 * (x7 ↔ (x5 ∧ x6)), one ledd per row.
 *
 * Controls: every wire has a value box, and tapping it flips that variable;
 * all seven are free, as in φ. «Regn ut portene» sets x4 … x7 to what the
 * gates compute from the inputs. «Nullstill» sets all seven to 0.
 *
 * Drawing: as krets.js, a wire with value 1 is solid cyan, with 0 dashed
 * muted. A ledd that is false is red with ✗, a true one has a green ✓; the
 * gate of a false ledd and the box of its wire get a red outline. Never by
 * colour alone: ✓/✗ and dashes carry the same information.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { FONT, esc } from "../steppers/_graf.js";

const W0 = 384;
const H0 = 196;
// Gates: left x, centre y, width, height.
const G = {
  N: { x: 92, y: 74, w: 38, h: 28, kind: "not", out: 4 },
  A: { x: 196, y: 44, w: 50, h: 40, kind: "and", out: 5 },
  O: { x: 150, y: 152, w: 50, h: 40, kind: "or", out: 6 },
  Z: { x: 292, y: 100, w: 50, h: 40, kind: "and", out: 7 },
};
const YIN = [30, 104, 170];
/** Wires: the variable they carry and a polyline in design coordinates. */
const WIRES = [
  { v: 1, pts: [[44, 30], [196, 30], [196, 34]] },
  { v: 2, pts: [[44, 104], [70, 104]] },
  { v: 2, pts: [[70, 104], [70, 74], [92, 74]] },
  { v: 2, pts: [[70, 104], [70, 142], [156, 142]] },
  { v: 3, pts: [[44, 170], [156, 170], [156, 162], [159, 162]] },
  { v: 4, pts: [[130, 74], [176, 74], [176, 54], [196, 54]] },
  { v: 5, pts: [[246, 44], [264, 44], [264, 90], [292, 90]] },
  { v: 6, pts: [[200, 152], [264, 152], [264, 110], [292, 110]] },
  { v: 7, pts: [[342, 100], [354, 100]] },
];
/** Value boxes of the inner wires: centre, and where the name goes. */
const BOX = {
  4: { x: 153, y: 74, name: "above" },
  5: { x: 264, y: 66, name: "left" },
  6: { x: 264, y: 132, name: "left" },
  7: { x: 366, y: 100, name: "above" },
};

/** The value each gate computes from the current wire values. */
function gateValue(k, x) {
  if (k === 4) return 1 - x[2];
  if (k === 5) return x[1] & x[4];
  if (k === 6) return x[2] | x[3];
  return x[5] & x[6];
}

/** The ledd of φ: tokens for the text, and whether it is true. */
function ledd(x) {
  const eq = (k) => x[k] === gateValue(k, x);
  return [
    { tok: [["x", 7]], ok: x[7] === 1, wire: 7, head: true },
    { tok: ["(", ["x", 4], " ↔ ¬", ["x", 2], ")"], ok: eq(4), wire: 4 },
    { tok: ["(", ["x", 5], " ↔ (", ["x", 1], " ∧ ", ["x", 4], "))"], ok: eq(5), wire: 5 },
    { tok: ["(", ["x", 6], " ↔ (", ["x", 2], " ∨ ", ["x", 3], "))"], ok: eq(6), wire: 6 },
    { tok: ["(", ["x", 7], " ↔ (", ["x", 5], " ∧ ", ["x", 6], "))"], ok: eq(7), wire: 7 },
  ];
}

/** SVG text content for tokens; ["x", 7] is x with subscript 7. */
function tokens(tok) {
  let s = "";
  let down = false; // the last tspan was a subscript, so the next one moves back up
  for (const t of tok) {
    const up = down ? ' dy="-4"' : "";
    if (typeof t === "string") {
      s += `<tspan${up}>${esc(t)}</tspan>`;
      down = false;
    } else {
      s += `<tspan${up} style="font-style:italic">${t[0]}</tspan><tspan dy="4" style="font-size:0.72em">${t[1]}</tspan>`;
      down = true;
    }
  }
  if (down) s += `<tspan dy="-4"> </tspan>`;
  return s;
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  let x = [null, 0, 0, 0, 0, 0, 0, 0];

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

  const boxBtns = new Map();
  for (let k = 1; k <= 7; k++) {
    const b = document.createElement("button");
    b.type = "button";
    b.style.cssText =
      "position:absolute;left:0;top:0;margin:0;padding:0;border:0;border-radius:6px;background:transparent;" +
      "pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent";
    b.addEventListener("click", () => {
      x = x.map((v, i) => (i === k ? 1 - v : v));
      render();
    }, { signal });
    hits.append(b);
    boxBtns.set(k, b);
  }

  const mk = (label, aria, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = label;
    b.setAttribute("aria-label", aria);
    b.addEventListener("click", fn, { signal });
    return b;
  };
  const compute = mk("Regn ut portene", "Sett x4 til x7 til verdiene portene gir", () => {
    const y = [...x];
    for (const k of [4, 5, 6, 7]) y[k] = gateValue(k, y);
    x = y;
    render();
  });
  const reset = mk("Nullstill", "Sett alle sju ledningene til 0", () => {
    x = [null, 0, 0, 0, 0, 0, 0, 0];
    render();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2)";
  row.append(compute, reset);
  controls.append(row);

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const STATUS = Math.round(fsSm * 2.2);
    const LH = Math.round(fsSm * 1.75);
    const L = ledd(x);
    const FORM_W = 13.2 * fsSm; // widest row, «∧ (x5 ↔ (x1 ∧ x4))» plus the mark
    const FORM_H = LH * L.length + 6;
    const wide = w >= 600;
    const areaH = h - STATUS - (wide ? 0 : FORM_H + 8);
    const areaW = wide ? w - FORM_W - 24 : w;
    const NAMES = 22; // room for the input names left of the boxes
    const s = Math.min((areaW - 8 - NAMES) / W0, areaH / H0, 1.3);
    const ox = NAMES + (areaW - NAMES - W0 * s) / 2;
    const oy = Math.max(4, (areaH - H0 * s) / 2);
    const X = (v) => ox + v * s;
    const Y = (v) => oy + v * s;
    const f = (v) => v.toFixed(1);
    const on = "var(--cyan)";
    const off = "var(--muted)";
    const bad = new Set(L.filter((l) => !l.ok && !l.head).map((l) => l.wire));
    let svg = "";

    // Wires.
    for (const wr of WIRES) {
      const v = x[wr.v];
      const d = wr.pts.map((p, i) => `${i ? "L" : "M"}${f(X(p[0]))} ${f(Y(p[1]))}`).join(" ");
      svg += `<path d="${d}" fill="none" stroke-linejoin="round" style="stroke:${v ? on : off}" stroke-width="${v ? 2.8 : 1.6}"${v ? "" : ' stroke-dasharray="5 4"'}/>`;
    }
    svg += `<circle cx="${f(X(70))}" cy="${f(Y(104))}" r="3.4" style="fill:${x[2] ? on : off}"/>`;

    // Gates.
    for (const g of Object.values(G)) {
      const hh = g.h / 2;
      const x0 = g.x;
      const yc = g.y;
      const gw = g.w;
      const stroke = bad.has(g.out) ? "var(--red)" : "var(--fg)";
      const sw = bad.has(g.out) ? 2.4 : 1.6;
      let d;
      let sym;
      let sx = x0 + gw / 2 - 4;
      if (g.kind === "and") {
        d = `M${f(X(x0))} ${f(Y(yc - hh))} H${f(X(x0 + gw - hh))} A${f(hh * s)} ${f(hh * s)} 0 0 1 ${f(X(x0 + gw - hh))} ${f(Y(yc + hh))} H${f(X(x0))} Z`;
        sym = "∧";
      } else if (g.kind === "or") {
        d = `M${f(X(x0))} ${f(Y(yc - hh))} Q${f(X(x0 + gw * 0.62))} ${f(Y(yc - hh))} ${f(X(x0 + gw))} ${f(Y(yc))} Q${f(X(x0 + gw * 0.62))} ${f(Y(yc + hh))} ${f(X(x0))} ${f(Y(yc + hh))} Q${f(X(x0 + gw * 0.3))} ${f(Y(yc))} ${f(X(x0))} ${f(Y(yc - hh))} Z`;
        sym = "∨";
        sx = x0 + gw / 2 + 2;
      } else {
        d = `M${f(X(x0))} ${f(Y(yc - hh))} L${f(X(x0 + gw - 8))} ${f(Y(yc))} L${f(X(x0))} ${f(Y(yc + hh))} Z`;
        sym = "¬";
        sx = x0 + (gw - 8) / 2 - 3;
        svg += `<circle cx="${f(X(x0 + gw - 4))}" cy="${f(Y(yc))}" r="${f(4 * s)}" style="fill:var(--bg-elevated);stroke:${stroke}" stroke-width="${sw}"/>`;
      }
      svg += `<path d="${d}" style="fill:var(--bg-elevated);stroke:${stroke}" stroke-width="${sw}"/>`;
      svg += `<text x="${f(X(sx))}" y="${f(Y(yc) + 6)}" text-anchor="middle" style="fill:var(--fg);font-size:var(--text-lg)">${sym}</text>`;
    }

    // Value boxes: inputs at the left, inner wires on the wire, output at the right.
    const BW = 24;
    const BH = 22;
    const boxes = new Map();
    const box = (k, cx, cy) => {
      const v = x[k];
      const isBad = bad.has(k);
      const fill = v ? "color-mix(in srgb, var(--cyan) 18%, var(--bg-elevated))" : "var(--bg-elevated)";
      svg +=
        `<rect x="${f(cx - BW / 2)}" y="${f(cy - BH / 2)}" width="${BW}" height="${BH}" rx="5" style="fill:${fill};stroke:var(--accent)" stroke-width="2"/>` +
        `<text x="${f(cx)}" y="${f(cy + 5)}" text-anchor="middle" style="fill:var(--fg);${FONT};font-size:var(--text-sm);font-weight:700">${v}</text>`;
      if (isBad) {
        // A ✗ badge on the corner: the wire disagrees with its gate.
        const bx = cx + BW / 2;
        const by = cy - BH / 2;
        svg +=
          `<circle cx="${f(bx)}" cy="${f(by)}" r="7.5" style="fill:var(--red)"/>` +
          `<text x="${f(bx)}" y="${f(by + 3.6)}" text-anchor="middle" style="fill:var(--bg);font-size:10px;font-weight:700">✗</text>`;
      }
      boxes.set(k, { x: cx - BW / 2, y: cy - BH / 2 });
    };
    const name = (k, tx, ty, anchor) => {
      svg += `<text x="${f(tx)}" y="${f(ty)}" text-anchor="${anchor}" style="fill:var(--fg);font-size:var(--text-base)">${tokens([["x", k]])}</text>`;
    };
    for (let i = 0; i < 3; i++) {
      const cx = X(30);
      const cy = Y(YIN[i]);
      box(i + 1, cx, cy);
      name(i + 1, cx - BW / 2 - 5, cy + 5, "end");
    }
    for (const [k, b] of Object.entries(BOX)) {
      const cx = X(b.x);
      const cy = Y(b.y);
      box(Number(k), cx, cy);
      if (b.name === "above") name(Number(k), cx - 5, cy - BH / 2 - 8, "middle");
      else name(Number(k), cx - BW / 2 - 4, cy + 5, "end");
    }

    // φ, one ledd per row.
    const fx = wide ? areaW + 8 : Math.max(10, X(10));
    const fy0 = wide ? Math.max(LH, (h - STATUS - FORM_H) / 2 + LH * 0.8) : areaH + 8 + LH * 0.75;
    L.forEach((l, i) => {
      const y = fy0 + i * LH;
      const ink = l.ok ? "var(--fg)" : "var(--red)";
      const lead = i === 0 ? "φ = " : "∧ ";
      svg +=
        `<text x="${f(fx + (i === 0 ? 0 : 1.9 * fsSm))}" y="${f(y)}" style="fill:${ink};font-size:var(--text-sm)${l.ok ? "" : ";font-weight:600"}">` +
        `<tspan>${lead}</tspan>${tokens(l.tok)}</text>` +
        `<text x="${f(fx + FORM_W - 6)}" y="${f(y)}" text-anchor="end" style="fill:${l.ok ? "var(--green)" : "var(--red)"};font-size:var(--text-sm);font-weight:700">${l.ok ? "✓" : "✗"}</text>`;
    });

    const allOk = L.every((l) => l.ok);
    const st = allOk
      ? { text: "φ er sann.", color: "var(--green)" }
      : { text: `φ er usann.`, color: "var(--red)" };
    svg +=
      `<text x="${f(wide ? fx : Math.max(10, X(10)))}" y="${f(h - STATUS / 2 + fsSm * 0.35)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm);font-weight:600">${esc(st.text)}</text>`;

    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;
    for (const [k, b] of boxes) {
      const btn = boxBtns.get(k);
      btn.style.transform = `translate(${f(b.x - 8)}px, ${f(b.y - 8)}px)`;
      btn.style.width = `${BW + 16}px`;
      btn.style.height = `${BH + 16}px`;
      btn.setAttribute("aria-label", `x${k} er ${x[k]}, trykk for å snu`);
    }
    const falseCount = L.filter((l) => !l.ok).length;
    live.textContent = allOk ? "φ er sann." : `φ er usann, ${falseCount} ledd er usanne.`;
  }

  onResize(render);
  render();
}
