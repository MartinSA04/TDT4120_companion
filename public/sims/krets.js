/**
 * «Kan kretsen gi 1?» for TDT4120 modul 14 «NP-kompletthet».
 *
 * The one idea: CIRCUIT-SAT asks whether some input makes the output 1. An
 * input is checked by computing the gates in topological order, one level at
 * a time. A circuit with no such input is shown to have none only by trying
 * every one of the 2^k inputs.
 *
 * System: the circuit of the module's former figure 3. Inputs x1, x2, x3; an
 * IKKE gate on x2; OG(x1, ¬x2); ELLER(x2, x3); OG of those two gives the
 * output. x2 splits and feeds two gates. «Krets 1» gives 1 for the input
 * 1, 0, 1 and for no other. «Krets 2» is the same circuit with the ELLER gate
 * changed to an OG gate: the output needs x2 = 0 and x2 = 1 at once, so all
 * eight inputs give 0.
 *
 * Controls: each input is a box with its value; tapping it flips the value
 * (a transparent <button> over the box, so keyboard and focus work). The
 * gates then update one level at a time (IKKE and ELLER, then the first OG,
 * then the output), 260 ms per level, instantly with reduced motion. A strip
 * of eight cells under the circuit, 000 to 111 for x1 x2 x3, records every
 * input that has been shown with its output: green when it gave 1, grey when
 * it gave 0; the current input is ringed. «Krets 1» / «Krets 2» switch the
 * circuit and clear the strip, «Nullstill» sets every input to 0 and clears
 * the strip. One status line under the strip.
 *
 * Drawing: wires carrying 1 are solid cyan, wires carrying 0 dashed muted,
 * and each wire is labelled with its value; gates are drawn as the usual
 * shapes with ∧, ∨ or ¬ inside. Coordinates are a 366 × 200 design space
 * scaled to the stage; text keeps its own pixel size.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { FONT, esc } from "../steppers/_graf.js";

const MOTION = !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const W0 = 366;
const H0 = 200;
const YX = [40, 106, 172];
const G = {
  N: { x: 102, y: 74, w: 40, h: 28 },
  A: { x: 178, y: 52, w: 52, h: 40 },
  O: { x: 178, y: 156, w: 52, h: 40 },
  Z: { x: 258, y: 104, w: 52, h: 40 },
};
/** Wires: polyline in design coordinates and the signal they carry. */
const WIRES = [
  { src: "x1", pts: [[50, 40], [178, 40]] },
  { src: "x2", pts: [[50, 106], [84, 106]] },
  { src: "x2", pts: [[84, 106], [84, 74], [102, 74]] },
  { src: "x2", pts: [[84, 106], [84, 146], [184, 146]] },
  { src: "N", pts: [[142, 74], [166, 74], [166, 62], [178, 62]] },
  { src: "x3", pts: [[50, 172], [184, 172], [184, 166], [187, 166]] },
  { src: "A", pts: [[230, 52], [244, 52], [244, 94], [258, 94]] },
  { src: "O", pts: [[230, 156], [244, 156], [244, 114], [258, 114]] },
  { src: "Z", pts: [[310, 104], [330, 104]] },
];
/** Where each signal's value is written. */
const LABELS = { N: [154, 67], A: [237, 45], O: [237, 149] };
const LEVEL = { x1: 0, x2: 0, x3: 0, N: 1, O: 1, A: 2, Z: 3 };

