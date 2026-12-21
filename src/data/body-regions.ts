import _raw from "../../.convex-edition/client/content/body-regions.json";

/**
 * Anatomical regions for the body map: which cancers arise there and which
 * local technologies (imaging, ablation, radiation, surgery) apply there.
 * Ids reference existing cancer and technology entities; validated at build by the body page.
 *
 * Geometry is in the BodyMap SVG's 0-400 × 0-980 space: a front-view figure drawn to the
 * eight-head canon (head 118 px; chin 140, nipple line 258, navel 376, pubis 494, knees 730, feet 966).
 * Viewer's left is the patient's right, so the liver sits on the left of the drawing.
 * `paths` are the organ silhouettes; `hit` says whether the clickable area is the fill or a wide stroke.
 */
export type BodyRegion = {
  id: string;
  label: string;
  /** Organ silhouette path(s) drawn in the 400×980 viewBox. */
  paths: string[];
  /** "fill" for closed organ shapes, "stroke" for tubes/bones/outline drawn as lines. */
  hit: "fill" | "stroke";
  /** Anchor the leader line starts from, and which margin the label sits in. */
  anchor: [number, number];
  side: "L" | "R";
  /** Label y in the margin (keeps labels from colliding). */
  labelY: number;
  /** Only shown for one body configuration. */
  sex?: "female" | "male";
  /** Not a single organ: shown as scattered marks and listed under "system-wide". */
  systemWide?: boolean;
  cancers: string[];
  technologies: string[];
};

const _data = _raw as unknown as {
  BODY_REGIONS: BodyRegion[];
  FIGURE: { outlineLeft: string; head: string; ears: string[]; hairline: string; collarbones: string[]; ribs: string[]; heart: string; hips: string[]; knees: string[]; hands: string[]; mirror: (d: string) => string; };
};

const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${(400 - parseFloat(x)).toFixed(1).replace(/\.0$/, "")} ${y}`);

export const BODY_REGIONS: BodyRegion[] = _data.BODY_REGIONS;
/** Figure line art (not clickable): the outline, face hints, ribs, heart, hips, and hands. */
export const FIGURE: { outlineLeft: string; head: string; ears: string[]; hairline: string; collarbones: string[]; ribs: string[]; heart: string; hips: string[]; knees: string[]; hands: string[]; mirror: (d: string) => string; } = {
  ..._data.FIGURE,
  mirror,
};
