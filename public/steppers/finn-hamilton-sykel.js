/**
 * Find-Ham-Cycle for <Stepper>, driving the block `finn-hamilton-sykel` in
 * modul 14 «NP-kompletthet». The search problem (find a Hamilton cycle) is
 * solved with an oracle for the decision problem (is there one?): try to
 * remove each edge in turn, and leave it out when the graph without it still
 * has a Hamilton cycle. The edges left at the end are a Hamilton cycle.
 *
 * Graph: the lecture's graph GRAF1 from _hamilton.js, drawn as the sim
 * «Finn en Hamilton-sykel» draws Graf 1. The first input takes the edges in
 * the lecture's order and finds 1, 2, 5, 7, 6, 4, 3 (review/ham.mjs):
 *   keep 1–2, keep 1–3, remove 2–3, remove 2–4, keep 2–5, keep 3–4,
 *   remove 3–6, remove 4–5, keep 4–6, remove 5–6, keep 5–7, keep 6–7.
 * «Stokk om» takes the edges in a random order. For every order: 12 + 1
 * oracle calls, 1–2, 1–3, 5–7 and 6–7 are kept (1 and 7 have only two
 * neighbours), and the result is one of the graph's two Hamilton cycles.
 *
 * Stage: the graph. An edge not yet asked about is plain; the edge the step
 * asks about is in the accent; an edge the oracle needed (answer no) is
 * thick ink with a band; a removed edge is a faint dashed line, so the reader
 * still sees where it was. On the last frame the edges left are green with a
 * band. The oracle's answer is drawn by the edge, «ja» or «nei».
 *
 * Block lines count the header as line 1, so code line k is block line k + 1.
 * The oracle is brute force (hamCycle in _hamilton.js).
 *
 * Colours are framework tokens only, so frames re-theme on the light/dark
 * toggle without the module knowing which theme is active.
 */
import { FONT, esc, lineGeom, place, shuffle, wrapSvg } from "./_graf.js";
import { GRAF1, hamCycle } from "./_hamilton.js";

const key = ([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`;
const name = ([a, b]) => `(${a}, ${b})`;
let calls = 0;

export default {
  defaultData() {
    return calls++ === 0 ? GRAF1.edges.map((e) => [...e]) : shuffle(GRAF1.edges.map((e) => [...e]));
  },

  run(order) {
    const ids = GRAF1.nodes.map((n) => n.id);
    const frames = [];
    let G = order.map((e) => [...e]);
    const removed = new Set();
    const kept = new Set();
    let n = 0;
    const snap = (line, desc, extra = {}) =>
      frames.push({
        line,
        desc,
        order,
        removed: new Set(removed),
        kept: new Set(kept),
        cur: null,
        answer: null,
        final: false,
        vars: { kall: n, ...(extra.vars ?? {}) },
        ...extra,
      });

    n++;
    snap(2, "Oraklet svarer ja: grafen har en Hamilton-sykel. Den finnes, men oraklet sier ikke hvor.");
    for (const e of order) {
      n++;
      const without = G.filter((f) => key(f) !== key(e));
      const yes = hamCycle(ids, without) != null;
      if (yes) {
        removed.add(key(e));
        G = without;
        snap(
          [5, 6],
          `Har G − ${name(e)} en Hamilton-sykel? Ja. G har en Hamilton-sykel uten kanten, så den fjernes.`,
          { cur: key(e), answer: "ja", vars: { e: name(e) } },
        );
      } else {
        kept.add(key(e));
        snap(5, `Har G − ${name(e)} en Hamilton-sykel? Nei. Hver Hamilton-sykel som er igjen i G, bruker ${name(e)}, så kanten blir.`, {
          cur: key(e),
          answer: "nei",
          vars: { e: name(e) },
        });
      }
    }
    const cyc = hamCycle(ids, G);
    snap(7, `${G.length} kanter er igjen, og de er en Hamilton-sykel: ${cyc.join(", ")}. Oraklet ble kalt ${n} ganger.`, {
      final: true,
    });
    return frames;
  },

  render(stage, f, { getSize }) {
    const { w, h } = getSize();
    const r = Math.max(12, Math.min(15, w / 26));
    // The graph is two units wide and four tall; let it widen up to 1.5 times
    // its height scale on a wide stage, as the sim does.
    const pad = r + 26;
    const sy = (h - 2 * (r + 10)) / 4;
    const gw = Math.min(w - 2 * pad, 2 * sy * 1.5);
    const box = { x: (w - gw) / 2 - pad, y: 0, w: gw + 2 * pad, h };
    const pos = place(GRAF1.nodes, box, { l: pad, r: pad, t: r + 10, b: r + 10 });
    const shape = { r };
    let svg = "";
    const line = (d, stroke, wdt, extra = "") =>
      (svg += `<path d="${d}" fill="none" stroke-linecap="round" style="stroke:${stroke}" stroke-width="${wdt}"${extra}/>`);
    const band = (d, color) => line(d, `color-mix(in srgb, ${color} 30%, transparent)`, 10);

    // Removed and plain edges at the bottom, then kept ones, then the current one.
    const layers = [[], [], []];
    for (const e of f.order) {
      const k = key(e);
      const g = lineGeom(pos.get(e[0]), pos.get(e[1]), shape, shape);
      if (k === f.cur) layers[2].push([g, e]);
      else if (f.kept.has(k) || (f.final && !f.removed.has(k))) layers[1].push([g, e]);
      else layers[0].push([g, e]);
    }
    for (const [g, e] of layers[0]) {
      if (f.removed.has(key(e))) line(g.d, "var(--faint)", 1.2, ` stroke-dasharray="3 4" opacity="0.7"`);
      else line(g.d, "var(--muted)", 1.4);
    }
    for (const [g] of layers[1]) {
      const c = f.final ? "var(--green)" : "var(--fg)";
      band(g.d, c);
      line(g.d, c, f.final ? 2.8 : 3);
    }
    for (const [g] of layers[2]) {
      if (f.answer === "ja") line(g.d, "var(--accent)", 2.4, ` stroke-dasharray="6 4"`);
      else {
        band(g.d, "var(--fg)");
        line(g.d, "var(--accent)", 3);
      }
      // The oracle's answer by the edge, on the side away from the graph's centre.
      const xs = GRAF1.nodes.map((nd) => pos.get(nd.id));
      const c = { x: xs.reduce((t, p) => t + p.x, 0) / xs.length, y: xs.reduce((t, p) => t + p.y, 0) / xs.length };
      const out = (g.mid.x - c.x) * g.nx + (g.mid.y - c.y) * g.ny >= 0 ? 1 : -1;
      const lx = g.mid.x + out * g.nx * 15;
      const ly = g.mid.y + out * g.ny * 15 + 4;
      svg +=
        `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" ` +
        `style="fill:var(--accent);${FONT};font-weight:600">${esc(f.answer)}</text>`;
    }
    for (const nd of GRAF1.nodes) {
      const p = pos.get(nd.id);
      const green = f.final;
      svg +=
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" ` +
        `style="fill:${green ? "color-mix(in srgb, var(--green) 22%, var(--bg))" : "var(--bg)"};stroke:${green ? "var(--green)" : "var(--muted)"}" stroke-width="${green ? 2.4 : 1.4}"/>` +
        `<text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" style="fill:var(--fg);${FONT};font-weight:600">${esc(nd.id)}</text>`;
    }
    stage.innerHTML = wrapSvg(w, h, svg);
    stage.setAttribute("aria-label", f.desc);
  },
};
