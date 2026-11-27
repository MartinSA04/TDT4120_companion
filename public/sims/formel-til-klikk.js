/**
 * «Fra formel til klikk» for TDT4120 modul 15 «NP-komplette problemer».
 *
 * The one idea: 3-CNF-SAT reduces to CLIQUE. The graph has a node for each
 * literal, grouped by disjunksjon, and an edge between two literals in
 * different disjunksjoner that can be true at the same time (they are not x
 * and ¬x). A clique with one node per disjunksjon picks one literal in each
 * that can all be true together, so it is a satisfying assignment.
 *
 * System: the lecture's formula (forelesning 14, slides 69–72)
 * φ = (x1 ∨ ¬x2 ∨ ¬x3) ∧ (¬x1 ∨ x2 ∨ x3) ∧ (x1 ∨ x2 ∨ x3), laid out as on the
 * slide: the first disjunksjon in a row on top, the second down the left, the
 * third down the right, with ∨ between the nodes of a disjunksjon. Nine nodes,
 * 21 edges (review/facts.mjs), and twelve cliques with three nodes.
 *
 * Controls: tap a node to select it, tap again to drop it. Edges between
 * selected nodes are drawn in the accent; two selected nodes with no edge
 * between them get a red dashed line, and the status line names them. Three
 * selected nodes that are all neighbours turn green with a band, and the
 * status line gives the assignment they make true («–» for a variable the
 * clique leaves free).
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { crossBadge, lit, litText, tokens } from "./_formel.js";

const PHI = [
  [1, -2, -3],
  [-1, 2, 3],
  [1, 2, 3],
];
const W0 = 340;
const H0 = 312;
const POS = [
  [[95, 54], [170, 54], [245, 54]],
  [[52, 140], [92, 212], [132, 284]],
  [[288, 140], [248, 212], [208, 284]],
];
const NODES = PHI.flatMap((c, ci) => c.map((l, li) => ({ id: ci * 3 + li, ci, l, gx: POS[ci][li][0], gy: POS[ci][li][1] })));
const adjacent = (a, b) => a.ci !== b.ci && a.l !== -b.l;
const EDGES = [];
for (let i = 0; i < NODES.length; i++) for (let j = i + 1; j < NODES.length; j++) if (adjacent(NODES[i], NODES[j])) EDGES.push([i, j]);
const R = 18;
const HIT = 44;

export default function init({ stage, controls, getSize, onResize, signal }) {
  let sel = [];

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

  const btns = NODES.map((n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.cssText =
      `position:absolute;left:0;top:0;width:${HIT}px;height:${HIT}px;margin:0;padding:0;border:0;` +
      "border-radius:50%;background:transparent;pointer-events:auto;touch-action:manipulation;" +
      "-webkit-tap-highlight-color:transparent";
    b.addEventListener("click", () => {
      sel = sel.includes(n.id) ? sel.filter((v) => v !== n.id) : [...sel, n.id];
      render();
    }, { signal });
    hits.append(b);
    return b;
  });

  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "sim-btn";
  reset.textContent = "Nullstill";
  reset.setAttribute("aria-label", "Fjern alle valgte noder");
  reset.addEventListener("click", () => {
    sel = [];
    render();
  }, { signal });
  controls.append(reset);

  /** The first selected pair with no edge, or null. */
  function missing() {
    for (let i = 0; i < sel.length; i++)
      for (let j = i + 1; j < sel.length; j++) if (!adjacent(NODES[sel[i]], NODES[sel[j]])) return [sel[i], sel[j]];
    return null;
  }

  function status() {
    const m = missing();
    if (!sel.length) return { tok: ["Trykk på en node for å velge den."], color: "var(--muted)" };
    if (m) return { tok: ["Ingen kant mellom ", lit(NODES[m[0]].l), " og ", lit(NODES[m[1]].l), "."], color: "var(--red)", bold: true, plain: `Ingen kant mellom ${litText(NODES[m[0]].l)} og ${litText(NODES[m[1]].l)}.` };
    if (sel.length < 3) return { tok: ["Velg flere noder."], color: "var(--fg)" };
    const val = [1, 2, 3].map((v) => {
      const hit = sel.map((i) => NODES[i].l).find((l) => Math.abs(l) === v);
      return hit == null ? "–" : hit > 0 ? "1" : "0";
    });
    return {
      tok: ["Klikk: ", ["x", 1], ` = ${val[0]}, `, ["x", 2], ` = ${val[1]}, `, ["x", 3], ` = ${val[2]}`],
      color: "var(--green)",
      bold: true,
      plain: `En klikk med tre noder. x1 = ${val[0]}, x2 = ${val[1]}, x3 = ${val[2]}.`,
      done: true,
    };
  }

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const STATUS = Math.round(fsSm * 2.4);
    const areaH = h - STATUS;
    const s = Math.min((w - 2 * R - 8) / (W0 - 2 * R), (areaH - 2 * R - 4) / (H0 - 2 * R), 1.35);
    const ox = (w - W0 * s) / 2;
    const oy = Math.max(2, (areaH - H0 * s) / 2);
    const X = (v) => ox + v * s;
    const Y = (v) => oy + v * s;
    const f = (v) => v.toFixed(1);
    const st = status();
    const m = missing();
    const done = !!st.done;
    let svg = "";

    // Edges: ordinary ones thin, those between selected nodes in the accent (green when done).
    const top = [];
    for (const [a, b] of EDGES) {
      const A = NODES[a];
      const B = NODES[b];
      const d = `M${f(X(A.gx))} ${f(Y(A.gy))} L${f(X(B.gx))} ${f(Y(B.gy))}`;
      if (sel.includes(a) && sel.includes(b)) top.push(d);
      else svg += `<path d="${d}" style="stroke:var(--muted)" stroke-width="1.1" stroke-opacity="0.75"/>`;
    }
    for (const d of top) {
      if (done) svg += `<path d="${d}" style="stroke:color-mix(in srgb, var(--green) 30%, transparent)" stroke-width="10" stroke-linecap="round"/><path d="${d}" style="stroke:var(--green)" stroke-width="2.6"/>`;
      else svg += `<path d="${d}" style="stroke:var(--accent)" stroke-width="3.2" stroke-linecap="round"/>`;
    }
    // Every selected pair with no edge: dashed, with a ✗ in the middle.
    const badges = [];
    for (let i = 0; i < sel.length; i++)
      for (let j = i + 1; j < sel.length; j++) {
        const A = NODES[sel[i]];
        const B = NODES[sel[j]];
        if (adjacent(A, B)) continue;
        const ax = X(A.gx);
        const ay = Y(A.gy);
        const bx = X(B.gx);
        const by = Y(B.gy);
        if (A.ci === B.ci && Math.abs((A.id % 3) - (B.id % 3)) === 2) {
          // Bow away from the middle of the figure.
          let mx = (A.gx + B.gx) / 2;
          let my = (A.gy + B.gy) / 2;
          const dx = mx - 170;
          const dy = my - 170;
          const L = Math.hypot(dx, dy) || 1;
          const cx = X(mx + (dx / L) * 80);
          const cy = Y(my + (dy / L) * 80);
          svg += `<path d="M${f(ax)} ${f(ay)} Q${f(cx)} ${f(cy)} ${f(bx)} ${f(by)}" fill="none" style="stroke:var(--fg)" stroke-width="2" stroke-dasharray="5 4"/>`;
          badges.push(crossBadge((ax + 2 * cx + bx) / 4, (ay + 2 * cy + by) / 4));
        } else {
          svg += `<path d="M${f(ax)} ${f(ay)} L${f(bx)} ${f(by)}" style="stroke:var(--fg)" stroke-width="2" stroke-dasharray="5 4"/>`;
          badges.push(crossBadge((ax + bx) / 2, (ay + by) / 2));
        }
      }

    // ∨ between the nodes of a disjunksjon, pushed away from the middle of the figure.
    const cx0 = 170;
    const cy0 = 170;
    for (const c of POS)
      for (let i = 0; i < 2; i++) {
        let mx = (c[i][0] + c[i + 1][0]) / 2;
        let my = (c[i][1] + c[i + 1][1]) / 2;
        const dx = mx - cx0;
        const dy = my - cy0;
        const L = Math.hypot(dx, dy) || 1;
        mx += (dx / L) * 13;
        my += (dy / L) * 13;
        svg += `<text x="${f(X(mx))}" y="${f(Y(my) + 5)}" text-anchor="middle" style="fill:var(--muted);font-size:var(--text-sm)">∨</text>`;
      }

    for (const n of NODES) {
      const on = sel.includes(n.id);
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
      svg +=
        `<circle cx="${f(X(n.gx))}" cy="${f(Y(n.gy))}" r="${R}" style="fill:${fill};stroke:${stroke}" stroke-width="${sw}"/>` +
        `<text x="${f(X(n.gx) + (n.l < 0 ? -1 : 0))}" y="${f(Y(n.gy) + 4.5)}" text-anchor="middle" style="fill:var(--fg);font-size:var(--text-sm)${on ? ";font-weight:600" : ""}">${tokens([lit(n.l)], 3)}</text>`;
    }

    svg += badges.join("");
    svg +=
      `<text x="${f(Math.max(10, X(20)))}" y="${f(h - STATUS / 2 + fsSm * 0.35)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)${st.bold ? ";font-weight:600" : ""}">${tokens(st.tok, 3)}</text>`;

    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;
    NODES.forEach((n, i) => {
      const b = btns[i];
      b.style.transform = `translate(${f(X(n.gx) - HIT / 2)}px, ${f(Y(n.gy) - HIT / 2)}px)`;
      b.setAttribute("aria-pressed", String(sel.includes(n.id)));
      b.setAttribute("aria-label", `${litText(n.l)} i disjunksjon ${n.ci + 1}`);
    });
    reset.disabled = !sel.length;
    live.textContent = st.plain ?? st.tok.map((t) => (typeof t === "string" ? t : t.join(""))).join("");
  }

  onResize(render);
  render();
}

