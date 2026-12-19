import type { ClaimInput } from "@/lib/reasoning/argument";
import { arms, bindings } from "./bindings";
import { chl } from "./cohorts";
import { hd21, rathl } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const line = (id: string, applicability?: Record<string, string>, overlapNote?: string): Line =>
  ({ result: chl(id), direction: "supports", inference: "randomized-comparison", applicability, overlapNote });
const landmark = (id: string) => line(id, {}, "Absolute rates for the same patients and endpoint.");
const interim = { immature: "This interim analysis did not assess overall survival." };

// Each claim describes one registered comparison. Secondary lines provide its absolute scale.
function claim(id: string, statement: string, evidence?: Line[]): ClaimInput {
  const binding = bindings.find(b => b.result === chl(id));
  if (!binding || Array.isArray(binding.population)) throw new Error("Missing single population for " + id);
  const { population, intervention, comparator, endpoint } = binding;
  const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
  const lines: Line[] = evidence ?? [{ ...line(id), inference: safety ? "rate-description" : "randomized-comparison" }];
  // Both advanced trials included selected stage II patients. The decision here covers stages III and IV.
  const restricted = id.startsWith("hd21-") ? hd21 : id.startsWith("rathl-") ? rathl : undefined;
  return {
    id: chl(id), statement, situation: restricted ?? population, intervention, comparator, outcome: { endpoint },
    kind: safety ? "safety" : "effect",
    evidence: restricted ? lines.map(l => ({
      ...l, applicability: { ...l.applicability, clinicalStage: "The estimate includes selected stage II patients alongside stages III and IV." },
    })) : lines,
  };
}

function search(filter: Record<string, string>, found: number, reading: string) {
  const params = new URLSearchParams({ countTotal: "true", pageSize: "100", ...filter });
  return {
    registry: "clinicaltrials.gov" as const, on: "2026-12-11", found, reading,
    query: decodeURIComponent(params.toString().replaceAll("+", " ")),
    url: "https://clinicaltrials.gov/api/v2/studies?" + params,
  };
}

