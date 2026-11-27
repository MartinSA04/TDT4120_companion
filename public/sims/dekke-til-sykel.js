/**
 * «Fra nodedekke til Hamilton-sykel» for TDT4120 modul 15 «NP-komplette problemer».
 *
 * The one idea: in the graph the reduction builds, a Hamilton cycle runs from
 * one selector node through all the innretninger in one node's list, on to
 * the next selector node, through another node's list, and so on. The k lists
 * it runs through are k nodes of G, and an innretning that no chosen list
 * reaches is never visited. So a Hamilton cycle exists exactly when some k
 * nodes cover every edge.
 *
 * System: the lecture's example (forelesning 14, slides 115–119): G has the
 * nodes w, x (top) and z, y (bottom) and the edges wx, wz, wy, xy, and k = 2.
 * Under G the built graph: the innretninger for wx, wz, wy and xy stacked as on
 * the slide, each drawn small with its 12 nodes as in the sim «Gjennom en
 * innretning», the left column for the first letter and the right for the
 * second. The lists: w: wx, wz, wy; x: wx, xy; y: wy, xy; z: wz. The bottom
 * of one innretning in a list is joined to the top of the next on the same
 * node's side. Selector node 1 is on the left and 2 on the right; each is
 * joined to the first and last node of every list, and only the joins the
 * cycle uses are drawn.
 *
 * Controls: tap two nodes in G. The cycle is drawn through the actual nodes:
 * from selector 1 through the first chosen node's list to selector 2, and
 * through the second node's list back to 1. In an innretning whose edge has
 * only one end chosen the cycle visits all 12 nodes on that end's side; with
 * both ends chosen, each list passes straight down its own column. An
 * innretning that neither list reaches gets a ✗, and so does its edge in G.
 * Tapping a third node replaces the first one chosen.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { esc } from "../steppers/_graf.js";
import { crossBadge } from "./_formel.js";

const GN = { w: [0, 0], x: [1, 0], z: [0, 1], y: [1, 1] };
const GORDER = ["w", "x", "y", "z"];
const GE = [["w", "x"], ["w", "z"], ["w", "y"], ["x", "y"]];
const BOXES = GE.map(([a, b]) => ({ id: a + b, a, b })); // left column = a, right column = b
const LISTS = { w: ["wx", "wz", "wy"], x: ["wx", "xy"], y: ["wy", "xy"], z: ["wz"] };
const R = 15;
const HIT = 40;

/** The 12 nodes a pass visits in a box, as [column, row] (column 0 = left, rows 1–6). */
function passNodes(box, node, both) {
  const c = box.a === node ? 0 : 1;
  const o = 1 - c;
  if (both) return [1, 2, 3, 4, 5, 6].map((r) => [c, r]);
  return [[c, 1], [c, 2], [c, 3], [o, 1], [o, 2], [o, 3], [o, 4], [o, 5], [o, 6], [c, 4], [c, 5], [c, 6]];
}

