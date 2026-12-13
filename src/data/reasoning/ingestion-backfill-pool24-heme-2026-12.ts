import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { mclBruinSafety, mclPostBtk } from "./indolent-mantle-lymphoma/situations";
import { relapse } from "./myeloma-treatment/situations";

// SHA-256 of the Europe PMC fullTextXML responses used for the result spans.
// PMC8548511 340b5ba1c2229d9b79b57cd240de2b3cc03319d3cfa134cc8fc65794d38c3a22
// PMC6302465 8d45f7b9696e09ebac79b303444380f259745e0d243f1ff4b0ba1f5002498b79
// PMC9401507 5c0c8bb8c7bdaee20b3c0dfb2d261ccf8b2cabef595d83fffbd0fd7a2c01e138
// PMC10461952 a11d7616852d9f8aa8f6e457e8d675c1e0c7bb32a347dabbaeb20267018f870a

const tCell: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p24-heme-orient-treated", trial: "orient-4", n: 28, description: "All patients given sintilimab after prior asparaginase-based treatment" },
    { id: "p24-heme-orient-early", trial: "orient-4", n: 26, containedIn: "p24-heme-orient-treated",
      overlapsWith: ["p24-heme-orient-ldh", "p24-heme-orient-marrow"], description: "Patients at the first response evaluation" },
    { id: "p24-heme-orient-ldh", trial: "orient-4", n: 18, containedIn: "p24-heme-orient-treated",
      overlapsWith: ["p24-heme-orient-marrow"], description: "Normal lactate dehydrogenase" },
    { id: "p24-heme-orient-marrow", trial: "orient-4", n: 22, containedIn: "p24-heme-orient-treated", description: "No bone marrow involvement" },
  ],
};

const myeloma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p24-heme-legend-treated", trial: "legend-2", n: 57, description: "Patients infused at the Xi’an site of LEGEND-2" },
    { id: "p24-heme-legend-tested", trial: "legend-2", n: 53, containedIn: "p24-heme-legend-treated", description: "Patients with BCMA expression data" },
    { id: "p24-heme-legend-lower", trial: "legend-2", n: 26, containedIn: "p24-heme-legend-tested", description: "BCMA expression below 40%" },
    { id: "p24-heme-legend-higher", trial: "legend-2", n: 27, containedIn: "p24-heme-legend-tested", description: "BCMA expression of 40% or more" },
  ],
};

const lymphoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    // MAGNOLIA (NCT03846427) has a paper but no matching trial entity in this checkout.
    { id: "p24-heme-magnolia-treated", n: 68, description: "All patients given zanubrutinib in MAGNOLIA" },
    { id: "p24-heme-magnolia-efficacy", n: 66, containedIn: "p24-heme-magnolia-treated", description: "Centrally confirmed marginal zone lymphoma" },
    { id: "p24-heme-magnolia-malt", n: 25, containedIn: "p24-heme-magnolia-efficacy", description: "Extranodal marginal zone lymphoma" },
    { id: "p24-heme-magnolia-nodal", n: 25, containedIn: "p24-heme-magnolia-efficacy", description: "Nodal marginal zone lymphoma" },
    { id: "p24-heme-magnolia-splenic", n: 12, containedIn: "p24-heme-magnolia-efficacy", description: "Splenic marginal zone lymphoma" },
    // BRUIN's first report counts everyone dosed for safety, including patients outside the efficacy cohorts.
    { id: "p24-heme-bruin-safety", trial: "nct03740529", n: 164, containedIn: "iml-bruin-safety",
      overlapsWith: ["iml-bruin-primary", "iml-bruin-post-btk"], description: "All patients with mantle cell lymphoma treated by the initial cutoff" },
    { id: "p24-heme-bruin-naive", trial: "nct03740529", n: 14, containedIn: "p24-heme-bruin-safety", description: "Separate efficacy cohort without prior covalent BTK inhibition" },
    { id: "p24-heme-bruin-blastoid", trial: "nct03740529", n: 8, containedIn: "iml-bruin-primary", description: "Blastoid histology" },
    { id: "p24-heme-bruin-pleomorphic", trial: "nct03740529", n: 12, containedIn: "iml-bruin-primary", description: "Pleomorphic histology" },
    { id: "p24-heme-bruin-transplant", trial: "nct03740529", n: 19, containedIn: "iml-bruin-primary",
      overlapsWith: ["p24-heme-bruin-progression"], description: "Previous stem cell transplant" },
    { id: "p24-heme-bruin-progression", trial: "nct03740529", n: 74, containedIn: "iml-bruin-primary", description: "Stopped the prior covalent BTK inhibitor because of disease progression" },
  ],
};

