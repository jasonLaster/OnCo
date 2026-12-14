import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { arms } from "./bindings";
import {
  anyFirst, cll, fitFirst, fitIntactFirst, olderFirst, olderIntactFirst, olderTp53First, relapsedBtkNaive, relapsedVenetoclaxNaive,
} from "./situations";

const reason = (claim: string, summary: string) => ({ claim: "cll-" + claim, summary });
// A trial match here shows which evidence applies to a person's situation. It does not determine approval or suitability.
export const decisions: DecisionModelInput[] = [{
  id: "cll-treatment-decision",
  title: "Targeted therapy and chemoimmunotherapy in chronic lymphocytic leukaemia",
  situation: cll,
  options: [
    // ---- First line
    {
      id: "cll-venetoclax-obinutuzumab", label: "First-line venetoclax with obinutuzumab, one year of treatment",
      appliesTo: [olderFirst, fitIntactFirst], intervention: arms.cll14.intervention,
      argumentsFor: [
        reason("cll14-pfs", "Longer progression-free survival than chlorambucil with obinutuzumab in older or comorbid patients, still seen at six years."),
        reason("cll13-gv-pfs", "Longer progression-free survival than chemoimmunotherapy in fit patients without a TP53 aberration."),
        reason("cll17-vo", "Non-inferior to continuous ibrutinib for three-year progression-free survival at an interim analysis."),
        reason("us-label-venetoclax-obinutuzumab", "The US label describes venetoclax with obinutuzumab for previously untreated disease."),
        reason("eu-label-venetoclax-first-line", "The EU authorisation covers venetoclax with obinutuzumab for previously untreated disease."),
        reason("nice-ta1119", "NICE recommends it for untreated disease within its marketing authorisation."),
      ],
      argumentsAgainst: [
        reason("cll17-vo-os", "Three-year survival was numerically lower than with continuous ibrutinib, an interim secondary endpoint that was not tested for a difference."),
        reason("cll14-os", "The six-year survival difference did not exclude no difference."),
        reason("cll14-prognosis", "Deletion 17p, unmutated immunoglobulin genes and bulky lymph nodes were linked to shorter progression-free survival within this arm."),
        reason("cll14-safety", "Severe neutropenia affected about half of patients."),
        reason("cll13-gv-os", "Five-year survival did not differ from chemoimmunotherapy in fit patients."),
      ],
      uncertainties: ["cll-no-zanubrutinib-vs-venetoclax-obinutuzumab", "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab"],
      conflictsWith: [
        "cll-ibrutinib-venetoclax", "cll-ibrutinib-venetoclax-mrd-guided", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-acalabrutinib-obinutuzumab",
        "cll-acalabrutinib-alone", "cll-zanubrutinib-first-line", "cll-ibrutinib-continuous", "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "cll-venetoclax-obinutuzumab-ibrutinib", label: "First-line venetoclax with obinutuzumab and ibrutinib in fit patients",
      appliesTo: fitIntactFirst, intervention: arms.giv.intervention,
      argumentsFor: [
        reason("cll13-giv-pfs", "Longer progression-free survival than chemoimmunotherapy in fit patients without a TP53 aberration."),
        reason("cll13-giv-vs-gv", "Longer progression-free survival than venetoclax with obinutuzumab at five years."),
      ],
      argumentsAgainst: [
        reason("cll13-infection", "More grade 3 and 4 infections than venetoclax with obinutuzumab."),
        reason("cll13-giv-vs-gv-os", "Five-year survival did not differ from venetoclax with obinutuzumab."),
      ],
      conflictsWith: [
        "cll-venetoclax-obinutuzumab", "cll-ibrutinib-venetoclax", "cll-ibrutinib-venetoclax-mrd-guided", "cll-acalabrutinib-obinutuzumab",
        "cll-acalabrutinib-alone", "cll-zanubrutinib-first-line", "cll-ibrutinib-continuous", "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "cll-ibrutinib-venetoclax", label: "First-line ibrutinib with venetoclax, fixed duration",
      appliesTo: anyFirst, intervention: arms.glow.intervention,
      argumentsFor: [
        reason("glow-pfs", "Longer progression-free survival than chlorambucil with obinutuzumab in older or comorbid patients without a TP53 aberration."),
        reason("glow-os", "Longer overall survival at 66 months than chlorambucil with obinutuzumab, with no interval printed."),
        reason("cll17-vi", "Non-inferior to continuous ibrutinib for three-year progression-free survival at an interim analysis."),
        reason("cll17-vi-os", "Three-year survival was similar to continuous ibrutinib, an interim secondary endpoint that was not tested for a difference."),
        reason("eu-label-ibrutinib-venetoclax", "The EU authorisation covers ibrutinib with venetoclax for previously untreated disease."),
        reason("nice-ta891", "NICE recommends it for untreated disease within its marketing authorisation."),
      ],
      argumentsAgainst: [
        reason("us-label-ibrutinib", "The US ibrutinib label read here names no combination with venetoclax, so the fixed-duration regimen is not a US labelled use."),
        reason("glow-safety", "A treatment-related death recorded as cardiac failure and sinus node dysfunction, and a review reports cardiac and sudden deaths."),
      ],
      conflictsWith: [
        "cll-venetoclax-obinutuzumab", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-ibrutinib-venetoclax-mrd-guided", "cll-acalabrutinib-obinutuzumab",
        "cll-acalabrutinib-alone", "cll-zanubrutinib-first-line", "cll-ibrutinib-continuous", "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "cll-ibrutinib-venetoclax-mrd-guided", label: "First-line ibrutinib with venetoclax, duration guided by residual disease, in fit patients",
      appliesTo: fitFirst, intervention: arms.flair.intervention,
      argumentsFor: [
        reason("flair-pfs", "Longer progression-free survival than fludarabine, cyclophosphamide and rituximab in fit patients."),
        reason("flair-os", "Fewer deaths than fludarabine, cyclophosphamide and rituximab, as a secondary endpoint."),
      ],
      argumentsAgainst: [reason("flair-cardiac", "Cardiac serious adverse events were far more frequent than with fludarabine, cyclophosphamide and rituximab.")],
      conflictsWith: [
        "cll-venetoclax-obinutuzumab", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-ibrutinib-venetoclax", "cll-acalabrutinib-obinutuzumab",
        "cll-acalabrutinib-alone", "cll-zanubrutinib-first-line", "cll-ibrutinib-continuous", "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "cll-acalabrutinib-obinutuzumab", label: "First-line acalabrutinib with obinutuzumab, continued until progression",
      appliesTo: olderFirst, intervention: arms.etAo.intervention,
      argumentsFor: [
        reason("elevate-tn-ao-pfs", "Longer progression-free survival than obinutuzumab with chlorambucil, still seen at 72 months."),
        reason("elevate-tn-ao-vs-a", "Longer progression-free survival than acalabrutinib alone."),
        reason("elevate-tn-ao-os", "Longer overall survival than obinutuzumab with chlorambucil."),
        reason("us-label-acalabrutinib", "The US label describes acalabrutinib with and without obinutuzumab for previously untreated disease."),
        reason("eu-label-acalabrutinib", "The EU authorisation covers acalabrutinib with obinutuzumab for previously untreated disease."),
      ],
      argumentsAgainst: [
        { claim: "p91-et-os-combo", summary: "It was unclear whether adding obinutuzumab to acalabrutinib helped people live longer." },
        reason("elevate-tn-safety", "Severe neutropenia affected 30% of patients."),
        reason("nice-ta689-obinutuzumab", "NICE made no recommendation on the combination with obinutuzumab, because the company did not submit data for it."),
      ],
      uncertainties: ["cll-no-acalabrutinib-vs-venetoclax-obinutuzumab"],
      conflictsWith: [
        "cll-venetoclax-obinutuzumab", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-ibrutinib-venetoclax", "cll-ibrutinib-venetoclax-mrd-guided",
        "cll-acalabrutinib-alone", "cll-zanubrutinib-first-line", "cll-ibrutinib-continuous", "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "cll-acalabrutinib-alone", label: "First-line acalabrutinib alone, continued until progression",
      appliesTo: olderFirst, intervention: arms.etA.intervention,
      argumentsFor: [
        reason("elevate-tn-a-pfs", "Longer progression-free survival than obinutuzumab with chlorambucil, still seen at 72 months."),
        reason("elevate-tn-uighv", "The benefit was also seen with unmutated immunoglobulin genes."),
        reason("elevate-tn-tp53", "The benefit was also seen with deletion 17p or a mutated TP53."),
        reason("us-label-acalabrutinib", "The US label describes acalabrutinib alone for previously untreated disease."),
        reason("eu-label-acalabrutinib", "The EU authorisation covers acalabrutinib alone for previously untreated disease."),
      ],
      argumentsAgainst: [
        reason("elevate-tn-ao-vs-a", "Progression-free survival was longer when obinutuzumab was added."),
        { claim: "p91-et-os-mono", summary: "Overall survival at six years did not clearly differ from obinutuzumab with chlorambucil." },
        reason("nice-ta689-monotherapy", "NICE recommends it for untreated disease only with a 17p deletion or TP53 mutation, or when chemoimmunotherapy is unsuitable."),
      ],
      uncertainties: ["cll-no-zanubrutinib-vs-acalabrutinib", "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab"],
      conflictsWith: [
        "cll-venetoclax-obinutuzumab", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-ibrutinib-venetoclax", "cll-ibrutinib-venetoclax-mrd-guided",
        "cll-acalabrutinib-obinutuzumab", "cll-zanubrutinib-first-line", "cll-ibrutinib-continuous", "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "cll-zanubrutinib-first-line", label: "First-line zanubrutinib, continued until progression",
      appliesTo: [olderIntactFirst, olderTp53First], intervention: arms.sequoia.intervention,
      argumentsFor: [
        reason("sequoia-pfs", "Longer progression-free survival than bendamustine with rituximab, still seen at five years."),
        reason("sequoia-unmutated", "The benefit was clearest with unmutated immunoglobulin genes."),
        reason("sequoia-tp53", "In a group with deletion 17p or a TP53 mutation, most patients were progression-free at 60 months, with no comparator."),
        reason("us-label-zanubrutinib", "The US label indicates it for chronic lymphocytic leukaemia."),
        reason("eu-label-zanubrutinib", "The EU authorisation covers it alone for chronic lymphocytic leukaemia."),
      ],
      argumentsAgainst: [
        reason("sequoia-os", "Five-year survival did not differ from bendamustine with rituximab."),
        reason("sequoia-af", "Atrial fibrillation occurred in zanubrutinib-treated patients."),
        reason("nice-ta931", "NICE recommends it for untreated disease only with a 17p deletion or TP53 mutation, or when chemoimmunotherapy is unsuitable."),
      ],
      uncertainties: ["cll-no-zanubrutinib-vs-acalabrutinib", "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab"],
      conflictsWith: [
        "cll-venetoclax-obinutuzumab", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-ibrutinib-venetoclax", "cll-ibrutinib-venetoclax-mrd-guided",
        "cll-acalabrutinib-obinutuzumab", "cll-acalabrutinib-alone", "cll-ibrutinib-continuous", "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "cll-ibrutinib-continuous", label: "First-line ibrutinib, continued until progression",
      appliesTo: anyFirst, intervention: ["ibrutinib"],
      argumentsFor: [
        reason("cll17-vo", "In the only randomised comparison of continuous with fixed-duration treatment, three-year progression-free survival was similar."),
        reason("cll17-vo-os", "Three-year survival was high, at an interim analysis."),
        reason("us-label-ibrutinib", "The US label states its indication for chronic lymphocytic leukaemia."),
      ],
      argumentsAgainst: [
        reason("alpine-cardiac", "In relapsed disease, more cardiac events and atrial fibrillation than zanubrutinib; this was not measured in first-line treatment."),
        reason("elevate-rr-af", "In relapsed disease, more atrial fibrillation or flutter than acalabrutinib; this was not measured in first-line treatment."),
      ],
      uncertainties: ["cll-no-zanubrutinib-vs-acalabrutinib"],
      conflictsWith: [
        "cll-venetoclax-obinutuzumab", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-ibrutinib-venetoclax", "cll-ibrutinib-venetoclax-mrd-guided",
        "cll-acalabrutinib-obinutuzumab", "cll-acalabrutinib-alone", "cll-zanubrutinib-first-line", "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "cll-chemoimmunotherapy", label: "First-line fludarabine, cyclophosphamide and rituximab in fit patients",
      appliesTo: fitIntactFirst, intervention: ["fludarabine", "cyclophosphamide", "rituximab"],
      argumentsFor: [reason("cll13-gv-os", "Five-year survival did not differ from venetoclax with obinutuzumab.")],
      argumentsAgainst: [
        reason("cll13-gv-pfs", "Shorter progression-free survival than venetoclax with obinutuzumab."),
        reason("cll13-giv-pfs", "Shorter progression-free survival than venetoclax with obinutuzumab and ibrutinib."),
        reason("flair-pfs", "Shorter progression-free survival than ibrutinib with venetoclax in fit patients."),
      ],
      conflictsWith: [
        "cll-venetoclax-obinutuzumab", "cll-venetoclax-obinutuzumab-ibrutinib", "cll-ibrutinib-venetoclax", "cll-ibrutinib-venetoclax-mrd-guided",
        "cll-acalabrutinib-obinutuzumab", "cll-acalabrutinib-alone", "cll-zanubrutinib-first-line", "cll-ibrutinib-continuous",
      ],
    },

    // ---- Relapsed or refractory
    {
      id: "cll-zanubrutinib-relapsed", label: "Zanubrutinib for relapsed or refractory disease with no prior BTK inhibitor",
      appliesTo: relapsedBtkNaive, intervention: arms.alpine.intervention,
      argumentsFor: [
        reason("alpine-pfs", "Longer progression-free survival than ibrutinib."),
        reason("alpine-tp53", "The benefit was also seen with 17p deletion or a TP53 mutation."),
        reason("alpine-orr", "A higher overall response rate than ibrutinib."),
        reason("alpine-cardiac", "Fewer cardiac events and less atrial fibrillation than ibrutinib."),
        reason("us-label-zanubrutinib", "The US label indicates it for chronic lymphocytic leukaemia."),
        reason("eu-label-zanubrutinib", "The EU authorisation covers it alone for chronic lymphocytic leukaemia."),
        reason("nice-ta931", "NICE recommends it for relapsed or refractory disease within its marketing authorisation."),
      ],
      argumentsAgainst: [reason("alpine-os", "Overall survival did not clearly differ from ibrutinib.")],
      uncertainties: ["cll-no-zanubrutinib-vs-acalabrutinib", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
      conflictsWith: ["cll-acalabrutinib-relapsed", "cll-ibrutinib-relapsed", "cll-venetoclax-rituximab", "cll-pirtobrutinib-venetoclax-rituximab"],
    },
    {
      id: "cll-acalabrutinib-relapsed", label: "Acalabrutinib for relapsed or refractory disease with no prior BTK inhibitor",
      appliesTo: relapsedBtkNaive, intervention: arms.rr.intervention,
      argumentsFor: [
        reason("elevate-rr-pfs", "Non-inferior progression-free survival to ibrutinib in disease with del(17p) or del(11q)."),
        reason("elevate-rr-af", "Less atrial fibrillation or flutter than ibrutinib."),
        reason("elevate-rr-discontinuation", "Fewer stopped treatment because of adverse events than with ibrutinib."),
      ],
      argumentsAgainst: [reason("elevate-rr-os", "Overall survival did not clearly differ from ibrutinib.")],
      uncertainties: ["cll-no-zanubrutinib-vs-acalabrutinib", "cll-no-venetoclax-rituximab-vs-btk-inhibitor"],
      conflictsWith: ["cll-zanubrutinib-relapsed", "cll-ibrutinib-relapsed", "cll-venetoclax-rituximab", "cll-pirtobrutinib-venetoclax-rituximab"],
    },
    {
      id: "cll-ibrutinib-relapsed", label: "Ibrutinib for relapsed or refractory disease with no prior BTK inhibitor",
      appliesTo: relapsedBtkNaive, intervention: ["ibrutinib"],
      argumentsFor: [
        reason("elevate-rr-pfs", "Progression-free survival was no worse than with acalabrutinib in disease with del(17p) or del(11q)."),
        reason("elevate-rr-os", "Overall survival did not clearly differ from acalabrutinib."),
      ],
      argumentsAgainst: [
        reason("alpine-pfs", "Shorter progression-free survival than zanubrutinib."),
        reason("alpine-cardiac", "More cardiac events and atrial fibrillation than zanubrutinib."),
        reason("elevate-rr-af", "More atrial fibrillation or flutter than acalabrutinib."),
      ],
      conflictsWith: ["cll-zanubrutinib-relapsed", "cll-acalabrutinib-relapsed", "cll-venetoclax-rituximab", "cll-pirtobrutinib-venetoclax-rituximab"],
    },
    {
      id: "cll-venetoclax-rituximab", label: "Venetoclax with rituximab for relapsed or refractory disease, two years of treatment",
      appliesTo: relapsedVenetoclaxNaive, intervention: arms.murano.intervention,
      argumentsFor: [
        reason("murano-pfs", "Longer progression-free survival than bendamustine with rituximab, still seen at the final analysis."),
        reason("murano-os", "Longer overall survival than bendamustine with rituximab at seven years."),
        reason("murano-17p", "The benefit was also seen with a 17p deletion."),
      ],
      argumentsAgainst: [reason("murano-tls", "Tumour lysis syndrome of grade 3 or 4 occurred in some patients.")],
      uncertainties: ["cll-no-venetoclax-rituximab-vs-btk-inhibitor", "cll-no-randomised-double-exposed"],
      conflictsWith: ["cll-zanubrutinib-relapsed", "cll-acalabrutinib-relapsed", "cll-ibrutinib-relapsed", "cll-pirtobrutinib-venetoclax-rituximab"],
    },
    {
      id: "cll-pirtobrutinib-venetoclax-rituximab", label: "Pirtobrutinib added to venetoclax with rituximab for relapsed or refractory disease",
      appliesTo: relapsedVenetoclaxNaive, intervention: arms.bruin.intervention,
      argumentsFor: [
        reason("bruin-322-pfs", "Longer progression-free survival than venetoclax with rituximab alone."),
        reason("bruin-322-prior-btk", "The benefit was consistent in patients previously treated with a covalent BTK inhibitor."),
      ],
      argumentsAgainst: [
        { claim: "p196-bruin-os-claim", summary: "It was too early to tell whether adding pirtobrutinib helped people live longer." },
        reason("bruin-322-safety", "Adverse events of grade 3 or higher were somewhat more frequent than with venetoclax and rituximab."),
      ],
      uncertainties: ["cll-no-venetoclax-rituximab-vs-btk-inhibitor", "cll-no-randomised-double-exposed"],
      conflictsWith: ["cll-zanubrutinib-relapsed", "cll-acalabrutinib-relapsed", "cll-ibrutinib-relapsed", "cll-venetoclax-rituximab"],
    },
  ],
}];