export default function init({ stage, controls, getSize, onResize, signal }) {
  let chosen = [];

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

  const btns = new Map(
    Object.keys(GN).map((id) => {
      const b = document.createElement("button");
      b.type = "button";
      b.style.cssText =
        `position:absolute;left:0;top:0;width:${HIT}px;height:${HIT}px;margin:0;padding:0;border:0;` +
        "border-radius:50%;background:transparent;pointer-events:auto;touch-action:manipulation;" +
        "-webkit-tap-highlight-color:transparent";
      b.addEventListener("click", () => {
        if (chosen.includes(id)) chosen = chosen.filter((v) => v !== id);
        else chosen = [...chosen, id].slice(-2);
        render();
      }, { signal });
      hits.append(b);
      return [id, b];
    }),
  );

  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "sim-btn";
  reset.textContent = "Nullstill";
  reset.setAttribute("aria-label", "Fjern de valgte nodene");
  reset.addEventListener("click", () => {
    chosen = [];
    render();
  }, { signal });
  controls.append(reset);

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const STATUS = Math.round(fsSm * 2.4);
    const f = (v) => v.toFixed(1);
    const S = [...chosen].sort((p, q) => GORDER.indexOf(p) - GORDER.indexOf(q));
    const full = S.length === 2;
    const visited = new Set(full ? S.flatMap((n) => LISTS[n]) : []);
    const unvisited = full ? BOXES.filter((b) => !visited.has(b.id)) : [];
    const ok = full && unvisited.length === 0;

    // ── layout ──
    const GH = 74; // G's height (node centres span GH − 2R)
    const GW = 96;
    const gTop = 14 + R;
    const BW = Math.min(150, w - 170);
    const bx = (w - BW) / 2;
    const top = gTop + GH + 26;
    const GAP = 26;
    const avail = h - STATUS - top - 12;
    const BH = Math.min(80, (avail - 3 * GAP) / 4);
    const rowGap = (BH - 14) / 5;
    const colX = [bx + 22, bx + BW - 22];
    const boxY = (i) => top + i * (BH + GAP);
    const node = (bi, c, r) => ({ x: colX[c], y: boxY(bi) + 7 + (r - 1) * rowGap });
    const boxIndex = Object.fromEntries(BOXES.map((b, i) => [b.id, i]));
    const midY = top + (4 * BH + 3 * GAP) / 2;
    const sel = { 1: { x: bx - 46, y: midY }, 2: { x: bx + BW + 46, y: midY } };
    const gpos = (id) => ({ x: w / 2 - GW / 2 + GN[id][0] * GW, y: gTop + GN[id][1] * (GH - 2 * R + 6) });

    let svg = "";
    const line = (d, stroke, sw, extra = "") => (svg += `<path d="${d}" fill="none" stroke-linejoin="round" stroke-linecap="round" style="stroke:${stroke}" stroke-width="${sw}"${extra}/>`);
    const poly = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${f(p.x)} ${f(p.y)}`).join(" ");
    const badges = [];

    // ── G ──
    for (const [a, b] of GE) {
      const p = gpos(a);
      const q = gpos(b);
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const L = Math.hypot(dx, dy);
      const d = `M${f(p.x + (dx / L) * R)} ${f(p.y + (dy / L) * R)} L${f(q.x - (dx / L) * R)} ${f(q.y - (dy / L) * R)}`;
      const unc = unvisited.some((u) => u.id === a + b);
      line(d, unc ? "var(--fg)" : ok ? "var(--green)" : "var(--muted)", unc ? 2.6 : ok ? 2.4 : 1.4, unc ? ' stroke-dasharray="5 4"' : "");
      if (unc) badges.push(crossBadge((p.x + q.x) / 2, (p.y + q.y) / 2));
    }
    for (const id of Object.keys(GN)) {
      const p = gpos(id);
      const on = chosen.includes(id);
      const fill = on ? (ok ? "color-mix(in srgb, var(--green) 22%, var(--bg))" : "color-mix(in srgb, var(--accent) 16%, var(--bg))") : "var(--bg)";
      const stroke = on ? (ok ? "var(--green)" : "var(--accent)") : "var(--muted)";
      svg +=
        `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${R}" style="fill:${fill};stroke:${stroke}" stroke-width="${on ? 2.6 : 1.4}"/>` +
        `<text x="${f(p.x)}" y="${f(p.y + 5)}" text-anchor="middle" style="fill:var(--fg);font-style:italic;font-size:var(--text-base)${on ? ";font-weight:700" : ""}">${id}</text>`;
    }
    svg += `<text x="${f(gpos("x").x + R + 14)}" y="${f(gpos("x").y + 5)}" style="fill:var(--fg);font-size:var(--text-sm)"><tspan style="font-style:italic">k</tspan> = 2</text>`;

    // ── the built graph: boxes with their 12 nodes and 16 edges ──
    BOXES.forEach((b, i) => {
      const y0 = boxY(i);
      const miss = unvisited.includes(b);
      svg += `<rect x="${f(bx)}" y="${f(y0 - 4)}" width="${f(BW)}" height="${f(BH)}" rx="8" style="fill:none;stroke:${miss ? "var(--fg)" : "var(--border)"}" stroke-width="${miss ? 2 : 1.2}"${miss ? ' stroke-dasharray="5 4"' : ""}/>`;
      if (miss) badges.push(crossBadge(bx + BW, y0 - 4));
      const n = (c, r) => node(i, c, r);
      const E = [];
      for (const c of [0, 1]) for (let r = 1; r < 6; r++) E.push([n(c, r), n(c, r + 1)]);
      E.push([n(0, 1), n(1, 3)], [n(0, 3), n(1, 1)], [n(0, 4), n(1, 6)], [n(0, 6), n(1, 4)]);
      for (const [p, q] of E) line(`M${f(p.x)} ${f(p.y)} L${f(q.x)} ${f(q.y)}`, "var(--muted)", 1, ' stroke-opacity="0.8"');
      svg += `<text x="${f(bx + BW / 2)}" y="${f(n(0, 1).y + 4)}" text-anchor="middle" style="fill:var(--fg);font-style:italic;font-size:var(--text-sm)">${b.a}${b.b}</text>`;
    });

    // List joins: bottom of one innretning to the top of the next, on the node's side.
    const colOf = (boxId, nd) => (BOXES[boxIndex[boxId]].a === nd ? 0 : 1);
    const join = (nd, b1, b2) => {
      const i1 = boxIndex[b1];
      const i2 = boxIndex[b2];
      const p = node(i1, colOf(b1, nd), 6);
      const q = node(i2, colOf(b2, nd), 1);
      if (i2 === i1 + 1) return [p, { x: p.x, y: p.y + GAP / 2 + 1 }, { x: q.x, y: q.y - GAP / 2 - 1 }, q];
      // A join that skips innretninger runs down a channel right of the boxes.
      const ch = bx + BW + 14;
      return [p, { x: p.x, y: p.y + 10 }, { x: ch, y: p.y + 10 }, { x: ch, y: q.y - 12 }, { x: q.x, y: q.y - 12 }, q];
    };
    const joins = [];
    for (const [nd, list] of Object.entries(LISTS)) for (let i = 1; i < list.length; i++) joins.push({ nd, pts: join(nd, list[i - 1], list[i]) });
    for (const j of joins) if (!(full && S.includes(j.nd))) line(poly(j.pts), "var(--muted)", 1.3);

    // ── the cycle ──
    if (full) {
      const ink = ok ? "var(--green)" : "var(--accent)";
      const segs = [];
      // Selector to a list's first top node, and a list's last bottom node to a selector,
      // routed above or below the box and down a channel beside the boxes.
      const toTop = (k, p) => {
        const s = sel[k];
        const ch = k === 1 ? bx - 22 : bx + BW + 26;
        return [s, { x: ch, y: s.y }, { x: ch, y: p.y - 13 }, { x: p.x, y: p.y - 13 }, p];
      };
      const fromBottom = (p, k) => {
        const s = sel[k];
        const ch = k === 1 ? bx - 30 : bx + BW + 34;
        return [p, { x: p.x, y: p.y + 12 }, { x: ch, y: p.y + 12 }, { x: ch, y: s.y }, s];
      };
      S.forEach((nd, idx) => {
        const from = idx === 0 ? 1 : 2;
        const to = idx === 0 ? 2 : 1;
        const list = LISTS[nd];
        let pts = [];
        list.forEach((bid, li) => {
          const b = BOXES[boxIndex[bid]];
          const other = b.a === nd ? b.b : b.a;
          const ns = passNodes(b, nd, S.includes(other)).map(([c, r]) => node(boxIndex[bid], c, r));
          if (li === 0) segs.push(toTop(from, ns[0]));
          else segs.push(joins.find((j) => j.nd === nd && j.pts[j.pts.length - 1].y === ns[0].y && j.pts[j.pts.length - 1].x === ns[0].x).pts);
          pts = ns;
          segs.push(ns);
          if (li === list.length - 1) segs.push(fromBottom(ns[ns.length - 1], to));
        });
      });
      for (const s of segs) {
        if (ok) line(poly(s), "color-mix(in srgb, var(--green) 28%, transparent)", 7);
        line(poly(s), ink, ok ? 2.4 : 2.6);
      }
      // The nodes the cycle visits, as small filled dots.
      for (const nd of S)
        for (const bid of LISTS[nd]) {
          const b = BOXES[boxIndex[bid]];
          const other = b.a === nd ? b.b : b.a;
          for (const [c, r] of passNodes(b, nd, S.includes(other))) {
            const p = node(boxIndex[bid], c, r);
            svg += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="3.6" style="fill:${ink}"/>`;
          }
        }
    }
    // Unvisited nodes: small open circles.
    BOXES.forEach((b, i) => {
      for (const c of [0, 1])
        for (let r = 1; r <= 6; r++) {
          const vis = full && S.some((nd) => LISTS[nd].includes(b.id) && passNodes(b, nd, S.includes(b.a === nd ? b.b : b.a)).some(([cc, rr]) => cc === c && rr === r));
          if (vis) continue;
          const p = node(i, c, r);
          svg += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="3.2" style="fill:var(--bg);stroke:var(--muted)" stroke-width="1.2"/>`;
        }
    });

    // Selector nodes.
    for (const k of [1, 2]) {
      const p = sel[k];
      svg +=
        `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="13" style="fill:${ok ? "color-mix(in srgb, var(--green) 22%, var(--bg))" : "var(--bg)"};stroke:${ok ? "var(--green)" : full ? "var(--accent)" : "var(--muted)"}" stroke-width="${full ? 2.4 : 1.4}"/>` +
        `<text x="${f(p.x)}" y="${f(p.y + 4)}" text-anchor="middle" style="fill:var(--fg);font-family:var(--font-mono);font-size:var(--text-xs);font-weight:700">${k}</text>`;
    }

    svg += badges.join("");

    let st;
    if (!full) st = { text: chosen.length ? "Velg én node til i G." : "Velg to noder i G.", color: "var(--muted)" };
    else if (ok) st = { text: "En Hamilton-sykel.", color: "var(--green)", bold: true };
    else st = { text: `${unvisited.map((u) => u.id).join(" og ")} blir ikke besøkt.`, color: "var(--red)", bold: true };
    svg += `<text x="${f(Math.max(10, sel[1].x - 13))}" y="${f(h - STATUS / 2 + fsSm * 0.35)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;

    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;
    for (const [id, b] of btns) {
      const p = gpos(id);
      b.style.transform = `translate(${f(p.x - HIT / 2)}px, ${f(p.y - HIT / 2)}px)`;
      b.setAttribute("aria-pressed", String(chosen.includes(id)));
      b.setAttribute("aria-label", `Node ${id} i G${chosen.includes(id) ? ", valgt" : ""}`);
    }
    reset.disabled = !chosen.length;
    live.textContent = !full
      ? st.text
      : ok
        ? `Nodene ${S.join(" og ")} dekker alle kantene, og sykelen besøker alle innretningene.`
        : `Nodene ${S.join(" og ")} dekker ikke kanten ${unvisited.map((u) => u.id).join(" og ")}, så den innretningen blir ikke besøkt.`;
  }

  onResize(render);
  render();
}
