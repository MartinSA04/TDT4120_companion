/**
 * Shared text helpers for the formula sims in TDT4120 modul 15
 * «NP-komplette problemer»: variables with subscripts and literals in SVG.
 */
import { esc } from "../steppers/_graf.js";

/**
 * SVG tspans for a list of tokens. A string is plain text; [name, index] is
 * an italic variable with a subscript, so ["x", 2] is x₂. A literal is
 * written with ["¬x", 2] (the ¬ upright, the x italic).
 */
export function tokens(tok, drop = 4) {
  let s = "";
  let down = false; // the last tspan was a subscript, so the next one moves back up
  for (const t of tok) {
    const up = down ? ` dy="-${drop}"` : "";
    if (typeof t === "string") {
      s += `<tspan${up}>${esc(t)}</tspan>`;
      down = false;
    } else {
      const neg = t[0].startsWith("¬");
      const name = neg ? t[0].slice(1) : t[0];
      s +=
        (neg ? `<tspan${up}>¬</tspan><tspan style="font-style:italic">${name}</tspan>` : `<tspan${up} style="font-style:italic">${name}</tspan>`) +
        `<tspan dy="${drop}" style="font-size:0.72em">${t[1]}</tspan>`;
      down = true;
    }
  }
  if (down) s += `<tspan dy="-${drop}"> </tspan>`;
  return s;
}

/** A literal as a token: +2 → x₂, −2 → ¬x₂. */
export const lit = (l) => [l < 0 ? "¬x" : "x", Math.abs(l)];

/** Plain-text form of a literal for aria labels: «ikke x2». */
export const litText = (l) => (l < 0 ? `ikke x${-l}` : `x${l}`);

/** A ✗ badge (red disc, light cross) centred on (x, y): marks what breaks a rule. */
export function crossBadge(x, y, r = 7.5) {
  return (
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" style="fill:var(--red)"/>` +
    `<text x="${x.toFixed(1)}" y="${(y + r * 0.48).toFixed(1)}" text-anchor="middle" style="fill:var(--bg);font-size:${(r * 1.35).toFixed(1)}px;font-weight:700">✗</text>`
  );
}
