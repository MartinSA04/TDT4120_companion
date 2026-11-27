/**
 * «Klikk og nodedekke» for TDT4120 modul 15 «NP-komplette problemer».
 *
 * The one idea: CLIQUE reduces to VERTEX-COVER through the complement. A set
 * S is a clique in G exactly when no edge of Ḡ has both ends in S, and that is
 * exactly when the other nodes, V − S, cover every edge of Ḡ. A clique with k
 * nodes in G is a cover with |V| − k nodes in Ḡ.
 *
 * System: the lecture's graph (forelesning 14, slides 62 and 83–87), laid out
 * as on the slide: 4 and 5 on top, 3 and 6 in the middle, 2 and 1 at the
 * bottom. G has the edges 4–5, 4–3, 4–2, 4–1, 5–2, 5–1, 3–6, 3–1, 2–6, 2–1;
 * Ḡ has the five pairs G lacks: 1–6, 2–3, 3–5, 4–6, 5–6. The largest clique
 * is 1, 2, 4, 5 (review/facts.mjs), and 3 and 6 cover Ḡ. G and Ḡ stand side
 * by side when there is room, one above the other on a phone.
 *
 * Controls: tap a node in either graph to put it in S or take it out. In G
 * the nodes of the chosen set K are filled in the accent and the edges inside S drawn in the
 * accent; a pair in S with no edge gets a red dashed line. In Ḡ the nodes
 * outside S, the cover, get a thick ring; an edge of Ḡ with both ends in S is
 * not covered and is drawn red. When S is a clique, its edges in G and the
 * cover's rings in Ḡ are green. The missing pairs in G are the uncovered
 * edges in Ḡ, so the red marks always come in matching pairs.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { FONT, esc } from "../steppers/_graf.js";
import { crossBadge } from "./_formel.js";

const POS = { 4: [60, 20], 5: [140, 20], 3: [20, 90], 6: [180, 90], 2: [60, 160], 1: [140, 160] };
const IDS = [1, 2, 3, 4, 5, 6];
const G = [[4, 5], [4, 3], [4, 2], [4, 1], [5, 2], [5, 1], [3, 6], [3, 1], [2, 6], [2, 1]];
const key = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
const inG = new Set(G.map(([a, b]) => key(a, b)));
const GBAR = [];
for (let a = 1; a <= 6; a++) for (let b = a + 1; b <= 6; b++) if (!inG.has(key(a, b))) GBAR.push([a, b]);
const R = 15;
const HIT = 40;

export default function init({ stage, controls, getSize, onResize, signal }) {
  let S = new Set();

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

  const toggle = (id) => {
    S = new Set(S);
    if (S.has(id)) S.delete(id);
    else S.add(id);
    render();
  };
  // One button per node per graph.
  const btns = [];
  for (const panel of ["G", "Ḡ"])
    for (const id of IDS) {
      const b = document.createElement("button");
      b.type = "button";
      b.style.cssText =
        `position:absolute;left:0;top:0;width:${HIT}px;height:${HIT}px;margin:0;padding:0;border:0;` +
        "border-radius:50%;background:transparent;pointer-events:auto;touch-action:manipulation;" +
        "-webkit-tap-highlight-color:transparent";
      b.addEventListener("click", () => toggle(id), { signal });
      hits.append(b);
      btns.push({ panel, id, b });
    }

  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "sim-btn";
  reset.textContent = "Nullstill";
  reset.setAttribute("aria-label", "Tøm mengden K");
  reset.addEventListener("click", () => {
    S = new Set();
    render();
  }, { signal });
  controls.append(reset);

  function state() {
    const missingG = [];
    const s = [...S];
    for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (!inG.has(key(s[i], s[j]))) missingG.push([s[i], s[j]]);
    return { missingG, clique: S.size > 0 && missingG.length === 0 };
  }

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const STATUS = Math.round(fsSm * 2.4);
    const areaH = h - STATUS;
    const wide = w >= 520;
    const PW = 200; // a panel's design width (node centres span 20–180)
    const PH = 180;
    const LBL = 22; // room for the panel's name
    let s;
    let boxes;
    if (wide) {
      s = Math.min((w / 2 - 24) / PW, (areaH - LBL - 8) / PH, 1.5);
      const pw = PW * s;
      const gap = Math.max(24, (w - 2 * pw) / 3);
      const top = LBL + Math.max(0, (areaH - LBL - PH * s) / 2);
      boxes = [
        { x: gap, y: top },
        { x: 2 * gap + pw, y: top },
      ];
    } else {
      s = Math.min((w - 40) / PW, (areaH / 2 - LBL - 6) / PH, 1.3);
      const pw = PW * s;
      const half = areaH / 2;
      boxes = [
        { x: (w - pw) / 2, y: LBL + Math.max(0, (half - LBL - PH * s) / 2) },
        { x: (w - pw) / 2, y: half + LBL + Math.max(0, (half - LBL - PH * s) / 2) },
      ];
    }
    const at = (bi, id) => ({ x: boxes[bi].x + POS[id][0] * s, y: boxes[bi].y + POS[id][1] * s });
    const f = (v) => v.toFixed(1);
    const { missingG, clique } = state();
    let svg = "";
    const seg = (p, q) => {
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const L = Math.hypot(dx, dy) || 1;
      return `M${f(p.x + (dx / L) * R)} ${f(p.y + (dy / L) * R)} L${f(q.x - (dx / L) * R)} ${f(q.y - (dy / L) * R)}`;
    };

    // ── G ──
    for (const [a, b] of G) {
      const d = seg(at(0, a), at(0, b));
      const both = S.has(a) && S.has(b);
      if (both && clique) svg += `<path d="${d}" style="stroke:color-mix(in srgb, var(--green) 30%, transparent)" stroke-width="9" stroke-linecap="round"/><path d="${d}" style="stroke:var(--green)" stroke-width="2.6"/>`;
      else if (both) svg += `<path d="${d}" style="stroke:var(--accent)" stroke-width="3" stroke-linecap="round"/>`;
      else svg += `<path d="${d}" style="stroke:var(--muted)" stroke-width="1.4"/>`;
    }
    const badges = [];
    const mid = (p, q) => crossBadge((p.x + q.x) / 2, (p.y + q.y) / 2);
    for (const [a, b] of missingG) {
      svg += `<path d="${seg(at(0, a), at(0, b))}" style="stroke:var(--fg)" stroke-width="2" stroke-dasharray="5 4"/>`;
      badges.push(mid(at(0, a), at(0, b)));
    }
    // ── Ḡ ──
    for (const [a, b] of GBAR) {
      const d = seg(at(1, a), at(1, b));
      const uncovered = S.has(a) && S.has(b);
      if (uncovered) {
        svg += `<path d="${d}" style="stroke:var(--fg)" stroke-width="3" stroke-linecap="round"/>`;
        badges.push(mid(at(1, a), at(1, b)));
      }
      else svg += `<path d="${d}" style="stroke:var(--muted)" stroke-width="1.6"/>`;
    }
    // Nodes in both graphs.
    for (const bi of [0, 1]) {
      for (const id of IDS) {
        const p = at(bi, id);
        const inS = S.has(id);
        let fill = "var(--bg)";
        let stroke = "var(--muted)";
        let sw = 1.4;
        if (inS) {
          fill = clique ? "color-mix(in srgb, var(--green) 22%, var(--bg))" : "color-mix(in srgb, var(--accent) 16%, var(--bg))";
          stroke = clique ? "var(--green)" : "var(--accent)";
          sw = 2.6;
        }
        if (bi === 1 && !inS && S.size) {
          // The cover: the nodes outside S, with a thick ring.
          const ring = clique ? "var(--green)" : "var(--fg)";
          svg += `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${R + 4}" style="fill:none;stroke:${ring}" stroke-width="3"/>`;
        }
        svg +=
          `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="${R}" style="fill:${fill};stroke:${stroke}" stroke-width="${sw}"/>` +
          `<text x="${f(p.x)}" y="${f(p.y + 4)}" text-anchor="middle" style="fill:var(--fg);${FONT};font-weight:600">${id}</text>`;
      }
      // The panel's name, with a bar over the G of Ḡ.
      const nx = boxes[bi].x - 4;
      const ny = boxes[bi].y - 6;
      svg += `<text x="${f(nx)}" y="${f(ny)}" style="fill:var(--fg);font-size:var(--text-base);font-style:italic">G</text>`;
      if (bi === 1) svg += `<path d="M${f(nx)} ${f(ny - 15)} h11" style="stroke:var(--fg)" stroke-width="1.3"/>`;
    }

    svg += badges.join("");
    let st;
    if (!S.size) st = { text: "Trykk på noder for å velge K.", color: "var(--muted)" };
    else if (clique) st = { text: `Klikk med ${S.size}, dekke med ${6 - S.size}.`, color: "var(--green)", bold: true };
    else st = { text: "Ikke en klikk og ikke et dekke.", color: "var(--red)", bold: true };
    svg +=
      `<text x="${f(Math.max(10, boxes[0].x - 4))}" y="${f(h - STATUS / 2 + fsSm * 0.35)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;

    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;
    for (const { panel, id, b } of btns) {
      const p = at(panel === "G" ? 0 : 1, id);
      b.style.transform = `translate(${f(p.x - HIT / 2)}px, ${f(p.y - HIT / 2)}px)`;
      b.setAttribute("aria-pressed", String(S.has(id)));
      b.setAttribute("aria-label", `Node ${id} i ${panel === "G" ? "G" : "komplementet"}${S.has(id) ? ", i K" : ""}`);
    }
    reset.disabled = !S.size;
    live.textContent = !S.size
      ? st.text
      : clique
        ? `K er en klikk med ${S.size} noder i G, og de ${6 - S.size} andre nodene dekker alle kantene i komplementet.`
        : `K er ikke en klikk, og nodene utenfor K dekker ikke komplementet.`;
  }

  onResize(render);
  render();
}
