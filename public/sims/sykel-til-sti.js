/**
 * «Fra sykel til sti» for TDT4120 modul 14 «NP-kompletthet».
 *
 * The one idea: Has-Ham-Cycle turns a graph G into G′ by adding a copy u̲ of
 * a node u with the same neighbours, and asks for a simple path from u to u̲
 * with k = |V| edges. Put u̲ back on u, and such a path closes into a Hamilton
 * cycle in G: the path's last edge into u̲ becomes the cycle's last edge into
 * u. The same edges are both answers.
 *
 * System: graf 1 of the sim «Finn en Hamilton-sykel» (GRAF1 in
 * steppers/_hamilton.js), in that sim's layout and marks. G has 7 nodes, so
 * k = 7. One scene: G, and G′ once u is chosen.
 *
 * Controls:
 *  - Tap a node to make it u. The copy u̲ slides out of u to a place beside
 *    it, with a dashed ring, the number of u underlined and an edge to each
 *    neighbour of u (bent where a straight edge would pass through a node).
 *  - The path starts at u. The unvisited neighbours of its end are marked
 *    (dashed ring, dashed edge) and tapped to extend it, as in «Finn en
 *    Hamilton-sykel». u̲ is marked whenever the end is a neighbour of u, also
 *    before every node is on the path.
 *  - Reaching u̲ with 7 edges: u̲ slides back onto u (0.8 s, instant with
 *    reduced motion), and the path, now closed, turns green: a Hamilton cycle
 *    in G. Reaching u̲ with fewer edges leaves it red, and the status says how
 *    many edges the path has against k.
 *  - «Angre» takes back the last node (or u itself), «Ny u» starts over.
 *  - The graph's name, G or G′, stands in the top left corner. One status
 *    line under the drawing says what to do next or what went wrong; only a
 *    path that reaches the copy too early names its edge count against k.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { FONT, esc } from "../steppers/_graf.js";
import { GRAF1 } from "../steppers/_hamilton.js";

const MOTION = !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** Where u̲ sits for each choice of u: beside u, outside the graph where it can. */
const BESIDE = {
  1: [1.65, -0.1],
  2: [-0.6, 0.45],
  3: [2.6, 0.45],
  4: [2.6, 2.0],
  5: [-0.6, 3.55],
  6: [2.6, 3.55],
  7: [1.65, 4.1],
};
const BOUNDS = { x0: -0.6, x1: 2.6, y0: -0.1, y1: 4.1 };
const R = 14;
const HIT = 40;
const P = (v) => v.toFixed(1);
const U = "u"; // the id of the copy
const nb = new Map(GRAF1.nodes.map((n) => [n.id, new Set()]));
for (const [a, b] of GRAF1.edges) {
  nb.get(a).add(b);
  nb.get(b).add(a);
}
const K = GRAF1.nodes.length; // |V| of G′ minus 1

