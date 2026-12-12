import type { Defeater } from "@/lib/reasoning/argument";

function limit(id: string, claim: string, result: string, statement: string): Defeater {
  return { id: "siii-" + id, kind: "undercutting", status: "residual", target: { claim }, basis: { result }, statement };
}
const checkedOn = "2026-12-11";
export const defeaters: Defeater[] = [
  limit("pacific-schedule", "wave9h-pacific-os-hr-claim", "wave9h-pacific-os-hr",
    "PACIFIC enrolled people without progression after concurrent chemoradiotherapy. Its survival result cannot establish benefit after sequential treatment."),
  limit("egfr-limit", "wave9h-pacific-os-hr-claim", "siii-egfr-os",
    "The small post hoc EGFR subgroup left a wide range of possible survival effects. It cannot establish either benefit or lack of benefit in this group."),
  limit("low-limit", "siii-low-os", "siii-low-os",
    "The staining threshold was post hoc, tumour samples were missing for many participants and randomisation did not balance groups by staining."),
  limit("early-control", "siii-early-pfs", "siii-early-pfs",
    "The control arm received placebo throughout. The trial did not compare starting durvalumab during radiation with starting it only after radiation."),
  limit("dose-context", "siii-dose-os", "siii-dose-os",
    "This dose comparison used concurrent carboplatin and paclitaxel with conventional fractions. It cannot settle other radiation schedules."),
  limit("gem-schedules", "siii-gem-pfs", "siii-gem-pfs",
    "The interim result pooled both schedules in China. It cannot establish the size of benefit after sequential treatment alone or the effect of a different antibody."),
  limit("sequential-limit", "siii-five-sequential", "siii-five-sequential",
    "The sequential subgroup estimate was imprecise. The trial randomised consolidation treatment and did not randomise the chemotherapy and radiation schedule."),
  {
    id: "siii-alk-retrospective", kind: "undercutting", status: "open", target: { claim: "siii-alk-tki-rwpfs" },
    statement: "Treatment was not assigned at random, the groups were small and follow-up was short. The comparison cannot show that the ALK inhibitor caused the difference.",
    basis: { quote: { checkedOn, label: "Nassar and colleagues, study limitations", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12874404/",
      text: "This study faces limitations, including its retrospective design, small sample size, and limited follow-up time." } },
  },
  {
    id: "siii-ema", kind: "undercutting", status: "residual", target: { claim: "wave9h-pacific-pfs-hr-claim" },
    statement: "The European indication requires tumour staining on at least one percent of cells, although PACIFIC enrolled people regardless of staining.",
    basis: { quote: { checkedOn, label: "Paz-Ares and colleagues on the European restriction in PACIFIC", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8412232/",
      text: "patients must also have tumours that express PD-L1 on ≥1% of tumour cells (TCs)." } },
  },
  {
    id: "siii-laura-ild", kind: "undercutting", status: "residual", target: { claim: "wave9h-laura-grade3-claim" },
    statement: "LAURA excluded people with interstitial lung disease before chemoradiotherapy or symptomatic pneumonitis afterwards. The reported safety rates may not apply to them.",
    basis: { quote: { checkedOn, label: "LAURA pulmonary exclusions", url: "https://clinicaltrials.gov/study/NCT03521154",
      text: "History of interstitial lung disease (ILD) prior to chemoradiation\n3. Symptomatic pneumonitis following chemoradiation" } },
  },
  {
    id: "siii-laura-variant", kind: "undercutting", status: "residual", target: { claim: "wave9h-laura-pfs-hr-claim" },
    statement: "Confirm the exact mutation before applying LAURA. Its eligibility criteria required a common sensitising variant, even when other mutations were present.",
    basis: { quote: { checkedOn, label: "LAURA inclusion criteria", url: "https://clinicaltrials.gov/study/NCT03521154",
      text: "The tumor harbours one of the two common EGFR mutations known to be associated with EGFR-TKI sensitivity (Ex19del, L858R)" } },
  },
];