export const pool24HemeBackfill: Record<string, SliceAddition> = {
  "t-cell-lymphoma": tCell,
  "myeloma-treatment": myeloma,
  "indolent-mantle-lymphoma": lymphoma,
};

function report(slice: SliceAddition, trial: string, situation: Situation, drug: string, regimen: string) {
  const treatment = { intervention: [drug], comparator: [], regimen };
  return (key: string, endpoint: Endpoint, statement: string, limit: string, subgroup = false) => {
    const id = "p24-heme-" + trial + "-" + key;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    slice.bindings.push({ result: id, population: situation, endpoint, ...treatment, comparatorKind: "none" });
    slice.claims.push({
      id, statement, situation, outcome: { endpoint }, kind: safety ? "safety" : "rate", ...treatment,
      evidence: [{ result: id, direction: "supports", inference: "single-arm",
        applicability: subgroup ? { subgroup: limit } : undefined }],
    });
    slice.defeaters.push({
      id: id + "-no-control", kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: "There was no concurrent control group. " + limit,
    });
  };
}

const orient = report(tCell, "orient", { cancer: "extranodal-nk-t-cell-lymphoma" }, "sintilimab",
  "Sintilimab after asparaginase-based treatment for relapsed or refractory disease");
const legend = report(myeloma, "legend", relapse, "ciltacabtagene-autoleucel", "LCAR-B38M split infusions at the Xi’an site");
const magnolia = report(lymphoma, "magnolia", { cancer: "marginal-zone-lymphoma" }, "zanubrutinib",
  "Zanubrutinib for relapsed or refractory disease after CD20-directed treatment");
const bruin = report(lymphoma, "bruin", mclPostBtk, "pirtobrutinib", "Pirtobrutinib after covalent BTK inhibition");
const naive = report(lymphoma, "bruin", { ...mclBruinSafety, mclPriorTargeted: ["no-btk-or-bcl2-inhibitor", "bcl2-inhibitor-only"] },
  "pirtobrutinib", "Pirtobrutinib without prior covalent BTK inhibition");
const treated = report(lymphoma, "bruin", mclBruinSafety, "pirtobrutinib", "Pirtobrutinib regardless of prior covalent BTK inhibition");

