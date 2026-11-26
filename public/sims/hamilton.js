/**
 * «Finn en Hamilton-sykel» for TDT4120 modul 14 «NP-kompletthet».
 *
 * The one idea: a yes-answer to HAM-CYCLE has a certificate anyone can check
 * at once, the cycle itself. For a no-answer there is nothing like it to show,
 * only attempts that stop.
 *
 * System: an undirected graph, drawn at the largest size that fits. Two
 * instances, switched by «Graf 1» and «Graf 2»:
 *  - Graf 1 is the lecture's graph (forelesning 13, slides 61–69), laid out
 *    as on the slide: 1 on top, 2 and 3 below it, 4 in the middle, 5 and 6
 *    below, 7 at the bottom. Edges 1–2, 1–3, 2–3, 2–4, 2–5, 3–4, 3–6, 4–5,
 *    4–6, 5–6, 5–7, 6–7. It has exactly two Hamilton cycles,
 *    1, 2, 4, 5, 7, 6, 3 and 1, 2, 5, 7, 6, 4, 3 (review/ham.mjs).
 *  - Graf 2 is the Petersen graph: an outer five-cycle 1–5, an inner
 *    pentagram 6–10, and a spoke from i to i + 5. It has no Hamilton cycle
 *    (every node has three neighbours, and it does have Hamilton paths, so
 *    an attempt can reach all ten nodes and still find no edge back).
 *
 * Controls: tap a node to start the path there. The unvisited neighbours of
 * the path's end get a dashed accent ring and a faint accent edge: those are
 * the nodes that can be tapped. When every node is on the path and the end is
 * a neighbour of the start, the start node is marked the same way, and
 * tapping it closes the cycle, drawn green with a band (the course's mark for
 * an answer, as in klikk.js). «Angre» takes back the last node, «Nullstill»
 * clears the path. A node is a transparent <button> over its circle, so taps,
 * clicks and Enter/Space all work and focus survives the redraw.
 *
 * One status line in a strip under the graph says what to do next, or that
 * the path is stuck (red) or closed (green).
 *
 * Drawing language as klikk.js: node circle r 14, label in mono; ordinary
 * edge --muted 1.4 px; the path in the accent, 3.2 px, its nodes pale accent
 * with an accent outline, the end node with an extra ring; the cycle green
 * with a band. Never by colour alone: the next steps are dashed, the path
 * solid, the cycle banded.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */

import { FONT, esc, lineGeom, place } from "../steppers/_graf.js";
import { GRAF1, GRAF2 } from "../steppers/_hamilton.js";

const GRAPHS = { 1: GRAF1, 2: GRAF2 };

const P = (v) => v.toFixed(1);
const R = 14;
const HIT = 40;

