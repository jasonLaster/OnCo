/** Older pools group multiple estimates under one reading. Prespecification belongs to the individual result. */
export function prespecifiedResults(batch: Record<string, readonly {
  id?: string;
  subgroup?: { definition?: string; prespecified?: boolean };
}[]>): Set<string> {
  return new Set(Object.values(batch).flatMap(rows =>
    rows.flatMap(row => row.id && row.subgroup?.prespecified ? [row.id] : []),
  ));
}