const orientResponse = "Investigators counted later responses after apparent progression. Tumour shrinkage may be temporary.";
const early = "The early assessment covered fewer patients and could miss responses after apparent progression.";
const orientFollow = "The trial stopped enrolment early. Few deaths limited the precision of this estimate.";
const orientStrata = "These small groups can overlap. The analysis cannot show whether this feature predicts benefit from sintilimab.";
const orientSafety = "The investigators assessed attribution in an open-label study. Rare reactions could be missed in this small group.";
const orientSerious = "Investigators linked only ketoacidosis to sintilimab. Other serious events may have had different causes.";
orient("orr", "objective-response", "With sintilimab, 21 of 28 patients responded, including 5 whose scans initially suggested progression.", orientResponse);
orient("cr", "complete-response", "6 of 28 patients had a complete response to sintilimab.", orientResponse);
orient("pr", "objective-response", "15 of 28 patients had a partial response to sintilimab.", orientResponse);
orient("early", "objective-response", "At the first assessment, 14 of 26 patients responded to sintilimab.", early);
orient("os-one", "overall-survival", "Estimated survival at one year was 82.1% with sintilimab.", orientFollow);
orient("os-two", "overall-survival", "Estimated survival at two years was 78.6% with sintilimab.", orientFollow);
orient("ldh", "objective-response", "Among 18 patients with normal lactate dehydrogenase, 94.4% responded to sintilimab.", orientStrata, true);
orient("marrow", "objective-response", "Among 22 patients with no bone marrow involvement, 90.9% responded to sintilimab.", orientStrata, true);
orient("related", "adverse-event", "27 of 28 patients had an adverse event attributed to sintilimab.", orientSafety);
orient("diabetes", "adverse-event", "1 of 28 patients had grade 4 diabetes attributed to sintilimab.", orientSafety);
orient("serious", "adverse-event", "7 of 28 patients had a serious adverse event during the sintilimab study.", orientSerious);
orient("stop", "treatment-discontinuation", "2 of 28 patients stopped sintilimab because of treatment-related adverse events.", orientSafety);
orient("fever", "adverse-event", "12 of 28 patients had fever (grade 1 or 2) attributed to sintilimab.", orientSafety);
orient("thyroid", "adverse-event", "9 of 28 patients had hypothyroidism (grade 1 or 2) attributed to sintilimab.", orientSafety);
orient("glucose", "adverse-event", "7 of 28 patients had increased blood glucose (grade 1 or 2) attributed to sintilimab.", orientSafety);
orient("haemoglobin", "adverse-event", "6 of 28 patients had a fall in haemoglobin (grade 1 or 2) attributed to sintilimab.", orientSafety);
orient("platelets", "adverse-event", "1 of 28 patients had a fall in platelet count (grade 3) attributed to sintilimab.", orientSafety);
orient("infection", "adverse-event", "1 of 28 patients had an upper respiratory tract infection (grade 3) attributed to sintilimab.", orientSafety);

const legendResponse = "The report covers one centre with its own infusion schedule. Response does not establish lasting disease control.";
const marrowTest = "The marrow test can miss disease below its detection limit or outside the sampled site.";
const legendFollow = "Follow-up was short and limited to patients who received an infusion at one centre.";
const bcma = "Only patients with expression data contributed. The study cannot establish a threshold for selecting patients for treatment.";
const legendSafety = "This centre used cyclophosphamide followed by split infusions. Other centres used different protocols.";
const lee = "The investigators graded cytokine release syndrome with modified Lee criteria. Other grading systems may classify events differently.";
legend("orr", "objective-response", "50 of 57 patients had an objective response after LCAR-B38M infusion.", legendResponse);
legend("cr", "complete-response", "39 of 57 patients had a complete response after LCAR-B38M infusion.", legendResponse);
legend("vgpr", "objective-response", "3 of 57 patients had a very good partial response after LCAR-B38M infusion.", legendResponse);
legend("pr", "objective-response", "8 of 57 patients had a partial response after LCAR-B38M infusion.", legendResponse);
legend("mrd", "mrd-negativity", "36 of 57 patients had no detectable residual disease by bone marrow flow cytometry after LCAR-B38M infusion.", marrowTest);
legend("pfs", "progression-free-survival", "Median time to progression or death after LCAR-B38M was 15 months.", legendFollow);
legend("os", "overall-survival", "Median overall survival had not been reached after LCAR-B38M.", legendFollow);
legend("lower", "objective-response", "With BCMA expression below 40%, 92% responded to LCAR-B38M.", bcma, true);
legend("lower-pfs", "progression-free-survival", "With BCMA expression below 40%, median time to progression or death was 15 months after LCAR-B38M.", bcma, true);
legend("higher", "objective-response", "With BCMA expression at or above 40%, 82% responded to LCAR-B38M.", bcma, true);
legend("higher-pfs", "progression-free-survival", "With BCMA expression at or above 40%, median time to progression or death was 11 months after LCAR-B38M.", bcma, true);
legend("severe", "adverse-event", "37 of 57 patients had an adverse event of grade 3 or higher after LCAR-B38M.", legendSafety);
legend("fever", "adverse-event", "52 of 57 patients had fever after LCAR-B38M.", legendSafety);
legend("fever-severe", "adverse-event", "11 of 57 patients had fever of grade 3 or higher after LCAR-B38M.", legendSafety);
legend("crs", "adverse-event", "51 of 57 patients had cytokine release syndrome after LCAR-B38M.", lee);
legend("crs-severe", "adverse-event", "4 of 57 patients had cytokine release syndrome of grade 3 or higher after LCAR-B38M.", lee);
legend("platelets", "adverse-event", "28 of 57 patients had thrombocytopenia after LCAR-B38M.", legendSafety);
legend("platelets-severe", "adverse-event", "13 of 57 patients had thrombocytopenia of grade 3 or higher after LCAR-B38M.", legendSafety);
legend("white", "adverse-event", "27 of 57 patients had leukopenia after LCAR-B38M.", legendSafety);
legend("white-severe", "adverse-event", "17 of 57 patients had leukopenia of grade 3 or higher after LCAR-B38M.", legendSafety);
legend("ast", "adverse-event", "22 of 57 patients had increased aspartate aminotransferase after LCAR-B38M.", legendSafety);
legend("ast-severe", "adverse-event", "12 of 57 patients had increased aspartate aminotransferase of grade 3 or higher after LCAR-B38M.", legendSafety);
legend("anaemia", "adverse-event", "17 of 57 patients had anaemia after LCAR-B38M.", legendSafety);
legend("anaemia-severe", "adverse-event", "10 of 57 patients had anaemia of grade 3 or higher after LCAR-B38M.", legendSafety);
legend("hypotension", "adverse-event", "12 of 57 patients had hypotension after LCAR-B38M.", legendSafety);
legend("hypotension-severe", "adverse-event", "3 of 57 patients had hypotension of grade 3 or higher after LCAR-B38M.", legendSafety);
legend("dic", "adverse-event", "10 of 57 patients had disseminated intravascular coagulation after LCAR-B38M.", legendSafety);
legend("dic-severe", "adverse-event", "1 of 57 patients had disseminated intravascular coagulation of grade 3 or higher after LCAR-B38M.", legendSafety);