/** Neighbour sets: id → Set of ids. */
function neighbours(graph) {
  const nb = new Map(graph.nodes.map((n) => [n.id, new Set()]));
  for (const [a, b] of graph.edges) {
    nb.get(a).add(b);
    nb.get(b).add(a);
  }
  return nb;
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  let which = 1;
  let graph = GRAPHS[which];
  let nb = neighbours(graph);
  let path = [];
  let closed = false;

  // ── scene ────────────────────────────────────────────────────────────────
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

  /** The nodes the path can go to next (the start node when it can close). */
  function nextNodes() {
    if (closed) return [];
    if (!path.length) return graph.nodes.map((n) => n.id);
    const end = path[path.length - 1];
    if (path.length === graph.nodes.length) return nb.get(end).has(path[0]) && path.length > 2 ? [path[0]] : [];
    return [...nb.get(end)].filter((v) => !path.includes(v)).sort((a, b) => a - b);
  }

  function tap(id) {
    if (closed) return;
    const opts = nextNodes();
    if (!opts.includes(id)) return;
    if (path.length === graph.nodes.length && id === path[0]) closed = true;
    else path = [...path, id];
    render();
  }

  let buttons = new Map();
  function makeButtons() {
    buttons = new Map();
    hits.replaceChildren();
    for (const id of graph.nodes.map((n) => n.id).sort((a, b) => a - b)) {
      const b = document.createElement("button");
      b.type = "button";
      b.style.cssText =
        `position:absolute;left:0;top:0;width:${HIT}px;height:${HIT}px;margin:0;padding:0;border:0;` +
        "border-radius:50%;background:transparent;pointer-events:auto;touch-action:manipulation;" +
        "-webkit-tap-highlight-color:transparent";
      b.setAttribute("aria-label", `Node ${id}`);
      b.addEventListener("click", () => tap(id), { signal });
      buttons.set(id, b);
      hits.append(b);
    }
  }

  // ── kontroller ─────────────────────────────────────────────────────────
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
  pick.setAttribute("aria-label", "Graf");
  pick.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2)";
  const pickBtns = {};
  for (const k of [1, 2]) {
    pickBtns[k] = mk(`Graf ${k}`, k === 1 ? "Graf 1, sju noder" : "Graf 2, ti noder", () => {
      which = k;
      graph = GRAPHS[k];
      nb = neighbours(graph);
      path = [];
      closed = false;
      makeButtons();
      render();
    });
    pick.append(pickBtns[k]);
  }
  const undo = mk("Angre", "Ta bort den siste noden på stien", () => {
    if (closed) closed = false;
    else path = path.slice(0, -1);
    render();
  });
  const reset = mk("Nullstill", "Fjern hele stien", () => {
    path = [];
    closed = false;
    render();
  });
  const acts = document.createElement("span");
  acts.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2)";
  acts.append(undo, reset);
  const row = document.createElement("div");
  row.style.cssText = "display:flex;flex-wrap:wrap;gap:var(--space-2) var(--space-4);align-items:center";
  row.append(pick, acts);
  controls.append(row);

  /** The status sentence and its colour. */
  function status(opts) {
    const n = graph.nodes.length;
    if (closed) return { text: "En Hamilton-sykel.", color: "var(--green)", bold: true };
    if (!path.length) return { text: "Trykk på en node for å starte.", color: "var(--muted)" };
    if (path.length === n && opts.length) return { text: `Trykk på ${path[0]} for å lukke sykelen.`, color: "var(--fg)" };
    if (path.length === n) return { text: "Ingen kant tilbake til startnoden.", color: "var(--red)", bold: true };
    if (!opts.length) return { text: "Stien kommer ikke videre.", color: "var(--red)", bold: true };
    return { text: "Trykk på en markert nabo.", color: "var(--fg)" };
  }

  // ── tegning ─────────────────────────────────────────────────────────────
  let lastLive = null;
  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) {
      art.innerHTML = "";
      return;
    }
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const STRIP = Math.round(fsSm * 2.4);
    const pad = R + 10;
    const gxs = graph.nodes.map((n) => n.gx);
    const gys = graph.nodes.map((n) => n.gy);
    const gw = Math.max(...gxs) - Math.min(...gxs) || 1;
    const gh = Math.max(...gys) - Math.min(...gys) || 1;
    const areaH = h - STRIP;
    // Graf 1 may stretch sideways (it is tall and narrow); Graf 2 keeps its
    // circle round.
    const STRETCH = which === 1 ? 1.6 : 1;
    let sx = (w - 2 * pad) / gw;
    let sy = (areaH - 2 * pad) / gh;
    sx = Math.min(sx, sy * STRETCH);
    sy = Math.min(sy, sx * (which === 1 ? 1.35 : 1));
    const bw = gw * sx + 2 * pad;
    const bh = gh * sy + 2 * pad;
    const box = { x: (w - bw) / 2, y: Math.max(0, (areaH - bh) / 2), w: bw, h: bh };
    const pos = place(graph.nodes, box, { l: pad, r: pad, t: pad, b: pad });

    const opts = nextNodes();
    const st = status(opts);
    const end = path[path.length - 1];
    const shape = { r: R };
    const onPath = new Map();
    for (let i = 1; i < path.length; i++) {
      onPath.set(`${Math.min(path[i - 1], path[i])}-${Math.max(path[i - 1], path[i])}`, true);
    }
    if (closed) onPath.set(`${Math.min(end, path[0])}-${Math.max(end, path[0])}`, true);
    const isPathEdge = (a, b) => onPath.has(`${Math.min(a, b)}-${Math.max(a, b)}`);
    const isNext = (a, b) => path.length > 0 && ((a === end && opts.includes(b)) || (b === end && opts.includes(a)));

    let svg = "";
    const line = (d, stroke, wdt, extra = "") =>
      (svg += `<path d="${d}" fill="none" stroke-linecap="round" style="stroke:${stroke}" stroke-width="${wdt}"${extra}/>`);
    // Ordinary edges first, then the next steps, then the path on top.
    const top = [];
    const nexts = [];
    for (const [a, b] of graph.edges) {
      const g = lineGeom(pos.get(a), pos.get(b), shape, shape);
      if (isPathEdge(a, b)) top.push(g);
      else if (isNext(a, b)) nexts.push(g);
      else line(g.d, "var(--muted)", 1.4);
    }
    for (const g of nexts) line(g.d, "color-mix(in srgb, var(--accent) 75%, transparent)", 2.4, ` stroke-dasharray="5 4"`);
    for (const g of top) {
      if (closed) {
        line(g.d, "color-mix(in srgb, var(--green) 30%, transparent)", 10);
        line(g.d, "var(--green)", 2.6);
      } else line(g.d, "var(--accent)", 3.2);
    }

    for (const n of graph.nodes) {
      const p = pos.get(n.id);
      const on = path.includes(n.id);
      let fill = "var(--bg)";
      let stroke = "var(--muted)";
      let ink = "var(--fg)";
      let sw = 1.4;
      if (on && closed) {
        fill = "color-mix(in srgb, var(--green) 22%, var(--bg))";
        stroke = "var(--green)";
        sw = 2.6;
      } else if (on) {
        fill = "color-mix(in srgb, var(--accent) 14%, var(--bg))";
        stroke = "var(--accent)";
        sw = 2.6;
      }
      if (path.length && opts.includes(n.id)) {
        svg += `<circle cx="${P(p.x)}" cy="${P(p.y)}" r="${R + 5}" style="fill:none;stroke:var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>`;
      }
      if (!closed && n.id === end) {
        svg += `<circle cx="${P(p.x)}" cy="${P(p.y)}" r="${R + 5}" style="fill:none;stroke:var(--accent)" stroke-width="2.4"/>`;
      }
      svg +=
        `<circle cx="${P(p.x)}" cy="${P(p.y)}" r="${R}" style="fill:${fill};stroke:${stroke}" stroke-width="${sw}"/>` +
        `<text x="${P(p.x)}" y="${P(p.y + 4)}" text-anchor="middle" style="fill:${ink};${FONT};font-weight:600">${esc(n.id)}</text>`;
    }

    // The status line in the strip under the graph, under the graph's left edge.
    const xs = graph.nodes.map((n) => pos.get(n.id).x);
    const left = Math.max(12, Math.min(...xs) - R);
    const ty = h - STRIP / 2 + fsSm * 0.35;
    svg +=
      `<text x="${P(left)}" y="${P(ty)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)` +
      `${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;

    art.innerHTML =
      `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" ` +
      `preserveAspectRatio="none" style="display:block">${svg}</svg>`;

    for (const [id, b] of buttons) {
      const p = pos.get(id);
      b.style.transform = `translate(${P(p.x - HIT / 2)}px, ${P(p.y - HIT / 2)}px)`;
      const can = opts.includes(id);
      b.setAttribute("aria-disabled", String(!can));
      b.setAttribute(
        "aria-label",
        `Node ${id}${path.includes(id) ? ", på stien" : ""}${can && path.length ? ", kan velges" : ""}`,
      );
    }
    for (const k of [1, 2]) pickBtns[k].setAttribute("aria-pressed", String(k === which));
    undo.disabled = !path.length;
    reset.disabled = !path.length;
    if (lastLive !== null && st.text !== lastLive) live.textContent = st.text;
    lastLive = st.text;
  }

  makeButtons();
  onResize(render);
  render();
}