export const claims: ClaimInput[] = [
  claim("hd10-regimens", "The authors found two cycles of ABVD with 20 Gy of involved-field radiotherapy as effective as four cycles with 30 Gy."),
  claim("hd10-cycles", "Across both radiation doses, five-year freedom from treatment failure was 91.1% with two cycles and 93.0% with four."),
  claim("hd10-dose", "In GHSG HD10 across chemotherapy durations, 20 Gy versus 30 Gy involved-field radiotherapy showed no significant difference in freedom from treatment failure (P = 1.00)."),
  claim("hd10-os", "In GHSG HD10, overall survival did not differ significantly between the two chemotherapy durations (P = 0.61)."),
  claim("hd10-toxicity", "In GHSG HD10 for early-stage favourable Hodgkin lymphoma, acute toxicity was lower with 2 cycles of ABVD plus 20 Gy involved-field radiotherapy than with 4 cycles of ABVD plus 30 Gy."),
  claim("hd16-pfs", "Even after a negative PET scan, five-year progression-free survival was lower without radiotherapy, 86.1% versus 93.4%.",
    [line("hd16-pfs"), landmark("hd16-rates")]),
  claim("hd16-os", "Five-year survival was 98.4% with ABVD alone and 98.1% with combined treatment."),
  claim("h10-f", "In the favourable PET-negative group, five-year progression-free survival was 87.1% with ABVD alone versus 99.0% with involved-node radiotherapy.",
    [line("h10-f"), landmark("h10-f-rates")]),
  claim("h10-u", "In the EORTC/LYSA/FIL H10 unfavourable early PET-negative group, ABVD alone did not establish non-inferiority versus ABVD plus involved-node radiotherapy (5-year progression-free survival 89.6% versus 92.1%; hazard ratio 1.45, 95% CI 0.8 to 2.5).",
    [line("h10-u", { imprecise: "The interval includes no difference. The size and direction of the effect remain uncertain." }), landmark("h10-u-rates")]),
  claim("h10-pos", "After a positive interim PET, switching to escalated BEACOPP improved five-year progression-free survival from 77.4% to 90.6%. Both groups received involved-node radiotherapy.",
    [line("h10-pos"), landmark("h10-pos-rates")]),
  {
    id: chl("nivo-avd-fda"), kind: "practice", situation: arms.swog.population, intervention: arms.swog.intervention,
    statement: "The FDA approved nivolumab with AVD for previously untreated stage III or IV classical Hodgkin lymphoma from age twelve.",
    evidence: [{ direction: "supports", inference: "regulatory", quote: {
      label: "FDA approval of nivolumab with AVD (20 March 2026)", checkedOn: "2026-12-12",
      url: "https://www.fda.gov/drugs/cancer-approvals/fda-approves-nivolumab-chemotherapy-previously-untreated-hodgkin-lymphoma",
      text: "On March 20, 2026, the Food and Drug Administration approved nivolumab (Opdivo, Bristol Myers Squibb Company) with doxorubicin, vinblastine, and dacarbazine (AVD) for adult and pediatric patients 12 years and older with previously untreated, Stage III or IV classical Hodgkin lymphoma (cHL).",
    } }],
  },
  claim("swog-pfs", "In SWOG S1826 for advanced classical Hodgkin lymphoma (median follow-up 2.1 years), nivolumab plus AVD improved 2-year progression-free survival versus brentuximab vedotin plus AVD (92% versus 83%; hazard ratio 0.45, 95% CI 0.30 to 0.65).",
    [line("swog-pfs"), landmark("swog-rates")]),
  claim("swog-os", "In SWOG S1826 at 2.1 years of follow-up, 2-year overall survival was 99% with nivolumab plus AVD and 98% with brentuximab vedotin plus AVD."),
  claim("swog-neuropathy", "In SWOG S1826, any-grade peripheral sensory neuropathy occurred in 29% (139 patients) with nivolumab plus AVD versus 56% (266 patients) with brentuximab vedotin plus AVD."),
  claim("swog-stop", "In SWOG S1826, early discontinuation of all treatment occurred in 7.6% (37 patients) with nivolumab plus AVD versus 12.0% (58 patients) with brentuximab vedotin plus AVD."),
  claim("swog-neutropenia", "In SWOG S1826, grade 3 or higher neutropenia occurred in 48% (232 patients) with nivolumab plus AVD versus 26% (126 patients) with brentuximab vedotin plus AVD."),
  claim("hd21-pfs", "With treatment duration guided by PET, four-year progression-free survival was 94.3% with BrECADD versus 90.9% with escalated BEACOPP.",
    [line("hd21-pfs"), landmark("hd21-rates")]),
  claim("hd21-os", "Four-year survival was 98.6% with BrECADD and 98.2% with escalated BEACOPP."),
  claim("hd21-morbidity", "Treatment-related morbidity affected 42% with BrECADD versus 59% with escalated BEACOPP.",
    [line("hd21-morbidity"), { ...landmark("hd21-harms"), inference: "rate-description" }]),
  {
    id: chl("no-direct"), kind: "absence", situation: hd21,
    intervention: arms.swog.intervention, comparator: arms.hd21.intervention,
    statement: "Registry searches found no direct randomised comparison of nivolumab plus AVD with PET-guided BrECADD for untreated advanced classical Hodgkin lymphoma.",
    searches: [
      search({ "query.term": "BrECADD AND (nivolumab OR N-AVD OR Opdivo)" }, 0,
        "No record matched this combination of terms. Other names could escape this search."),
      search({ "query.id": "NCT03907488 OR NCT02661503" }, 2,
        "SWOG compared nivolumab with brentuximab vedotin on an AVD backbone. The German trial compared BrECADD with escalated BEACOPP."),
    ],
  },
  claim("echelon-modified", "Brentuximab vedotin plus AVD reduced modified progression events, which included incomplete response followed by further therapy."),
  claim("echelon-os", "In ECHELON-1 at a median follow-up of 73.0 months, brentuximab vedotin plus AVD improved overall survival versus ABVD (6-year survival 93.9% versus 89.4%; hazard ratio 0.59, 95% CI 0.40 to 0.88, P = 0.009).",
    [line("echelon-os"), landmark("echelon-rates")]),
  claim("echelon-pfs", "In ECHELON-1 longer follow-up, brentuximab vedotin plus AVD prolonged progression-free survival versus ABVD (hazard ratio 0.68, 95% CI 0.53 to 0.86)."),
  claim("echelon-neuropathy", "In ECHELON-1, peripheral neuropathy occurred in 67% with brentuximab vedotin plus AVD versus 43% with ABVD."),
  claim("echelon-fever", "In ECHELON-1, febrile neutropenia occurred in 19% with brentuximab vedotin plus AVD versus 8% with ABVD."),
  claim("echelon-severe", "In ECHELON-1, grade 3 or higher adverse events occurred in 83% (549 of 662) with brentuximab vedotin plus AVD versus 66% (434 of 659) with ABVD."),
  claim("echelon-stop", "An adverse event led to discontinuation of a drug less often with brentuximab vedotin plus AVD."),
  claim("rathl-pfs", "In RATHL after a negative interim PET at 7.3 years median follow-up, 3-year progression-free survival was 85.5% with continued ABVD versus 84.3% after omitting bleomycin to continue AVD (difference 1.3 percentage points, 95% CI -3.0 to 4.7), within the 5% non-inferiority margin.",
    [{ result: "37883739-pet2neg-pfs-3y", direction: "supports", inference: "randomized-comparison" }]),
  claim("rathl-os", "In RATHL after a negative interim PET at 7.3 years median follow-up, 7-year overall survival was 93.2% with continued ABVD and 93.5% after omitting bleomycin to continue AVD.",
    [{ result: "37883739-pet2neg-os-7y", direction: "supports", inference: "randomized-comparison" }]),
  claim("rathl-lung", "In RATHL, severe pulmonary or upper respiratory events were less frequent after omitting bleomycin (1% with AVD versus 3% with continued ABVD)."),
  claim("aethera-review", "Independent review found longer progression-free survival with brentuximab vedotin consolidation than with placebo.",
    [line("aethera-review"), line("aethera-median", {}, "The median describes the same independently reviewed curves.")]),
  claim("aethera-pfs", "At five years, 59% were alive without progression after brentuximab vedotin consolidation versus 41% after placebo.",
    [line("aethera-pfs"), landmark("aethera-rates")]),
  claim("aethera-neuropathy", "In AETHERA, peripheral sensory neuropathy occurred in 56% (94 of 167) with brentuximab vedotin consolidation versus 16% (25 of 160) with placebo."),
  claim("aethera-neutropenia", "In AETHERA, neutropenia occurred in 35% (58 patients) with brentuximab vedotin consolidation versus 12% (19 patients) with placebo."),
  claim("keynote-pfs", "Median progression-free survival was 13.2 months with pembrolizumab versus 8.3 months with brentuximab vedotin.",
    [line("keynote-pfs", interim), line("keynote-median", interim, "Median times from the same interim analysis.")]),
  claim("keynote-lung", "In KEYNOTE-204, grade 3 to 5 treatment-related pneumonitis occurred in 4% (6 of 148) with pembrolizumab versus 1% (1 of 152) with brentuximab vedotin."),
  claim("keynote-neutropenia", "In KEYNOTE-204, grade 3 to 5 treatment-related neutropenia occurred in 2% (3 of 148) with pembrolizumab versus 7% (11 of 152) with brentuximab vedotin."),
  claim("keynote-neuropathy", "In KEYNOTE-204, grade 3 to 5 treatment-related peripheral neuropathy was less frequent with pembrolizumab than with brentuximab vedotin (1% versus 3%)."),
  claim("keynote-serious", "Serious treatment-related adverse events occurred in 16% with pembrolizumab and 11% with brentuximab vedotin."),
];