const magResponse = "Central pathology excluded patients with transformed lymphoma. A response may be temporary.";
const magFollow = "Few patients had prolonged observation. Later outcomes remain uncertain.";
const magStrata = "These subtype groups were small. Separate response rates cannot establish that the effect of zanubrutinib differs by subtype.";
const magSafety = "The safety analysis included everyone treated, even those later found to have transformed lymphoma. Events could have other causes.";
const magStop = "Investigators considered these events unrelated to zanubrutinib.";
const magZero = "A small cohort cannot exclude rare bleeding events.";
magnolia("orr", "objective-response", "Independent review found a response to zanubrutinib in 68.2% of the 66 evaluable patients.", magResponse);
magnolia("cr", "complete-response", "Independent review found a complete response in 17 of 66 patients on zanubrutinib.", magResponse);
magnolia("pr", "objective-response", "Independent review found a partial response in 28 of 66 patients on zanubrutinib.", magResponse);
magnolia("pfs-twelve", "progression-free-survival", "At 12 months, an estimated 82.5% of patients on zanubrutinib were alive without progression.", magFollow);
magnolia("pfs-fifteen", "progression-free-survival", "At 15 months, an estimated 82.5% of patients on zanubrutinib were alive without progression.", magFollow);
magnolia("os-twelve", "overall-survival", "At 12 months, an estimated 95.3% of patients on zanubrutinib were alive.", magFollow);
magnolia("os-fifteen", "overall-survival", "At 15 months, an estimated 92.9% of patients on zanubrutinib were alive.", magFollow);
magnolia("malt", "objective-response", "In extranodal disease, 16 of 25 patients responded to zanubrutinib.", magStrata, true);
magnolia("malt-cr", "complete-response", "In extranodal disease, 10 of 25 patients had a complete response to zanubrutinib.", magStrata, true);
magnolia("nodal", "objective-response", "In nodal disease, 19 of 25 patients responded to zanubrutinib.", magStrata, true);
magnolia("nodal-cr", "complete-response", "In nodal disease, 5 of 25 patients had a complete response to zanubrutinib.", magStrata, true);
magnolia("splenic", "objective-response", "In splenic disease, 8 of 12 patients responded to zanubrutinib.", magStrata, true);
magnolia("splenic-cr", "complete-response", "In splenic disease, 1 of 12 patients had a complete response to zanubrutinib.", magStrata, true);
magnolia("serious", "adverse-event", "26 of 68 patients had a serious adverse event during the zanubrutinib study.", magSafety);
magnolia("interrupt", "adverse-event", "20 of 68 patients interrupted zanubrutinib because of adverse events.", magSafety);
magnolia("stop", "treatment-discontinuation", "4 of 68 patients stopped zanubrutinib permanently after adverse events.", magStop);
magnolia("ae", "adverse-event", "65 of 68 patients had an adverse event during the zanubrutinib study.", magSafety);
magnolia("ae-severe", "adverse-event", "27 of 68 patients had an adverse event of grade 3 or higher during the zanubrutinib study.", magSafety);
magnolia("diarrhoea", "adverse-event", "15 of 68 patients had diarrhoea during the zanubrutinib study.", magSafety);
magnolia("diarrhoea-severe", "adverse-event", "2 of 68 patients had diarrhoea of grade 3 or higher during the zanubrutinib study.", magSafety);
magnolia("bleeding", "adverse-event", "25 of 68 patients had bleeding during the zanubrutinib study.", magSafety);
magnolia("af", "adverse-event", "2 of 68 patients had atrial fibrillation or flutter during the zanubrutinib study.", magSafety);
magnolia("af-severe", "adverse-event", "1 of 68 patients had atrial fibrillation or flutter of grade 3 or higher during the zanubrutinib study.", magSafety);
magnolia("hypertension", "adverse-event", "2 of 68 patients had hypertension or prehypertension during the zanubrutinib study.", magSafety);
magnolia("hypertension-severe", "adverse-event", "1 of 68 patients had hypertension or prehypertension of grade 3 or higher during the zanubrutinib study.", magSafety);
magnolia("infections", "adverse-event", "31 of 68 patients had an infection during the zanubrutinib study.", magSafety);
magnolia("infections-severe", "adverse-event", "11 of 68 patients had an infection of grade 3 or higher during the zanubrutinib study.", magSafety);
magnolia("opportunistic", "adverse-event", "2 of 68 patients had an opportunistic infection during the zanubrutinib study.", magSafety);
magnolia("opportunistic-severe", "adverse-event", "1 of 68 patients had an opportunistic infection of grade 3 or higher during the zanubrutinib study.", magSafety);
magnolia("neutropenia", "adverse-event", "9 of 68 patients had neutropenia during the zanubrutinib study.", magSafety);
magnolia("neutropenia-severe", "adverse-event", "7 of 68 patients had neutropenia of grade 3 or higher during the zanubrutinib study.", magSafety);
magnolia("platelets", "adverse-event", "10 of 68 patients had thrombocytopenia during the zanubrutinib study.", magSafety);
magnolia("platelets-severe", "adverse-event", "3 of 68 patients had thrombocytopenia of grade 3 or higher during the zanubrutinib study.", magSafety);
magnolia("major", "adverse-event", "None of the 68 patients had major haemorrhage during the zanubrutinib study.", magZero);

