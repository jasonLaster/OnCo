/** Shared ClinicalTrials.gov v2 outcome tables (wave 7 and the all-phase registry). */
export type Measurement = { groupId: string; value?: string; lowerLimit?: string; upperLimit?: string; spread?: string; comment?: string };
export type Category = { title?: string; measurements?: Measurement[] };
export type Denom = { units?: string; counts?: Array<{ groupId: string; value?: string }> };
export type MeasureClass = { title?: string; denoms?: Denom[]; categories?: Category[] };
export type Analysis = { groupIds?: string[]; pValue?: string; paramType?: string; paramValue?: string; ciPctValue?: string; ciLowerLimit?: string; ciUpperLimit?: string; nonInferiorityType?: string };
export type Measure = {
  type?: string; title?: string; timeFrame?: string; populationDescription?: string; reportingStatus?: string; paramType?: string; dispersionType?: string; unitOfMeasure?: string;
  groups?: Array<{ id: string; title?: string }>; denoms?: Denom[]; classes?: MeasureClass[]; analyses?: Analysis[];
};

export function exactGroups(arms: string[], analysis?: string[]) {
  return arms.length > 0 && arms.length === analysis?.length && new Set(arms).size === arms.length
    && new Set(analysis).size === analysis.length && arms.every(id => !!id && analysis.includes(id));
}

/** Preserve categories, units, denominators and non-numeric tokens verbatim. No roll-up
 * across rows. An HR belongs to the whole table only for one unambiguous complete row. */
export function registryTable(m: Measure) {
  if (m.reportingStatus && m.reportingStatus !== "POSTED") return;
  const ids = m.groups?.map(g => g.id) ?? [];
  const rows = (m.classes ?? []).flatMap(c => c.categories ?? []).map(c => c.measurements ?? []).filter(r => r.length);
  if (!m.title || !ids.length || !rows.length || !rows.some(row => row.some(x => x.value?.trim()))) return;
  if (new Set(ids).size !== ids.length || rows.some(row => row.some(x => !ids.includes(x.groupId)))) return;
  const complete = ids.length >= 2 && rows.length === 1 && exactGroups(ids, rows[0].map(x => x.groupId));
  const hazardRatios = complete ? m.analyses?.filter(a =>
    exactGroups(ids, a.groupIds) && /^hazard ratio( \(hr\))?$/i.test(a.paramType?.trim() ?? "")
    && /^\d*\.?\d+$/.test(a.paramValue?.trim() ?? "")) : undefined;
  return {
    type: m.type, title: m.title, timeFrame: m.timeFrame, populationDescription: m.populationDescription,
    paramType: m.paramType, dispersionType: m.dispersionType, unitOfMeasure: m.unitOfMeasure,
    groups: m.groups?.map(({ id, title }) => ({ id, title })), denoms: m.denoms, classes: m.classes,
    hazardRatios: hazardRatios?.length ? hazardRatios : undefined,
  };
}
