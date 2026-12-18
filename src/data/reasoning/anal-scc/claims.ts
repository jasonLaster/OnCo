import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
function claim(key: string, statement: string, inference: Line["inference"] = "randomized-comparison", companion?: string): ClaimInput {
  const result = id(key);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing anal cancer binding for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  const kind = endpoint === "adverse-event" ? "safety" : inference === "single-arm" ? "rate" : "effect";
  const evidence: Line[] = [{ result, direction: "supports", inference }];
  if (companion) evidence.push({ result: id(companion), direction: "supports", inference,
    overlapNote: "These are different measures of the same outcome in the same participants." });
  return { id: result, kind, statement, situation: population, intervention, comparator, outcome: { endpoint }, evidence };
}

export const claims: ClaimInput[] = [
  claim("act-local", "Local treatment failed in 36% with mitomycin and fluorouracil plus radiotherapy and 59% with radiotherapy alone.",
    "randomized-comparison", "act-risk"),
  claim("act-early", "In UKCCCR ACT I for localised anal squamous cell carcinoma, early morbidity was significantly more frequent with mitomycin and fluorouracil plus radiotherapy than with radiotherapy alone (P = 0.03).", "rate-description"),
  claim("act-relapse", "At twelve years, ACT I estimated 25.3 fewer local or regional relapses per 100 people with chemoradiotherapy than with radiotherapy alone."),
  claim("rtog-colostomy", "In the initial report, the cumulative colostomy rate was 10% with concurrent mitomycin and 19% with cisplatin before and during radiotherapy."),
  claim("rtog-dfs", "In the update, five-year disease-free survival was 67.8% with the mitomycin strategy and 57.8% with the cisplatin induction strategy."),
  claim("rtog-os", "Five-year overall survival was 78.3% with mitomycin and fluorouracil during radiotherapy and 70.7% with cisplatin and fluorouracil before and during radiotherapy."),
  claim("act-ii-cr", "In ACT II, complete response at 26 weeks was 90.5% with mitomycin and 89.6% with cisplatin, each given with fluorouracil and radiotherapy."),
  claim("act-ii-blood", "Grade 3 or 4 blood side effects occurred in 26% with mitomycin and 16% with cisplatin in ACT II.", "rate-description"),
  claim("act-ii-maintenance", "ACT II found no clear improvement with maintenance cisplatin and fluorouracil. At three years, 74% with maintenance and 73% without were alive without progression."),
  claim("interaact-orr", "Tumours responded in 59% with carboplatin and paclitaxel and 57% with cisplatin and fluorouracil in InterAACT."),
  claim("interaact-sae", "Serious adverse events occurred in 36% with carboplatin and paclitaxel and 62% with cisplatin and fluorouracil.", "rate-description"),
  claim("interaact-os", "Median overall survival in InterAACT was 20 months with carboplatin and paclitaxel and 12.3 months with cisplatin and fluorouracil."),
  claim("podium-pfs", "In POD1UM-303/InterAACT-2 for untreated inoperable locally recurrent or metastatic anal squamous cell carcinoma, adding retifanlimab to carboplatin and paclitaxel prolonged progression-free survival over placebo plus chemotherapy (median 9.3 versus 7.4 months; hazard ratio 0.63, 95% CI 0.47 to 0.84; one-sided P = 0.0006).",
    "randomized-comparison", "podium-hr"),
  claim("podium-sae", "Serious adverse events occurred in 47.4% with retifanlimab and chemotherapy and 38.8% with placebo and chemotherapy.", "rate-description"),
  claim("nci-orr", "In the nivolumab study, 9 of 37 participants (24%) had an objective response.", "single-arm"),
  claim("keynote-orr", "In the anal cancer cohort, 12 of 112 participants (11%) had an objective response to pembrolizumab.", "single-arm"),
  claim("keynote-sae", "Serious treatment-related adverse events occurred in 11% of people given pembrolizumab.", "single-arm"),
  claim("anchor-incidence", "In ANCHOR, treatment of anal HSIL reduced progression to anal cancer by 57% compared with active monitoring. The rates were 173 and 402 cases per 100,000 person-years, respectively."),
  {
    id: id("local-choice"), kind: "translation", situation: s.local,
    premises: ["act-local", "act-relapse", "rtog-os", "act-ii-cr", "act-ii-maintenance", "act-ii-blood"].map(id),
    statement: "For people having definitive radiotherapy who can tolerate chemotherapy, the evidence favours adding mitomycin and fluorouracil without routine maintenance.",
    regimen: "mitomycin-fluorouracil-chemoradiotherapy-without-maintenance",
    assumptions: [{
      id: "separate-comparisons-read-as-one-regimen-choice", kind: "exposure-equivalence",
      statement: "The separate trial comparisons are read together as one choice of mitomycin and fluorouracil with radiotherapy and no maintenance. ACT II tested a direct drug substitution. The US trial also delayed radiotherapy in the cisplatin group. The trials do not address whether local excision alone would suffice.",
      from: ["act-local", "act-relapse", "rtog-os", "act-ii-cr", "act-ii-maintenance", "act-ii-blood"].map(id),
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
    }],
  },
  {
    id: id("first-choice"), kind: "translation", situation: s.combination,
    premises: ["interaact-orr", "interaact-sae", "interaact-os", "podium-pfs", "podium-sae"].map(id),
    statement: "Discuss adding retifanlimab to carboplatin and paclitaxel for longer control of the cancer, weighing the higher frequency of serious adverse events.",
    assumptions: [
      {
        id: "interaact-in-combination-candidates",
        kind: "effect-homogeneity",
        statement: "The InterAACT chemotherapy comparisons may inform the choice of chemotherapy for people with good performance status and no prior PD-1 therapy. The immunotherapy trial used the same chemotherapy in both groups. It did not compare the combination directly with cisplatin and fluorouracil.",
        from: [id("interaact-orr"), id("interaact-sae"), id("interaact-os")],
        bridges: ["performanceStatus", "analPriorPd1"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
    ],
  },
];