const bruinResponse = "The primary efficacy cohort required measurable disease and excluded known central nervous system involvement. Response may be temporary.";
const bruinFollow = "Some patients went on to receive other treatment. This estimate applies to the selected primary efficacy cohort.";
const bruinStrata = "The subgroup was drawn from the primary efficacy cohort. Differences between subgroups cannot establish who benefits more from treatment.";
const bruinNaive = "This small group enrolled under earlier versions of the protocol. Prior treatment history was not randomly assigned.";
const bruinSafety = "Safety included patients with and without prior covalent BTK inhibition. The observation period may miss late events.";
const bruinStop = "The count includes events regardless of whether investigators attributed them to pirtobrutinib.";
bruin("cr", "complete-response", "Independent review found a complete response in 18 of 90 patients on pirtobrutinib after a covalent BTK inhibitor.", bruinResponse);
bruin("pr", "objective-response", "Independent review found a partial response in 34 of 90 patients on pirtobrutinib after a covalent BTK inhibitor.", bruinResponse);
bruin("pfs", "progression-free-survival", "Median time to progression or death from the first dose of pirtobrutinib was 7.4 months after prior covalent BTK inhibition.", bruinFollow);
bruin("os", "overall-survival", "Median overall survival on pirtobrutinib had not been reached in the primary efficacy cohort.", bruinFollow);
bruin("os-12", "overall-survival", "In the primary efficacy cohort, estimated survival 12 months after starting pirtobrutinib was 67.6%.", bruinFollow);
bruin("os-18", "overall-survival", "In the primary efficacy cohort, estimated survival 18 months after starting pirtobrutinib was 59.3%.", bruinFollow);
bruin("blastoid", "objective-response", "Among 8 patients with blastoid histology, 75% responded to pirtobrutinib.", bruinStrata, true);
bruin("pleomorphic", "objective-response", "Among 12 patients with pleomorphic histology, 50% responded to pirtobrutinib.", bruinStrata, true);
bruin("transplant", "objective-response", "Among 19 patients with a previous stem cell transplant, 57.9% responded to pirtobrutinib.", bruinStrata, true);
bruin("progression", "objective-response", "After progression on the prior covalent BTK inhibitor, 37 of 74 patients responded to pirtobrutinib.", bruinStrata, true);
bruin("progression-pfs", "progression-free-survival", "After progression on a covalent BTK inhibitor, median time to progression or death on pirtobrutinib was 5.5 months.", bruinStrata, true);
bruin("progression-os", "overall-survival", "After progression on a covalent BTK inhibitor, median overall survival from starting pirtobrutinib was 23.4 months.", bruinStrata, true);
naive("naive", "objective-response", "Among 14 patients without prior covalent BTK inhibition, 85.7% responded to pirtobrutinib.", bruinNaive);
naive("naive-cr", "complete-response", "Among patients without prior covalent BTK inhibition, 5 of 14 had a complete response to pirtobrutinib.", bruinNaive);
naive("naive-pr", "objective-response", "Among patients without prior covalent BTK inhibition, 7 of 14 had a partial response to pirtobrutinib.", bruinNaive);
treated("fatigue", "adverse-event", "49 of 164 patients had fatigue during the pirtobrutinib study.", bruinSafety);
treated("diarrhoea", "adverse-event", "35 of 164 patients had diarrhoea during the pirtobrutinib study.", bruinSafety);
treated("dyspnoea", "adverse-event", "27 of 164 patients had shortness of breath during the pirtobrutinib study.", bruinSafety);
treated("infection", "adverse-event", "28 of 164 patients had an infection of grade 3 or higher during the pirtobrutinib study.", bruinSafety);
treated("haemorrhage", "adverse-event", "6 of 164 patients had haemorrhage of grade 3 or higher during the pirtobrutinib study.", bruinSafety);
treated("neutropenia", "adverse-event", "14 of 164 patients had grade 3 or higher neutropenia attributed to pirtobrutinib.", bruinSafety);
treated("af", "adverse-event", "6 of 164 patients had atrial fibrillation or flutter during the pirtobrutinib study.", bruinSafety);
treated("pneumonia", "adverse-event", "17 of 164 patients had pneumonia during the pirtobrutinib study.", bruinSafety);
treated("interrupt", "adverse-event", "42 of 164 patients had a dose interruption due to adverse events during the pirtobrutinib study.", bruinSafety);
treated("reduce", "adverse-event", "8 of 164 patients had a dose reduction due to adverse events during the pirtobrutinib study.", bruinSafety);
treated("stop", "treatment-discontinuation", "15 of 164 patients stopped pirtobrutinib permanently after treatment-emergent adverse events.", bruinStop);
