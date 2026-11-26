/**
 * «Hvis ett problem blir lett» for TDT4120 modul 14 «NP-kompletthet».
 *
 * The one idea: if one NP-complete problem can be solved in polynomial time,
 * every problem in NP can, because every problem in NP reduces to it, and
 * then P = NP. A problem that is already in P, or one in NP that is not known
 * to be NP-complete, takes nothing with it.
 *
 * System: the classes as most believe they relate (P ≠ NP). NP-hardt on top,
 * reaching down into NP; their overlap is NPC; P inside NP, at the bottom.
 * Seven problems as chips: in P «korteste vei» and «maks flyt»; in NP but in
 * neither P nor NPC as far as anyone knows, «grafisomorfi»; in NPC
 * «CIRCUIT-SAT», «HAM-CYCLE», «CLIQUE» and «LONG-PATH».
 *
 * Controls: tap a chip to assume that its problem can be solved in polynomial
 * time (a transparent <button> over each chip).
 *  - An NPC chip: an arrow from every other chip to it fades in (each problem
 *    in NP reduces to it), then P grows until it fills NP, and the NP label
 *    reads «P = NP». The chips do not move: everything that was in NP is now
 *    in P.
 *  - «grafisomorfi»: the chip alone slides down into P.
 *  - A chip in P: the chip is ringed and nothing moves.
 * Tapping another chip starts again from the first picture. «Tilbake»
 * restores it. One status line under the drawing.
 *
 * Drawing: a 340 × 300 design space scaled to the stage; text keeps its own
 * pixel size. Regions are tinted rectangles in framework tokens: NP-hardt
 * --red, NP --cyan, P --muted. Animations run 0.6 s for the arrows and 0.9 s
 * for P to grow, and are instant with reduced motion.
 *
 * Contract: default-export init(api); host="dom", so api = { stage, controls,
 * getSize, onResize, signal }.
 */
import { FONT, esc } from "../steppers/_graf.js";

const MOTION = !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const W0 = 340;
const H0 = 312;
const HARD = { x: 40, y: 4, w: 260, h: 198 };
const NP = { x: 8, y: 106, w: 324, h: 202 };
const P0 = { x: 40, y: 236, w: 260, h: 66 };
/** Chips by row: the row's height in the design space, and its chips left to right. */
const ROWS = [
  { y: 146, ids: ["csat", "ham"] },
  { y: 178, ids: ["clique", "long"] },
  { y: 219, ids: ["iso"] },
  { y: 256, ids: ["sp", "flow"] },
];
const ISO_IN_P = 284; // the row grafisomorfi slides to, inside P
const CHIPS = [
  { id: "csat", label: "CIRCUIT-SAT", cls: "npc" },
  { id: "ham", label: "HAM-CYCLE", cls: "npc" },
  { id: "clique", label: "CLIQUE", cls: "npc" },
  { id: "long", label: "LONG-PATH", cls: "npc" },
  { id: "iso", label: "grafisomorfi", cls: "mid" },
  { id: "sp", label: "korteste vei", cls: "p" },
  { id: "flow", label: "maks flyt", cls: "p" },
];
const GAP = 12; // px between chips in a row
let measure = null;
/** Width of a chip's label in px, in the font the chips use. */
function textWidth(text, px) {
  measure ??= document.createElement("canvas").getContext("2d");
  const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-mono") || "monospace";
  measure.font = `${px}px ${fam}`;
  return measure.measureText(text).width;
}
const ease = (x) => x * x * (3 - 2 * x);
const STEP = 0.3; // s between one arrow and the next
const FOCUS = 0.45; // s an arrow is drawn on top of the chips
const GROW0 = 6 * STEP + 0.25; // P starts to grow when every arrow has been shown
const GROW = 0.9;
const lerp = (a, b, t) => a + (b - a) * t;

