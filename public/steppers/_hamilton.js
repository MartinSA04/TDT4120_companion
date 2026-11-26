/**
 * Shared graphs for modul 14 «NP-kompletthet»: the sim hamilton.js, the
 * stepper finn-hamilton-sykel.js and the figure generator all draw the same
 * graph in the same place.
 *
 * GRAF1 is the lecture's graph (forelesning 13, slides 61–69), on the
 * slide's proportions: 1 on top, 2 and 3 below it, 4 in the middle, 5 and 6
 * below, 7 at the bottom. It has exactly two Hamilton cycles,
 * 1, 2, 4, 5, 7, 6, 3 (the lecture's) and 1, 2, 5, 7, 6, 4, 3.
 *
 * GRAF2 is the Petersen graph: an outer five-cycle 1–5, an inner pentagram
 * 6–10 and a spoke from i to i + 5. It has no Hamilton cycle, but it has
 * Hamilton paths.
 *
 * Edges are pairs [a, b] with a < b where the lecture lists them so.
 */

export const GRAF1 = {
  nodes: [
    { id: 1, gx: 1, gy: 0 },
    { id: 2, gx: 0, gy: 1 },
    { id: 3, gx: 2, gy: 1 },
    { id: 4, gx: 1, gy: 2 },
    { id: 5, gx: 0, gy: 3 },
    { id: 6, gx: 2, gy: 3 },
    { id: 7, gx: 1, gy: 4 },
  ],
  edges: [
    [1, 2], [1, 3], [2, 3], [2, 4], [2, 5], [3, 4], [3, 6], [4, 5], [4, 6], [5, 6], [5, 7], [6, 7],
  ],
};

export const GRAF2 = (() => {
  const nodes = [];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / 5;
    nodes.push({ id: i + 1, gx: Math.cos(a), gy: Math.sin(a) });
  }
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / 5;
    nodes.push({ id: i + 6, gx: 0.48 * Math.cos(a), gy: 0.48 * Math.sin(a) });
  }
  const edges = [
    [1, 2], [2, 3], [3, 4], [4, 5], [1, 5],
    [1, 6], [2, 7], [3, 8], [4, 9], [5, 10],
    [6, 8], [8, 10], [7, 10], [7, 9], [6, 9],
  ];
  return { nodes, edges };
})();

/** Neighbour sets for `ids` and `edges`: id → Set of ids. */
export function neighbours(ids, edges) {
  const nb = new Map(ids.map((id) => [id, new Set()]));
  for (const [a, b] of edges) {
    nb.get(a).add(b);
    nb.get(b).add(a);
  }
  return nb;
}

/**
 * The first Hamilton cycle found by trying every order from the smallest
 * node, as a list of nodes (the start is not repeated), or null.
 */
export function hamCycle(ids, edges) {
  const nb = neighbours(ids, edges);
  const n = ids.length;
  const s = Math.min(...ids);
  const path = [s];
  const seen = new Set([s]);
  const rec = () => {
    const u = path[path.length - 1];
    if (path.length === n) return nb.get(u).has(s);
    for (const v of [...nb.get(u)].sort((a, b) => a - b)) {
      if (seen.has(v)) continue;
      seen.add(v);
      path.push(v);
      if (rec()) return true;
      path.pop();
      seen.delete(v);
    }
    return false;
  };
  return n > 2 && rec() ? [...path] : null;
}
