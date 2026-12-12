import type { Mesh, Vec3 } from "@/lib/wireframe";

/**
 * A mesh as a server component should hand it to <Wireframe3D>: coordinates to three decimals. The geometry is
 * written into the page's hydration payload, where seventeen digits of floating-point noise per vertex weighed more
 * than the shape itself; scenes are a few units across, so a thousandth of a unit is a fraction of a pixel.
 */
export function roundMesh(mesh: Mesh): Mesh {
  const round = (v: Vec3) => v.map((x) => Math.round(x * 1000) / 1000) as Vec3;
  return { ...mesh, points: mesh.points.map(round), ...(mesh.labels && { labels: mesh.labels.map((l) => ({ ...l, at: round(l.at) })) }) };
}
