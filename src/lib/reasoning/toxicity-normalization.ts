/** Exact terms only. A negated finding, an infection or a different neuropathy must not match by substring. */
const aliases = new Map<string, string>([
  ["pneumonitis", "ild"],
  ["drug-induced-pneumonitis", "ild"],
  ["interstitial-pneumonitis", "ild"],
  ["interstitial-lung-disease", "ild"],
  ["drug-induced-interstitial-lung-disease", "ild"],
  ["drug-induced-ild", "ild"],
  ["anaphylactic-reaction", "anaphylaxis"],
  ["anaphylactic-shock", "anaphylaxis"],
  ["severe-hypersensitivity-reaction", "severe-hypersensitivity"],
  ["hypersensitivity-reaction", "hypersensitivity"],
  ["gi-perforation", "gastrointestinal-perforation"],
  ["stevens-johnson-syndrome", "sjs"],
  ["stevens–johnson-syndrome", "sjs"],
  ["stevens-johnson-syndrome-(sjs)", "sjs"],
  ["toxic-epidermal-necrolysis", "ten"],
  ["toxic-epidermal-necrolysis-(ten)", "ten"],
  ["sjs/ten", "sjs-ten"],
  ["sjs/ten-overlap", "sjs-ten"],
  ["progressive-multifocal-leukoencephalopathy", "pml"],
  ["progressive-multifocal-leukoencephalopathy-(pml)", "pml"],
  ["symptomatic-congestive-heart-failure", "symptomatic-chf"],
  ["symptomatic-congestive-heart-failure-(chf)", "symptomatic-chf"],
  // A coded PAH diagnosis can be recorded with or without "confirmed". Keep uncertainty qualifiers intact.
  ["pulmonary-arterial-hypertension", "pah"],
  ["pulmonary-arterial-hypertension-(pah)", "pah"],
  ["confirmed-pulmonary-arterial-hypertension", "pah"],
  ["confirmed-pulmonary-arterial-hypertension-(pah)", "pah"],
  ["confirmed-pah", "pah"],
  ["retinal-vein-occlusion", "rvo"],
  ["retinal-vein-occlusion-(rvo)", "rvo"],
  ["documented-retinal-vein-occlusion", "rvo"],
  ["documented-retinal-vein-occlusion-(rvo)", "rvo"],
  ["documented-rvo", "rvo"],
  ["thrombotic-microangiopathy", "tma"],
  ["thrombotic-microangiopathy-(tma)", "tma"],
  ["intracranial-haemorrhage", "intracranial-hemorrhage"],
  ["reversible-posterior-leukoencephalopathy-syndrome", "rpls"],
  ["reversible-posterior-leukoencephalopathy-syndrome-(rpls)", "rpls"],
  ["skin-rash", "rash"],
  ["severe-rash", "rash"],
  ["severe-cutaneous-reaction", "cutaneous-reaction"],
  ["severe-cutaneous-adverse-reaction", "cutaneous-reaction"],
  ["peripheral-neuropathy", "neuropathy"],
  ["sensory-neuropathy", "neuropathy"],
  ["motor-neuropathy", "neuropathy"],
  ["chemotherapy-induced-peripheral-neuropathy", "neuropathy"],
]);

const drugAliases = new Map([
  ["t-dxd", "trastuzumab-deruxtecan"],
  ["dato-dxd", "datopotamab-deruxtecan"],
]);

type Toxicity = {
  toxicity: string; grade: number; resolved?: boolean; drugId?: string; causality?: string; immuneRelated?: boolean;
};

/** Keep the source fields intact. Only a named agent in the controlled list can turn free-text causality into a drug. */
export function normalizeToxicity<T extends Toxicity>(event: T, knownDrugs: readonly string[] = []) {
  const term = event.toxicity.trim().toLowerCase().replace(/[\s_]+/g, "-");
  const prefix = /^(checkpoint|immune-mediated|immune-related)-/.exec(term);
  const bare = prefix ? term.slice(prefix[0].length) : term;
  const canonicalTerm = aliases.get(bare) ?? bare;
  const cause = event.causality?.trim().toLowerCase();
  const attributedDrug = event.drugId ?? (cause && (knownDrugs.includes(cause) || drugAliases.has(cause)) ? cause : undefined);
  const canonicalDrug = attributedDrug && (drugAliases.get(attributedDrug) ?? attributedDrug);
  return { ...event, rawTerm: event.toxicity, canonicalTerm, attributedDrug, canonicalDrug, immunePrefix: prefix?.[1] };
}
