import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { clinical, exemestane, goserelin, mri, pause, pregnancy, scans, tamoxifen } from "./bindings";
import { carrier, chemotherapy, early, endocrine, poems, positive, receptorBranches, surveillance } from "./situations";

const argument = (id: string, summary: string) => ({ claim: "bsurv-" + id, summary });
export const decisions: DecisionModelInput[] = [{
  id: "breast-survivorship-decision",
  title: "Ovarian function, pregnancy and follow-up after early breast cancer",
  situation: early,
  options: [
    {
      id: "bsurv-goserelin", label: "Discuss goserelin during chemotherapy for ovarian protection in hormone receptor-negative disease",
      appliesTo: receptorBranches({ ...poems, fertilityGoal: ["ovarian-protection", "future-pregnancy"] }),
      intervention: goserelin.intervention,
      // POEMS (PMID 30371800) required cyclophosphamide-containing chemotherapy. Companion drugs varied.
      coAdministered: [["cyclophosphamide"]],
      argumentsFor: [
        argument("ovarian-protection", "POEMS found less ovarian failure with goserelin in stage I to IIIA disease treated with cyclophosphamide-containing chemotherapy."),
        argument("poems-pregnancy", "More participants reported a pregnancy during follow-up."),
        { claim: "p163-po-os-claim", summary: "An earlier, exploratory POEMS survival analysis favoured goserelin. It included women who were not eligible and cannot establish a survival benefit. The later survival comparison was uncertain." },
        argument("pooled-ovarian", "The pooled analysis includes POEMS and PROMISE-GIM6 and supports an ovarian protection effect."),
        argument("pooled-pregnancy", "Post-treatment pregnancies were more frequent in the pooled analysis."),
        argument("promise-menses", "PROMISE-GIM6 studied triptorelin in both hormone receptor groups. Menstrual recovery differed after age adjustment."),
      ],
      argumentsAgainst: [
        argument("poems-toxicity", "More participants had at least moderate side effects with goserelin."),
        argument("pooled-os", "The pooled trials did not establish a survival benefit."),
        argument("preservation", "A GnRH agonist cannot replace egg or embryo freezing."),
        argument("promise-pregnancy", "Return of periods cannot guarantee pregnancy. The triptorelin pregnancy comparison was inconclusive."),
        argument("poems-dfs", "A disease-free survival benefit remains unproven."),
        argument("poems-os", "The final POEMS survival comparison was uncertain."),
        argument("promise-dfs", "The long-term triptorelin comparison cannot exclude a difference in recurrence or death."),
        argument("promise-os", "Overall survival was also uncertain with triptorelin."),
      ],
    },
    {
      id: "bsurv-cryopreservation", label: "Discuss freezing eggs or embryos with a fertility specialist before treatment",
      appliesTo: { ...chemotherapy, fertilityGoal: ["future-pregnancy", "ovarian-protection"] },
      intervention: [{ kind: "procedure", id: "oocyte-or-embryo-cryopreservation" }],
      argumentsFor: [argument("preservation", "ASCO recommends early referral for people interested in fertility preservation or unsure about it.")],
    },
    {
      id: "bsurv-pause", label: "Review POSITIVE criteria for a pregnancy pause after 18 to 30 months of endocrine therapy, age 42 or younger",
      appliesTo: receptorBranches(positive), intervention: pause.intervention, uncertainties: ["bsurv-no-randomized-pause"],
      argumentsFor: [
        argument("positive-events", "Breast cancer event rates were similar to matched external controls."),
        argument("positive-birth", "The trial documented live births during follow-up."),
      ],
      argumentsAgainst: [
        argument("positive-protocol", "The study allowed a pause of up to two years. Discuss eligibility and a plan to resume endocrine therapy with the oncology team."),
      ],
    },
    {
      id: "bsurv-carrier-counselling", label: "Discuss pregnancy after treatment with an inherited BRCA variant",
      appliesTo: { ...carrier, fertilityGoal: ["future-pregnancy"] }, intervention: pregnancy.intervention,
      argumentsFor: [argument("brca-pregnancy", "Young carriers who became pregnant had similar disease-free survival overall.")],
      argumentsAgainst: [],
    },
    {
      id: "bsurv-tamoxifen", label: "Adjuvant tamoxifen with ovarian suppression",
      appliesTo: receptorBranches(endocrine), intervention: tamoxifen.intervention, conflictsWith: ["bsurv-exemestane"],
      argumentsFor: [
        argument("soft-dfs", "SOFT found higher disease-free survival than with tamoxifen alone."),
        argument("soft-recurrence", "The reduction in breast cancer events persisted in the final analysis."),
      ],
      argumentsAgainst: [
        argument("soft-os", "The overall survival difference was uncertain at twelve years."),
        argument("combined-dfs", "With suppression in both groups, exemestane improved disease-free survival further."),
        argument("combined-toxicity", "Severe side effects occurred with both ovarian suppression regimens."),
      ],
    },
    {
      id: "bsurv-exemestane", label: "Adjuvant exemestane with ovarian suppression",
      appliesTo: receptorBranches(endocrine), intervention: exemestane.intervention, conflictsWith: ["bsurv-tamoxifen"],
      argumentsFor: [argument("combined-dfs", "Disease-free survival improved compared with tamoxifen plus suppression.")],
      argumentsAgainst: [
        argument("combined-os", "An overall survival advantage remains uncertain across the combined population."),
        argument("combined-toxicity", "Severe side effects occurred with both ovarian suppression regimens."),
      ],
    },
    {
      id: "bsurv-standard", label: "Clinical follow-up and mammography where appropriate, with testing for new concerns",
      appliesTo: surveillance, intervention: clinical.intervention, conflictsWith: ["bsurv-intensive"],
      argumentsFor: [
        argument("follow-up", "ASCO advises tailoring follow-up to recurrence risk. New symptoms need separate assessment."),
        argument("pooled-survival", "The two trials pooled by Cochrane found no clear survival advantage from extra routine testing."),
        argument("givio", "Both GIVIO groups had mammography. The comparison group could have tests for clinical concerns."),
      ],
      uncertainties: ["bsurv-modern-surveillance"],
    },
    {
      id: "bsurv-intensive", label: "Review why routine intensive imaging surveillance for distant recurrence is discouraged without symptoms",
      appliesTo: surveillance, intervention: scans.intervention, conflictsWith: ["bsurv-standard"],
      argumentsAgainst: [
        argument("givio", "GIVIO found no clear survival benefit from scheduled scans and laboratory tests."),
        argument("italian", "Rosselli Del Turco and colleagues found earlier detection with routine scans. Longer follow-up showed no clear mortality reduction."),
        argument("pooled-survival", "Pooled survival results are inconclusive for a benefit. SURVIVE is testing a newer approach."),
      ],
      uncertainties: ["bsurv-modern-surveillance"],
    },
    {
      id: "bsurv-breast-mri", label: "Discuss breast MRI for local surveillance separately from systemic scans",
      appliesTo: surveillance, intervention: mri.intervention,
      argumentsFor: [argument("mri-detection", "The observational cohort found more cancers per examination.")],
      argumentsAgainst: [
        argument("mri-sensitivity", "The study found no clear sensitivity advantage and did not test survival."),
        argument("mri-biopsy", "More examinations led to biopsies."),
      ],
    },
  ],
}];
