// What a paper result is about: the identity fields and the place in the paper it is printed. Pure, no imports, so the
// deployment and the client (src/result-key.ts) project a row the same way. Never a figure, never an annotation.

export const CONTENT_MARK = "~";

/** Fields that say which result a row is. Anything not listed is a measurement or a reviewer's annotation. */
export const IDENTITY_FIELDS = [
  "kind",
  "endpoint",
  "population",
  "cohort",
  "subgroup",
  "strata",
  "group",
  "groups",
  "referenceGroup",
  "comparison",
  "contrast",
  "modifier",
  "variables",
  "measure",
  "parameter",
  "timepoint",
  "landmark",
  "test",
  "agent",
  "dose",
  "biomarker",
  "marker",
  "assay",
  "instrument",
];

const isText = value => typeof value === "string" && value !== "";
const isRecord = value =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

/**
 * One identity field, projected onto the part that says which result this is. Object-valued fields carry measurements
 * next to their label (a `groups` entry holds `numerator`, `percent`, `confidenceInterval`, ...) and those must not
 * enter the hash, or correcting a figure would re-key the row. Anything this does not recognise is left out rather
 * than hashed whole, so a new measurement field can never leak into an identity. Never returns `undefined`: callers
 * skip a field that has nothing to say (`canonical` refuses `undefined`).
 */
function identityValue(field, value) {
  switch (field) {
    case "subgroup":
      // A subgroup is identified by its definition. Whether it was prespecified is an annotation.
      if (isRecord(value)) return isText(value.definition) ? value.definition : undefined;
      return isText(value) ? value : undefined;
    case "groups": {
      // Arms are identified by label. Their counts, rates and intervals are measurements.
      if (!Array.isArray(value)) return undefined;
      const labels = value.map(g => (isText(g) ? g : isRecord(g) && isText(g.group) ? g.group : undefined));
      return labels.every(label => label !== undefined) ? labels : labels.filter(label => label !== undefined);
    }
    case "landmark": {
      if (isText(value)) return value;
      if (!isRecord(value)) return undefined;
      const part = {};
      for (const key of ["value", "unit"]) {
        const v = value[key];
        if (typeof v === "string" ? v !== "" : typeof v === "number" && Number.isFinite(v)) part[key] = v;
      }
      return Object.keys(part).length ? part : undefined;
    }
    case "strata":
    case "variables": {
      if (!Array.isArray(value)) return isText(value) ? value : undefined;
      const items = value.filter(isText);
      return items.length ? items : undefined;
    }
    default:
      // Every other identity field is a label. A number or an object here is a measurement, not a name.
      return isText(value) ? value : undefined;
  }
}

/** What the row is about: its identity fields and the place in the paper it is printed. */
export function resultIdentity(row) {
  const identity = {};
  for (const field of IDENTITY_FIELDS) {
    const value = identityValue(field, row[field]);
    if (value !== undefined) identity[field] = value;
  }
  const source = row.source;
  if (isRecord(source) && isText(source.location)) identity.location = source.location;
  return identity;
}