export default function init({ stage, controls, getSize, onResize, signal }) {
  let target = null; // the chip assumed to be easy
  let t = 1; // animation clock in seconds since the tap; large when settled
  let raf = null;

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
    CHIPS.map((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.style.cssText =
        "position:absolute;left:0;top:0;margin:0;padding:0;border:0;border-radius:8px;background:transparent;" +
        "pointer-events:auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent";
      b.setAttribute("aria-label", `Anta at ${c.label} kan løses i polynomisk tid`);
      b.addEventListener("click", () => assume(c), { signal });
      hits.append(b);
      return [c.id, b];
    }),
  );

  const back = document.createElement("button");
  back.type = "button";
  back.className = "sim-btn";
  back.textContent = "Tilbake";
  back.setAttribute("aria-label", "Tilbake til bildet der P og NP er forskjellige");
  back.addEventListener("click", () => assume(null), { signal });
  controls.append(back);

  function assume(c) {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    target = c;
    if (!c || !MOTION) {
      t = 99;
      render();
      return;
    }
    const t0 = performance.now();
    const tick = (now) => {
      if (signal.aborted) return;
      t = (now - t0) / 1000;
      raf = t < GROW0 + GROW + 0.1 ? requestAnimationFrame(tick) : null;
      render();
    };
    t = 0;
    raf = requestAnimationFrame(tick);
  }
  signal.addEventListener("abort", () => raf && cancelAnimationFrame(raf));

  function status() {
    if (!target) return { text: "Velg et problem som blir lett.", color: "var(--muted)" };
    if (target.cls === "p") return { text: "Problemet er allerede i P.", color: "var(--fg)" };
    if (target.cls === "mid") return { text: "Bare grafisomorfi flytter seg.", color: "var(--fg)", bold: true };
    if (t < GROW0 + GROW) return { text: "Reduksjoner fra alt i NP …", color: "var(--muted)" };
    return { text: "Alt i NP er lett, så P = NP.", color: "var(--accent)", bold: true };
  }

  function render() {
    const { w, h } = getSize();
    if (w <= 0 || h <= 0) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const fsSm = 0.84 * rem;
    const LINE = Math.round(fsSm * 2.2);
    const areaH = h - LINE;
    const s = Math.min((w - 8) / W0, (areaH - 4) / H0, 1.4);
    const ox = (w - W0 * s) / 2;
    const oy = Math.max(2, (areaH - H0 * s) / 2);
    const X = (v) => ox + v * s;
    const Y = (v) => oy + v * s;
    const f = (v) => v.toFixed(1);

    const npc = target && target.cls === "npc";
    const arrows = npc ? 1 : 0;
    const grow = npc ? ease(Math.min(1, Math.max(0, (t - GROW0) / GROW))) : 0;
    const slide = target && target.cls === "mid" ? ease(Math.min(1, t / 0.7)) : 0;

    let svg = "";
    const rect = (r, color, op, rx) =>
      (svg +=
        `<rect x="${f(X(r.x))}" y="${f(Y(r.y))}" width="${f(r.w * s)}" height="${f(r.h * s)}" rx="${f(rx * s)}" ` +
        `style="fill:color-mix(in srgb, ${color} ${op}%, transparent);stroke:${color}" stroke-width="1.6"/>`);
    const Hr = { x: lerp(HARD.x, NP.x, grow), y: HARD.y, w: lerp(HARD.w, NP.w, grow), h: lerp(HARD.h, NP.y + NP.h - HARD.y, grow) };
    rect(Hr, "var(--red)", 9, 24);
    rect(NP, "var(--cyan)", 10, 28);
    const Pr = {
      x: lerp(P0.x, NP.x, grow),
      y: lerp(P0.y, NP.y, grow),
      w: lerp(P0.w, NP.w, grow),
      h: lerp(P0.h, NP.h, grow),
    };
    rect(Pr, "var(--muted)", 18, lerp(30, 28, grow));

    const label = (x, y, text, color, anchor = "start", size = "var(--text-sm)") =>
      (svg += `<text x="${f(X(x))}" y="${f(Y(y))}" text-anchor="${anchor}" style="fill:${color};${FONT};font-size:${size};font-weight:700">${esc(text)}</text>`);
    label(170, 30, "NP-hardt", "var(--red)", "middle");
    label(170, 52, "ikke nødvendigvis i NP", "var(--muted)", "middle", "var(--text-xs)");
    if (grow < 0.5) label(170, 125, "NPC", "var(--red)", "middle");
    label(18, 224, grow > 0.5 ? "" : "NP", "var(--cyan)");
    if (grow > 0.5) label(18, 300, "P = NP", "var(--accent)");
    else label(292, 274, "P", "var(--fg)", "end");

    // Chips: laid out row by row in screen px from their measured widths.
    const chipH = 22;
    const fx = 0.72 * rem;
    const chipW = (c) => Math.max(textWidth(c.label, fx) + 16, 50);
    const home = new Map();
    for (const r of ROWS) {
      const ws = r.ids.map((id) => chipW(CHIPS.find((c) => c.id === id)));
      const total = ws.reduce((a2, b2) => a2 + b2, 0) + GAP * (ws.length - 1);
      let x = X(170) - total / 2;
      r.ids.forEach((id, i) => {
        home.set(id, { x: x + ws[i] / 2, y: Y(r.y) });
        x += ws[i] + GAP;
      });
    }
    const chipPos = (c) => {
      const p = home.get(c.id);
      if (c.cls === "mid" && slide > 0) return { x: p.x, y: lerp(p.y, Y(ISO_IN_P), slide) };
      return p;
    };
    const boxes = new Map(CHIPS.map((c) => {
      const p = chipPos(c);
      const cw = chipW(c);
      return [c.id, { x: p.x - cw / 2, y: p.y - chipH / 2, w: cw, h: chipH, cx: p.x, cy: p.y }];
    }));
    // Arrows from every other chip to the target, on top of the chips, bent around the chips
    // in between so that each arrow can be seen whole.
    const under = [];
    const onTop = [];
    if (npc && arrows > 0) {
      const T = boxes.get(target.id);
      let k = -1;
      const inside = (p, bx, m) => p.x > bx.x - m && p.x < bx.x + bx.w + m && p.y > bx.y - m && p.y < bx.y + bx.h + m;
      const quad = (p0, c0, p1, t2) => ({
        x: (1 - t2) * (1 - t2) * p0.x + 2 * (1 - t2) * t2 * c0.x + t2 * t2 * p1.x,
        y: (1 - t2) * (1 - t2) * p0.y + 2 * (1 - t2) * t2 * c0.y + t2 * t2 * p1.y,
      });
      for (const c of CHIPS) {
        if (c === target) continue;
        k++;
        const since = t - k * STEP; // s since this arrow appeared
        if (since < 0) continue;
        const S = boxes.get(c.id);
        const p0 = { x: S.cx, y: S.cy };
        const p1 = { x: T.cx, y: T.cy };
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const l = Math.hypot(dx, dy) || 1;
        let best = null;
        for (const bend of [0, 26, -26, 42, -42, 60, -60, 80, -80]) {
          const c0 = { x: (p0.x + p1.x) / 2 - (dy / l) * bend, y: (p0.y + p1.y) / 2 + (dx / l) * bend };
          let hit = false;
          for (let i = 1; i < 40 && !hit; i++) {
            const q = quad(p0, c0, p1, i / 40);
            for (const o of CHIPS) {
              if (o === c || o === target) continue;
              if (inside(q, boxes.get(o.id), 3)) hit = true;
            }
          }
          if (!hit) {
            best = c0;
            break;
          }
        }
        best ??= { x: (p0.x + p1.x) / 2 - (dy / l) * 30, y: (p0.y + p1.y) / 2 + (dx / l) * 30 };
        // Start where the curve leaves the source chip and end where it meets the target chip.
        let t0 = 0;
        while (t0 < 0.5 && inside(quad(p0, best, p1, t0), S, 1)) t0 += 0.01;
        let t1 = 1;
        while (t1 > 0.5 && inside(quad(p0, best, p1, t1), T, 2)) t1 -= 0.01;
        const a0 = quad(p0, best, p1, t0);
        const a1 = quad(p0, best, p1, t1);
        // The control point of the trimmed piece: the tangent at t0 and t1 meet there.
        const d0 = { x: 2 * (1 - t0) * (best.x - p0.x) + 2 * t0 * (p1.x - best.x), y: 2 * (1 - t0) * (best.y - p0.y) + 2 * t0 * (p1.y - best.y) };
        const mid = quad(p0, best, p1, (t0 + t1) / 2);
        const cc = { x: 2 * mid.x - (a0.x + a1.x) / 2, y: 2 * mid.y - (a0.y + a1.y) / 2 };
        void d0;
        const ang = Math.atan2(a1.y - cc.y, a1.x - cc.x);
        const hx = (an) => f(a1.x - 9 * Math.cos(ang + an));
        const hy = (an) => f(a1.y - 9 * Math.sin(ang + an));
        const d = `M${f(a0.x)} ${f(a0.y)} Q${f(cc.x)} ${f(cc.y)} ${f(a1.x)} ${f(a1.y)}`;
        const arrow = (op, halo) =>
          `<g opacity="${f(op)}">${halo ? `<path d="${d}" fill="none" style="stroke:var(--bg-elevated)" stroke-width="5"/>` : ""}` +
          `<path d="${d}" fill="none" style="stroke:var(--accent)" stroke-width="${halo ? 2.2 : 1.6}"/>` +
          `<polygon points="${f(a1.x)},${f(a1.y)} ${hx(0.4)},${hy(0.4)} ${hx(-0.4)},${hy(-0.4)}" style="fill:var(--accent)"/></g>`;
        if (since < FOCUS && MOTION) onTop.push(arrow(Math.min(1, since / 0.12), true));
        else under.push(arrow(0.55, false));
      }
    }

    svg += under.join("");
    for (const c of CHIPS) {
      const bx = boxes.get(c.id);
      const isT = target === c;
      svg +=
        `<rect x="${f(bx.x)}" y="${f(bx.y)}" width="${f(bx.w)}" height="${chipH}" rx="6" ` +
        `style="fill:var(--bg-elevated);stroke:var(--accent)" stroke-width="${isT ? 2.8 : 1.3}"/>` +
        `<text x="${f(bx.cx)}" y="${f(bx.cy + 4.5)}" text-anchor="middle" style="fill:var(--fg);${FONT}">${esc(c.label)}</text>`;
    }
    svg += onTop.join("");

    const st = status();
    svg +=
      `<text x="${f(Math.max(8, X(8)))}" y="${f(h - LINE / 2 + fsSm * 0.35)}" style="fill:${st.color};font-family:var(--font-mono);font-size:var(--text-sm)` +
      `${st.bold ? ";font-weight:600" : ""}">${esc(st.text)}</text>`;
    art.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="none" style="display:block">${svg}</svg>`;

    for (const [id, b] of btns) {
      const bx = boxes.get(id);
      b.style.transform = `translate(${f(bx.x - 4)}px, ${f(bx.y - 3)}px)`;
      b.style.width = `${(bx.w + 8).toFixed(0)}px`;
      b.style.height = `${(bx.h + 6).toFixed(0)}px`;
      b.setAttribute("aria-pressed", String(target?.id === id));
    }
    back.disabled = !target;
    if (t >= GROW0 + GROW || !target) live.textContent = st.text;
  }

  onResize(render);
  render();
}