function evaluate(x, second) {
  const v = { x1: x[0], x2: x[1], x3: x[2] };
  v.N = v.x2 ? 0 : 1;
  v.O = second ? v.x2 & v.x3 : v.x2 | v.x3;
  v.A = v.x1 & v.N;
  v.Z = v.A & v.O;
  return v;
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  let second = false;
  let x = [0, 0, 0];
  let shown = evaluate(x, second); // the values drawn, which catch up level by level
  let level = 3; // the deepest level that shows the current input
  let tried = new Map(); // "101" → output
  let timer = null;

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

  const inputBtns = [0, 1, 2].map((i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.cssText =
      "position:absolute;left:0;top:0;margin:0;padding:0;border:0;border-radius:6px;background:transparent;" +
      "pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent";
    b.addEventListener("click", () => flip(i), { signal });
    hits.append(b);
    return b;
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
  pick.setAttribute("aria-label", "Krets");
  pick.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2)";
  const k1 = mk("Krets 1", "Krets 1, med en ELLER-port nederst", () => choose(false));
  const k2 = mk("Krets 2", "Krets 2, der ELLER-porten er byttet med en OG-port", () => choose(true));
  pick.append(k1, k2);
  const reset = mk("Nullstill", "Sett alle innverdiene til 0 og tøm raden med forsøk", () => {
    x = [0, 0, 0];
    tried = new Map();
    settle();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2) var(--space-4);align-items:center";
  row.append(pick, reset);
  controls.append(row);

  function choose(s) {
    second = s;
    x = [0, 0, 0];
    tried = new Map();
    settle();
  }

  const key = () => x.join("");
  function settle() {
    if (timer) clearTimeout(timer);
    timer = null;
    shown = evaluate(x, second);
    level = 3;
    tried.set(key(), shown.Z);
    render();
  }

  function flip(i) {
    x = x.map((b, j) => (j === i ? 1 - b : b));
    const target = evaluate(x, second);
    if (timer) clearTimeout(timer);
    if (!MOTION) {
      settle();
      return;
    }
    // Inputs first, then one level of gates per tick.
    level = 0;
    for (const k of Object.keys(target)) if (LEVEL[k] <= level) shown[k] = target[k];
    render();
    const step = () => {
      level++;
      for (const k of Object.keys(target)) if (LEVEL[k] <= level) shown[k] = target[k];
      if (level >= 3) {
        timer = null;
        tried.set(key(), target.Z);
      } else timer = setTimeout(step, 260);
      render();
    };
    timer = setTimeout(step, 260);
  }
  signal.addEventListener("abort", () => timer && clearTimeout(timer));

  function status() {
    const busy = level < 3;
    if (busy) return { text: "Regner ut portene …", color: "var(--muted)" };
    if (shown.Z === 1) return { text: `Utverdien er 1 for ${x.join(", ")}.`, color: "var(--green)", bold: true };
    if (tried.size === 8 && [...tried.values()].every((v) => v === 0)) return { text: "Alle 8 innverdiene gir 0.", color: "var(--red)", bold: true };
    return { text: "Trykk på en innverdi.", color: "var(--muted)" };
  }

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const STATUS = Math.round(fsSm * 2.2);
    const STRIP = 40;
    const areaH = h - STATUS - STRIP - 10;
    const s = Math.min((w - 8) / W0, areaH / H0, 1.25);
    const ox = (w - W0 * s) / 2;
    const oy = Math.max(4, (areaH - H0 * s) / 2);
    const X = (v) => (ox + v * s).toFixed(1);
    const Y = (v) => (oy + v * s).toFixed(1);
    let svg = "";
    const on = "var(--cyan)";
    const off = "var(--muted)";

    // Wires.
    for (const wr of WIRES) {
      const v = shown[wr.src];
      const d = wr.pts.map((p, i) => `${i ? "L" : "M"}${X(p[0])} ${Y(p[1])}`).join(" ");
      svg += `<path d="${d}" fill="none" stroke-linejoin="round" style="stroke:${v ? on : off}" stroke-width="${v ? 2.8 : 1.6}"${v ? "" : ' stroke-dasharray="5 4"'}/>`;
    }
    svg += `<circle cx="${X(84)}" cy="${Y(106)}" r="3.4" style="fill:${shown.x2 ? on : off}"/>`;

    // Gates.
    const gate = (g, kind) => {
      const x0 = g.x;
      const yc = g.y;
      const gw = g.w;
      const hh = g.h / 2;
      let d;
      let sym;
      let sx = x0 + gw / 2 - 4;
      if (kind === "and") {
        d = `M${X(x0)} ${Y(yc - hh)} H${X(x0 + gw - hh)} A${(hh * s).toFixed(1)} ${(hh * s).toFixed(1)} 0 0 1 ${X(x0 + gw - hh)} ${Y(yc + hh)} H${X(x0)} Z`;
        sym = "∧";
      } else if (kind === "or") {
        d = `M${X(x0)} ${Y(yc - hh)} Q${X(x0 + gw * 0.62)} ${Y(yc - hh)} ${X(x0 + gw)} ${Y(yc)} Q${X(x0 + gw * 0.62)} ${Y(yc + hh)} ${X(x0)} ${Y(yc + hh)} Q${X(x0 + gw * 0.3)} ${Y(yc)} ${X(x0)} ${Y(yc - hh)} Z`;
        sym = "∨";
        sx = x0 + gw / 2 + 2;
      } else {
        d = `M${X(x0)} ${Y(yc - hh)} L${X(x0 + gw - 8)} ${Y(yc)} L${X(x0)} ${Y(yc + hh)} Z`;
        sym = "¬";
        sx = x0 + (gw - 8) / 2 - 3;
        svg += `<circle cx="${X(x0 + gw - 4)}" cy="${Y(yc)}" r="${(4 * s).toFixed(1)}" style="fill:var(--bg-elevated);stroke:var(--fg)" stroke-width="1.6"/>`;
      }
      svg += `<path d="${d}" style="fill:var(--bg-elevated);stroke:var(--fg)" stroke-width="1.6"/>`;
      svg += `<text x="${X(sx)}" y="${(oy + yc * s + 6).toFixed(1)}" text-anchor="middle" style="fill:var(--fg);font-size:var(--text-lg)">${sym}</text>`;
    };
    gate(G.N, "not");
    gate(G.A, "and");
    gate(G.O, second ? "and" : "or");
    gate(G.Z, "and");

    // Value labels on the wires.
    for (const [k, [lx, ly]] of Object.entries(LABELS)) {
      const v = shown[k];
      svg += `<text x="${X(lx)}" y="${Y(ly)}" text-anchor="middle" style="fill:${v ? on : "var(--muted)"};${FONT};font-weight:700">${v}</text>`;
    }

    // Inputs: a box with the value, the name to its left.
    const boxes = [];
    for (let i = 0; i < 3; i++) {
      const bx = ox + 24 * s;
      const by = oy + YX[i] * s - 13;
      const bw = Math.max(26, 26 * s);
      const v = shown[`x${i + 1}`];
      svg +=
        `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="26" rx="5" ` +
        `style="fill:${v ? "color-mix(in srgb, var(--cyan) 18%, var(--bg-elevated))" : "var(--bg-elevated)"};stroke:var(--accent)" stroke-width="2"/>` +
        `<text x="${(bx + bw / 2).toFixed(1)}" y="${(by + 18).toFixed(1)}" text-anchor="middle" style="fill:var(--fg);${FONT};font-size:var(--text-sm);font-weight:700">${v}</text>` +
        `<text x="${(bx - 6).toFixed(1)}" y="${(by + 18).toFixed(1)}" text-anchor="end" style="fill:var(--fg);font-style:italic;font-size:var(--text-base)">x<tspan dy="3" style="font-size:var(--text-xs)">${i + 1}</tspan></text>`;
      boxes.push({ x: bx, y: by, w: bw, h: 26 });
    }

    // The output box.
    const zx = ox + 330 * s;
    const zy = oy + 104 * s - 13;
    const zw = Math.max(28, 30 * s);
    svg +=
      `<rect x="${zx.toFixed(1)}" y="${zy.toFixed(1)}" width="${zw.toFixed(1)}" height="26" rx="5" ` +
      `style="fill:${shown.Z ? "color-mix(in srgb, var(--green) 26%, var(--bg-elevated))" : "var(--bg-elevated)"};stroke:${shown.Z ? "var(--green)" : "var(--muted)"}" stroke-width="2"/>` +
      `<text x="${(zx + zw / 2).toFixed(1)}" y="${(zy + 18).toFixed(1)}" text-anchor="middle" style="fill:var(--fg);${FONT};font-size:var(--text-sm);font-weight:700">${shown.Z}</text>` +
      `<text x="${(zx + zw).toFixed(1)}" y="${(zy - 6).toFixed(1)}" text-anchor="end" style="fill:var(--muted);${FONT}">utverdi</text>`;

    // The strip of inputs tried.
    const cells = ["000", "001", "010", "011", "100", "101", "110", "111"];
    const cw = Math.min(46, (w - 24) / 8);
    const sx0 = (w - cw * 8) / 2;
    const sy = h - STATUS - STRIP;
    cells.forEach((c, i) => {
      const cx = sx0 + i * cw;
      const t = tried.get(c);
      const cur = c === key() && level >= 3;
      const fill = t === 1 ? "color-mix(in srgb, var(--green) 30%, var(--bg))" : t === 0 ? "color-mix(in srgb, var(--muted) 22%, var(--bg))" : "var(--bg)";
      svg +=
        `<rect x="${(cx + 2).toFixed(1)}" y="${sy.toFixed(1)}" width="${(cw - 4).toFixed(1)}" height="28" rx="4" ` +
        `style="fill:${fill};stroke:${cur ? "var(--accent)" : t === 1 ? "var(--green)" : "var(--border)"}" stroke-width="${cur ? 2.4 : 1.2}"/>` +
        `<text x="${(cx + cw / 2).toFixed(1)}" y="${(sy + 19).toFixed(1)}" text-anchor="middle" style="fill:${t == null ? "var(--muted)" : "var(--fg)"};${FONT}">${c}</text>`;
    });

    const st = status();
    svg +=
      `<text x="${Math.max(10, sx0).toFixed(1)}" y="${(h - STATUS / 2 + fsSm * 0.35).toFixed(1)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)` +
      `${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;

    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;
    boxes.forEach((b, i) => {
      const btn = inputBtns[i];
      btn.style.transform = `translate(${(b.x - 8).toFixed(1)}px, ${(b.y - 8).toFixed(1)}px)`;
      btn.style.width = `${(b.w + 16).toFixed(0)}px`;
      btn.style.height = `${(b.h + 16).toFixed(0)}px`;
      btn.setAttribute("aria-label", `x${i + 1} er ${x[i]}, trykk for å snu`);
    });
    k1.setAttribute("aria-pressed", String(!second));
    k2.setAttribute("aria-pressed", String(second));
    if (level >= 3) live.textContent = shown.Z === 1 ? st.text : `Utverdien er 0. ${st.text}`;
  }

  tried.set(key(), shown.Z);
  onResize(render);
  render();
}
