/**
 * «Gjennom en innretning» for TDT4120 modul 15 «NP-komplette problemer».
 *
 * The one idea: in the reduction from VERTEX-COVER to HAM-CYCLE, each edge
 * (u, v) becomes an innretning of 12 nodes that a Hamilton cycle can pass in
 * only three ways: in and out on the u side visiting all 12, in and out on
 * the v side visiting all 12, or one straight pass down each side. Entering
 * on one side and leaving on the other always leaves a node behind
 * (review/widget.mjs). So the cycle tells, for each edge, whether u, v or both
 * cover it.
 *
 * System: the innretning as on the lecture's slides 100–103 (and CLRS figure
 * 34.16): a column of six nodes on the u side, one on the v side, each a
 * chain, and four cross edges, u1–v3, u3–v1, u4–v6 and u6–v4. Only the top
 * and bottom node of each column are joined to the rest of the graph; a short
 * stub above the top nodes is where the cycle comes in, and one below the
 * bottom nodes where it goes out.
 *
 * Controls: tap a top node (or its stub) to come in there; then tap marked
 * neighbours, as in module 14's Hamilton sim. At a bottom node the «ut» stub
 * below it is marked too; tap it to leave. After leaving, the other side's
 * top node can be entered for a second pass. «Angre» takes back the last
 * step, «Nullstill» starts again. The status line names the outcome.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { esc } from "../steppers/_graf.js";

const IDS = ["u1", "u2", "u3", "u4", "u5", "u6", "v1", "v2", "v3", "v4", "v5", "v6"];
const EDGES = [];
for (const c of ["u", "v"]) for (let i = 1; i < 6; i++) EDGES.push([c + i, c + (i + 1)]);
EDGES.push(["u1", "v3"], ["u3", "v1"], ["u4", "v6"], ["u6", "v4"]);
const NB = new Map(IDS.map((n) => [n, new Set()]));
for (const [a, b] of EDGES) {
  NB.get(a).add(b);
  NB.get(b).add(a);
}
const TOP = { u: "u1", v: "v1" };
const BOTTOM = { u: "u6", v: "v6" };
const side = (id) => id[0];
const R = 13;
const HIT = 40;

/** Can one pass from a free top node to the bottom node below it visit exactly the nodes in `left`? */
function coverable(left) {
  for (const c of ["u", "v"]) {
    const a = TOP[c];
    const b = BOTTOM[c];
    if (!left.has(a) || !left.has(b)) continue;
    const go = (p) => {
      const last = p[p.length - 1];
      if (last === b) return p.length === left.size;
      for (const n of NB.get(last)) if (left.has(n) && !p.includes(n) && go([...p, n])) return true;
      return false;
    };
    if (go([a])) return true;
  }
  return false;
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  // passes: [{ nodes: [...], out: bool }]
  let passes = [];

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

  const visited = () => new Set(passes.flatMap((p) => p.nodes));
  const current = () => (passes.length && !passes[passes.length - 1].out ? passes[passes.length - 1] : null);

  /** What can be tapped now: node ids, plus "out-u" / "out-v". */
  function options() {
    const vis = visited();
    const cur = current();
    if (vis.size === 12 && !cur) return [];
    if (!cur) {
      if (passes.length && !coverable(new Set(IDS.filter((n) => !vis.has(n))))) return [];
      return ["u1", "v1"].filter((n) => !vis.has(n));
    }
    const end = cur.nodes[cur.nodes.length - 1];
    const opts = [...NB.get(end)].filter((n) => !vis.has(n));
    if (end === "u6") opts.push("out-u");
    if (end === "v6") opts.push("out-v");
    return opts;
  }

  function tap(id) {
    if (!options().includes(id)) return;
    const cur = current();
    if (id.startsWith("out-")) cur.out = true;
    else if (!cur) passes = [...passes, { nodes: [id], out: false }];
    else cur.nodes = [...cur.nodes, id];
    render();
  }

  // Buttons: one per node, and one per stub (in above the tops, out below the bottoms).
  const mkHit = (label, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.cssText =
      `position:absolute;left:0;top:0;width:${HIT}px;height:${HIT}px;margin:0;padding:0;border:0;` +
      "border-radius:50%;background:transparent;pointer-events:auto;touch-action:manipulation;" +
      "-webkit-tap-highlight-color:transparent";
    b.setAttribute("aria-label", label);
    b.addEventListener("click", fn, { signal });
    hits.append(b);
    return b;
  };
  const nodeBtns = new Map(IDS.map((id) => [id, mkHit(id, () => tap(id))]));
  const stubBtns = {
    "in-u": mkHit("Inn på u-siden", () => tap("u1")),
    "in-v": mkHit("Inn på v-siden", () => tap("v1")),
    "out-u": mkHit("Ut på u-siden", () => tap("out-u")),
    "out-v": mkHit("Ut på v-siden", () => tap("out-v")),
  };

  const mk = (label, aria, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "sim-btn";
    b.textContent = label;
    b.setAttribute("aria-label", aria);
    b.addEventListener("click", fn, { signal });
    return b;
  };
  const undo = mk("Angre", "Ta tilbake det siste steget", () => {
    const last = passes[passes.length - 1];
    if (!last) return;
    if (last.out) last.out = false;
    else if (last.nodes.length > 1) last.nodes = last.nodes.slice(0, -1);
    else passes = passes.slice(0, -1);
    passes = [...passes];
    render();
  });
  const reset = mk("Nullstill", "Start på nytt", () => {
    passes = [];
    render();
  });
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2)";
  row.append(undo, reset);
  controls.append(row);

  function status(opts) {
    const vis = visited();
    const cur = current();
    if (!passes.length) return { text: "Trykk på en øverste node.", color: "var(--muted)" };
    if (vis.size === 12 && !cur) {
      if (passes.length === 2) return { text: "Alle 12 besøkt: begge er valgt.", color: "var(--green)", bold: true, done: true };
      return { text: `Alle 12 besøkt: ${side(passes[0].nodes[0])} er valgt.`, color: "var(--green)", bold: true, done: true };
    }
    if (!cur) {
      if (opts.length) return { text: "Gå inn på den andre siden.", color: "var(--fg)" };
      return { text: "Noen noder blir aldri besøkt.", color: "var(--red)", bold: true };
    }
    if (!opts.length) return { text: "Stien kommer ikke videre.", color: "var(--red)", bold: true };
    if (opts.some((o) => o.startsWith("out-"))) return { text: "Trykk på «ut», eller fortsett.", color: "var(--fg)" };
    return { text: "Trykk på en markert nabo.", color: "var(--fg)" };
  }

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const STATUS = Math.round(fsSm * 2.4);
    const STUB = 36; // room for a stub and its word above and below
    const areaH = h - STATUS;
    const rowGap = Math.min(48, (areaH - 2 * STUB - 2 * R - 20) / 5);
    const colGap = Math.min(150, Math.max(110, w * 0.32));
    const cx = w / 2;
    const xs = { u: cx - colGap / 2, v: cx + colGap / 2 };
    const y0 = STUB + R + 14 + Math.max(0, (areaH - 2 * STUB - 2 * R - 20 - 5 * rowGap) / 2);
    const pos = (id) => ({ x: xs[side(id)], y: y0 + (Number(id[1]) - 1) * rowGap });
    const f = (v) => v.toFixed(1);
    const opts = options();
    const st = status(opts);
    const done = !!st.done;
    const vis = visited();
    let svg = "";

    const pathEdges = new Set();
    for (const p of passes) for (let i = 1; i < p.nodes.length; i++) pathEdges.add([p.nodes[i - 1], p.nodes[i]].sort().join("-"));
    const cur = current();
    const end = cur ? cur.nodes[cur.nodes.length - 1] : null;
    const seg = (a, b) => {
      const p = pos(a);
      const q = pos(b);
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const L = Math.hypot(dx, dy) || 1;
      return `M${f(p.x + (dx / L) * R)} ${f(p.y + (dy / L) * R)} L${f(q.x - (dx / L) * R)} ${f(q.y - (dy / L) * R)}`;
    };
    const top = [];
    for (const [a, b] of EDGES) {
      const k = [a, b].sort().join("-");
      if (pathEdges.has(k)) top.push(seg(a, b));
      else if (end && ((a === end && opts.includes(b)) || (b === end && opts.includes(a))))
        svg += `<path d="${seg(a, b)}" style="stroke:color-mix(in srgb, var(--accent) 75%, transparent)" stroke-width="2.4" stroke-dasharray="5 4"/>`;
      else svg += `<path d="${seg(a, b)}" style="stroke:var(--muted)" stroke-width="1.4"/>`;
    }

    // Stubs: in above the top nodes, out below the bottom nodes.
    const stubs = {};
    for (const c of ["u", "v"]) {
      const t = pos(TOP[c]);
      const b = pos(BOTTOM[c]);
      stubs[`in-${c}`] = { x: t.x, y1: t.y - R - 22, y2: t.y - R, word: "inn", wy: t.y - R - 26 };
      stubs[`out-${c}`] = { x: b.x, y1: b.y + R + 4, y2: b.y + R + 30, word: "ut", wy: b.y + R + 36 };
    }
    const passOf = (c, io) => passes.find((p) => (io === "in" ? p.nodes[0] === TOP[c] : p.out && p.nodes[p.nodes.length - 1] === BOTTOM[c]));
    for (const [k, sb] of Object.entries(stubs)) {
      const [io, c] = k.split("-");
      const used = !!passOf(c, io);
      const can = io === "in" ? !cur && opts.includes(TOP[c]) : opts.includes(k);
      const d = `M${f(sb.x)} ${f(sb.y1)} L${f(sb.x)} ${f(sb.y2)}`;
      if (used) top.push(d);
      else svg += `<path d="${d}" style="stroke:${can ? "var(--accent)" : "var(--muted)"}" stroke-width="${can ? 2.4 : 1.4}" stroke-dasharray="3 3"/>`;
      if (can && io === "out") svg += `<circle cx="${f(sb.x)}" cy="${f((sb.y1 + sb.y2) / 2 + 3)}" r="12" style="fill:none;stroke:var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>`;
      svg += `<text x="${f(sb.x + (c === "u" ? -10 : 10))}" y="${f(io === "in" ? sb.y1 + 6 : sb.y2 + 2)}" text-anchor="${c === "u" ? "end" : "start"}" style="fill:var(--muted);font-family:var(--font-mono);font-size:var(--text-xs)">${sb.word}</text>`;
    }
    for (const d of top) {
      if (done) svg += `<path d="${d}" style="stroke:color-mix(in srgb, var(--green) 30%, transparent)" stroke-width="9" stroke-linecap="round"/><path d="${d}" style="stroke:var(--green)" stroke-width="2.6"/>`;
      else svg += `<path d="${d}" style="stroke:var(--accent)" stroke-width="3.2" stroke-linecap="round"/>`;
    }

    // Column heads.
    svg += `<text x="${f(xs.u - 34)}" y="${f(y0 + 2.5 * rowGap + 6)}" text-anchor="end" style="fill:var(--fg);font-style:italic;font-size:var(--text-lg)">u</text>`;
    svg += `<text x="${f(xs.v + 34)}" y="${f(y0 + 2.5 * rowGap + 6)}" text-anchor="start" style="fill:var(--fg);font-style:italic;font-size:var(--text-lg)">v</text>`;

    for (const id of IDS) {
      const p = pos(id);
      const on = vis.has(id);
      let fill = "var(--bg)";
      let stroke = "var(--muted)";
      let sw = 1.4;
      if (on && done) {
        fill = "color-mix(in srgb, var(--green) 22%, var(--bg))";
        stroke = "var(--green)";
        sw = 2.6;
      } else if (on) {
        fill = "color-mix(in srgb, var(--accent) 14%, var(--bg))";
        stroke = "var(--accent)";
        sw = 2.6;
      }
      if (opts.includes(id)) svg += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${R + 5}" style="fill:none;stroke:var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>`;
      if (id === end) svg += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${R + 5}" style="fill:none;stroke:var(--accent)" stroke-width="2.4"/>`;
      svg += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${R}" style="fill:${fill};stroke:${stroke}" stroke-width="${sw}"/>`;
    }

    svg += `<text x="${f(Math.max(10, xs.u - 60))}" y="${f(h - STATUS / 2 + fsSm * 0.35)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;

    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;
    for (const [id, b] of nodeBtns) {
      const p = pos(id);
      b.style.transform = `translate(${f(p.x - HIT / 2)}px, ${f(p.y - HIT / 2)}px)`;
      const can = opts.includes(id);
      b.setAttribute("aria-disabled", String(!can));
      b.style.pointerEvents = can ? "auto" : "none";
      b.setAttribute("aria-label", `Node ${Number(id[1])} på ${side(id)}-siden${vis.has(id) ? ", besøkt" : ""}${can ? ", kan velges" : ""}`);
    }
    for (const [k, b] of Object.entries(stubBtns)) {
      const sb = stubs[k];
      b.style.transform = `translate(${f(sb.x - HIT / 2)}px, ${f((sb.y1 + sb.y2) / 2 - HIT / 2)}px)`;
      const can = k.startsWith("in") ? !cur && opts.includes(TOP[k.slice(3)]) : opts.includes(k);
      b.style.pointerEvents = can ? "auto" : "none";
      b.setAttribute("aria-disabled", String(!can));
    }
    undo.disabled = !passes.length;
    reset.disabled = !passes.length;
    live.textContent = st.text;
  }

  onResize(render);
  render();
}