export default function init({ stage, controls, getSize, onResize, signal }) {
  let u = null;
  let path = []; // nodes of the path in G′, from u; the copy is U
  let out = 0; // how far u̲ has slid out of u: 0 on u, 1 beside it
  let anim = null;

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

  const nbG2 = (v) => {
    if (v === U) return new Set(nb.get(u));
    const st = new Set(nb.get(v));
    if (u != null && nb.get(u).has(v)) st.add(U);
    return st;
  };
  const end = () => path[path.length - 1];
  const reached = () => path.length > 1 && end() === U;
  const closed = () => reached() && path.length - 1 === K;
  function nextNodes() {
    if (u == null) return GRAF1.nodes.map((n) => n.id);
    if (reached()) return [];
    return [...nbG2(end())].filter((v) => !path.includes(v));
  }

  /** Slide u̲ towards `to` (0 = on u, 1 = beside it). */
  function slide(to) {
    if (anim) cancelAnimationFrame(anim);
    if (!MOTION) {
      out = to;
      render();
      return;
    }
    const from = out;
    const t0 = performance.now();
    const tick = (now) => {
      if (signal.aborted) return;
      const x = Math.min(1, Math.max(0, (now - t0) / 800));
      const e = x * x * (3 - 2 * x);
      out = from + (to - from) * e;
      anim = x < 1 ? requestAnimationFrame(tick) : null;
      render();
    };
    anim = requestAnimationFrame(tick);
  }

  function tap(id) {
    if (anim) return;
    if (u == null) {
      if (id === U) return;
      u = id;
      path = [id];
      out = 0;
      slide(1);
      return;
    }
    if (!nextNodes().includes(id)) return;
    path = [...path, id];
    if (closed()) slide(0);
    else render();
  }

  const mkHit = (label, id) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.cssText =
      `position:absolute;left:0;top:0;width:${HIT}px;height:${HIT}px;margin:0;padding:0;border:0;` +
      "border-radius:50%;background:transparent;pointer-events:auto;touch-action:manipulation;" +
      "-webkit-tap-highlight-color:transparent";
    b.setAttribute("aria-label", label);
    b.addEventListener("click", () => tap(id), { signal });
    hits.append(b);
    return b;
  };
  const btns = new Map(GRAF1.nodes.map((n) => [n.id, mkHit(`Node ${n.id}`, n.id)]));
  btns.set(U, mkHit("Kopien", U));

  const mk = (label, aria, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = label;
    b.setAttribute("aria-label", aria);
    b.addEventListener("click", fn, { signal });
    return b;
  };
  const undo = mk("Angre", "Ta bort det siste steget", () => {
    if (anim) return;
    if (closed()) {
      path = path.slice(0, -1);
      slide(1);
      return;
    }
    if (path.length > 1) path = path.slice(0, -1);
    else {
      u = null;
      path = [];
      out = 0;
    }
    render();
  });
  const fresh = mk("Ny u", "Velg en ny node u", () => {
    if (anim) cancelAnimationFrame(anim);
    anim = null;
    u = null;
    path = [];
    out = 0;
    render();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2)";
  row.append(undo, fresh);
  controls.append(row);
  signal.addEventListener("abort", () => anim && cancelAnimationFrame(anim));

  function status(opts) {
    const edges = path.length - 1;
    if (u == null) return { text: "Trykk på en node for å velge u.", color: "var(--muted)" };
    if (anim && closed()) return { text: `Kopien legges tilbake på ${u} …`, color: "var(--muted)" };
    if (closed()) return { text: "En Hamilton-sykel i G.", color: "var(--green)", bold: true };
    if (reached()) return { text: `Kopien nådd med ${edges} kanter, ikke ${K}.`, color: "var(--red)", bold: true };
    if (!opts.length) return { text: "Stien kommer ikke videre.", color: "var(--red)", bold: true };
    if (edges === 0) return { text: `Bygg en sti fra ${u} til kopien.`, color: "var(--fg)" };
    return { text: "Trykk på en markert node.", color: "var(--fg)" };
  }

  let lastLive = null;
  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const LINE = Math.round(fsSm * 2.2);
    const areaH = h - LINE - 4;
    const pad = R + 10;
    const s = Math.min((w - 2 * pad) / (BOUNDS.x1 - BOUNDS.x0), (areaH - 2 * pad) / (BOUNDS.y1 - BOUNDS.y0), 110);
    const gW = (BOUNDS.x1 - BOUNDS.x0) * s;
    const gH = (BOUNDS.y1 - BOUNDS.y0) * s;
    const at = (gx, gy) => ({ x: (w - gW) / 2 + (gx - BOUNDS.x0) * s, y: (areaH - gH) / 2 + (gy - BOUNDS.y0) * s });
    const pos = new Map(GRAF1.nodes.map((n) => [n.id, at(n.gx, n.gy)]));
    if (u != null) {
      const a = pos.get(u);
      const b = at(...BESIDE[u]);
      pos.set(U, { x: a.x + (b.x - a.x) * out, y: a.y + (b.y - a.y) * out });
    }
    const merged = closed() && out < 0.02;

    const opts = nextNodes();
    const st = status(opts);
    const green = closed() && !anim;
    const key = (a, b) => [String(a), String(b)].sort().join("-");
    const onPath = new Set(path.slice(1).map((v, i) => key(path[i], v)));
    const e = end();
    const isNext = (a, b) => u != null && !reached() && ((a === e && opts.includes(b)) || (b === e && opts.includes(a)));

    let svg = "";
    const trim = (p, q) => {
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const l = Math.hypot(dx, dy) || 1;
      return `M${P(p.x + (dx / l) * R)} ${P(p.y + (dy / l) * R)} L${P(q.x - (dx / l) * R)} ${P(q.y - (dy / l) * R)}`;
    };
    /** A path from p to q that bends away from the node it would pass through. */
    const bent = (p, q, others) => {
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const l = Math.hypot(dx, dy) || 1;
      let worst = null;
      for (const o of others) {
        const t = ((o.x - p.x) * dx + (o.y - p.y) * dy) / (l * l);
        if (t <= 0.05 || t >= 0.95) continue;
        const dist = Math.abs((o.x - p.x) * dy - (o.y - p.y) * dx) / l;
        if (dist < R + 8 && (!worst || dist < worst.dist)) worst = { o, dist };
      }
      if (!worst) return trim(p, q);
      const nx = -dy / l;
      const ny = dx / l;
      const side = (worst.o.x - p.x) * nx + (worst.o.y - p.y) * ny > 0 ? -1 : 1;
      const c = { x: (p.x + q.x) / 2 + side * nx * (R * 2.4), y: (p.y + q.y) / 2 + side * ny * (R * 2.4) };
      const rim = (from) => {
        const lx = c.x - from.x;
        const ly = c.y - from.y;
        const ll = Math.hypot(lx, ly) || 1;
        return { x: from.x + (lx / ll) * R, y: from.y + (ly / ll) * R };
      };
      const s0 = rim(p);
      const s1 = rim(q);
      return `M${P(s0.x)} ${P(s0.y)} Q${P(c.x)} ${P(c.y)} ${P(s1.x)} ${P(s1.y)}`;
    };
    const stroke = (d, color, wdt, extra = "") =>
      (svg += `<path d="${d}" fill="none" stroke-linecap="round" style="stroke:${color}" stroke-width="${wdt}"${extra}/>`);
    const drawEdge = (d, on, next) => {
      if (on && green) {
        stroke(d, "color-mix(in srgb, var(--green) 30%, transparent)", 10);
        stroke(d, "var(--green)", 2.6);
      } else if (on) stroke(d, "var(--accent)", 3.2);
      else if (next) stroke(d, "color-mix(in srgb, var(--accent) 75%, transparent)", 2.4, ' stroke-dasharray="5 4"');
      else stroke(d, "var(--muted)", 1.4);
    };

    const edges = GRAF1.edges.map(([a, b]) => [a, b]);
    // The copies of u's edges, drawn while u̲ is out of u (a merged copy edge is the edge into u).
    if (u != null && out > 0.02) for (const v of nb.get(u)) edges.push([U, v]);
    const others = (a, b) => [...pos.entries()].filter(([id]) => id !== a && id !== b && !(id === U && out < 0.02)).map(([, p]) => p);
    const layers = [[], [], []];
    for (const [a, b] of edges) {
      let on = onPath.has(key(a, b));
      // Merged: the path's last edge into u̲ is now the edge into u.
      if (merged && (a === u || b === u)) on = on || onPath.has(key(U, a === u ? b : a));
      const next = isNext(a, b);
      layers[on ? 2 : next ? 1 : 0].push([a, b, on, next]);
    }
    for (const L of layers) {
      for (const [a, b, on, next] of L) {
        const d = a === U || b === U ? bent(pos.get(a), pos.get(b), others(a, b)) : trim(pos.get(a), pos.get(b));
        drawEdge(d, on, next);
      }
    }

    const node = (id, p) => {
      const copy = id === U;
      const inPath = path.includes(id) || (merged && id === u);
      let fill = "var(--bg)";
      let sc = "var(--muted)";
      let sw = 1.4;
      if (inPath && green) {
        fill = "color-mix(in srgb, var(--green) 22%, var(--bg))";
        sc = "var(--green)";
        sw = 2.6;
      } else if (inPath) {
        fill = "color-mix(in srgb, var(--accent) 14%, var(--bg))";
        sc = "var(--accent)";
        sw = 2.6;
      }
      if (opts.includes(id) && u != null) svg += `<circle cx="${P(p.x)}" cy="${P(p.y)}" r="${R + 5}" style="fill:none;stroke:var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>`;
      if (u != null && !reached() && id === e) svg += `<circle cx="${P(p.x)}" cy="${P(p.y)}" r="${R + 5}" style="fill:none;stroke:var(--accent)" stroke-width="2.4"/>`;
      svg += `<circle cx="${P(p.x)}" cy="${P(p.y)}" r="${R}" style="fill:${fill};stroke:${sc}" stroke-width="${sw}"${copy && !inPath ? ' stroke-dasharray="4 3"' : ""}/>`;
      svg += `<text x="${P(p.x)}" y="${P(p.y + 4)}" text-anchor="middle" style="fill:var(--fg);${FONT};font-weight:600">${esc(copy ? u : id)}</text>`;
      if (copy) svg += `<line x1="${P(p.x - 5)}" y1="${P(p.y + 8)}" x2="${P(p.x + 5)}" y2="${P(p.y + 8)}" style="stroke:var(--fg)" stroke-width="1.5"/>`;
    };
    // The copy under u while it slides, so u stays on top.
    if (u != null && !merged) node(U, pos.get(U));
    for (const n of GRAF1.nodes) node(n.id, pos.get(n.id));

    // The graph's name in the top left corner: G, or G′ while the copy is out.
    const gname = u != null && !merged ? "G′" : "G";
    svg += `<text x="${P(10)}" y="${P(20)}" style="fill:var(--muted);font-style:italic;font-size:var(--text-base)">${gname}</text>`;
    const ty = h - LINE / 2 + fsSm * 0.35;
    svg +=
      `<text x="${P(10)}" y="${P(ty)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)` +
      `${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;
    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;

    for (const [id, b] of btns) {
      const p = pos.get(id);
      if (!p || (id === U && (u == null || merged))) {
        b.style.display = "none";
        continue;
      }
      b.style.display = "";
      b.style.transform = `translate(${P(p.x - HIT / 2)}px, ${P(p.y - HIT / 2)}px)`;
      b.setAttribute("aria-disabled", String(!opts.includes(id)));
      const name = id === U ? `Kopien av ${u}` : `Node ${id}`;
      b.setAttribute("aria-label", `${name}${path.includes(id) ? ", på stien" : ""}${opts.includes(id) && u != null ? ", kan velges" : ""}`);
    }
    undo.disabled = u == null;
    fresh.disabled = u == null;
    if (!anim && lastLive !== null && st.text !== lastLive) live.textContent = st.text;
    if (!anim) lastLive = st.text;
  }

  onResize(render);
  render();
}
