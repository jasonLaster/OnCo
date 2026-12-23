export type Point = { x: number; y: number };
/** The submenu edge facing the parent list. */
export type NearEdge = { x: number; top: number; bottom: number };

const side = (p: Point, a: Point, b: Point) => (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);

/**
 * The "safe triangle": is the pointer, last seen at `from` and now at `to`, heading into the open submenu? It is while
 * `to` lies between `from` and the two near corners of the submenu, so crossing sibling rows on a diagonal keeps it open.
 */
export function aimingAt(from: Point, to: Point, edge: NearEdge, slack = 6): boolean {
  // Standing still or backing away is not aiming.
  if (Math.abs(edge.x - to.x) >= Math.abs(edge.x - from.x)) return false;
  const a = from;
  const b = { x: edge.x, y: edge.top - slack };
  const c = { x: edge.x, y: edge.bottom + slack };
  const d = [side(to, a, b), side(to, b, c), side(to, c, a)];
  return !(d.some(v => v < 0) && d.some(v => v > 0));
}
