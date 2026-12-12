import type { Defeater } from "@/lib/reasoning/argument";
import { quote } from "./claims";
import { net } from "./cohorts";

function limitation(id: string, claim: string, basis: Defeater["basis"], statement: string, status: Defeater["status"] = "residual"): Defeater {
  return { id: net(id), kind: "undercutting", status, target: { claim: net(claim) }, basis, statement };
}

const result = (id: string) => ({ result: net(id) });
const pubmed = (pmid: string) => "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/";

export const defeaters: Defeater[] = [
  limitation("clarinet-entry-tempo", "clarinet-pfs", { quote: quote("CLARINET abstract", pubmed("25014687"),
    "Most patients (96%) had no tumor progression in the 3 to 6 months before randomization") },
  "Most people entered the trial with stable disease. The benefit estimate is most informative for tumours with a similar pace."),
  limitation("promid-population", "promid-ttp", { quote: {
    label: "PROMID primary abstract", url: pubmed("19704057"), checkedOn: "2026-12-12",
    text: "The most favorable effect was observed in patients with low hepatic tumor load and resected primary tumor." } },
  "PROMID studied previously untreated, well-differentiated midgut tumours. The strongest effect was seen with little tumour in the liver and the primary removed. The size of benefit with extensive liver disease remains uncertain.", "open"),
  limitation("promid-crossover", "promid-os", { quote: quote("PROMID long-term survival abstract", pubmed("26731483"),
    "Upon disease progression, 38 out of 43 placebo patients (88.4%) received octreotide LAR.") },
  "Most people initially assigned placebo received octreotide after progression. The randomised survival result compares early treatment with that treatment strategy."),
  limitation("netter2-control", "netter2-pfs", { quote: quote("NETTER-2 trial abstract", pubmed("38851203"),
    "high-dose octreotide 60 mg LAR every 4 weeks (control group)") },
  "The trial compared radioligand therapy with high-dose octreotide, leaving its relative benefit against upfront chemotherapy or a targeted drug unresolved.", "open"),
  limitation("netter1-control", "netter1-pfs", { quote: {
    label: "NETTER-1 control arm", url: pubmed("28076709"), checkedOn: "2026-12-12",
    text: "octreotide LAR alone (113 patients) administered intramuscularly at a dose of 60 mg every 4 weeks (control group)." } },
  "The control group received high-dose octreotide alone. The trial leaves the benefit of lutetium dotatate compared with everolimus or chemotherapy unresolved.", "open"),
  limitation("netter1-crossover", "netter1-os", { quote: quote("UK lutetium dotatate product information", "https://www.medicines.org.uk/emc/product/12723/smpc",
    "36% of patients received subsequent radioligand therapy by the final OS cut‑off date") },
  "Some patients in the high-dose octreotide arm received radioligand therapy later. Crossover could have reduced the apparent survival difference."),
  limitation("netter1-late-marrow-follow-up", "netter1-mds", { quote: quote("NETTER-1 final abstract", pubmed("34793718"),
    "No new cases of myelodysplastic syndrome or acute myeloid leukaemia were reported during long-term follow-up.") },
  "The extended follow-up measured adverse events of special interest in the radioligand group. It gives a count in that group and leaves the long-term excess over octreotide uncertain."),
  limitation("cabinet-ep-prior", "cabinet-ep-pfs", { quote: quote("CABINET eligibility and protocol amendment",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC11821447/", "everolimus for lung NET") },
  "The trial required a qualifying prior therapy beyond somatostatin analogues. Lung tumours required prior everolimus. Other extrapancreatic tumours could qualify after everolimus or lutetium dotatate."),
  limitation("cabinet-p-prior", "cabinet-p-pfs", { quote: quote("CABINET eligibility and protocol amendment",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC11821447/", "Lu-177 dotatate, everolimus or sunitinib for pNET.") },
  "The pancreatic cohort required prior lutetium dotatate, everolimus or sunitinib. A somatostatin analogue alone was insufficient."),
  limitation("radiant3-crossover", "radiant3-os", { quote: quote("RADIANT-3 final abstract", pubmed("27621394"),
    "including 172 patients (85%) randomly assigned initially to the placebo arm.") },
  "Most people whose initial treatment was placebo later received everolimus. Crossover could have reduced the apparent survival difference."),
  limitation("radiant4-pooled-sites", "radiant4-pfs", result("radiant4-pfs"),
    "The main estimate pools gastrointestinal and lung tumours. It cannot establish the size of benefit for an individual primary site."),
  limitation("cabinet-ep-crossover", "cabinet-ep-os", { quote: quote("CABINET extrapancreatic survival analysis", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11821447/",
    "including 20 (33%) who crossed over to open-label cabozantinib on protocol") },
  "Survival follow-up was immature, and some placebo recipients later received cabozantinib."),
  limitation("cabinet-p-crossover", "cabinet-p-os", { quote: quote("CABINET pancreatic survival analysis", "https://pmc.ncbi.nlm.nih.gov/articles/PMC11821447/",
    "including 12 (41%) who crossed over to open-label cabozantinib on protocol") },
  "Survival follow-up was immature, and some placebo recipients later received cabozantinib."),
  limitation("sun-early-stop", "sun-investigator-pfs", { quote: quote("Sunitinib phase three abstract", pubmed("21306237"),
    "The study was discontinued early") },
  "The trial stopped early. The blinded scan review used the same trial population and does not independently replicate the effect."),
  limitation("sun-crossover", "sun-os", { quote: quote("Sunitinib extended follow-up abstract", pubmed("27836885"),
    "with 69% of placebo patients having crossed over to sunitinib.") },
  "Most people whose initial treatment was placebo later received sunitinib, which complicates interpretation of overall survival."),
  limitation("compete-different-ligand", "compete-pfs", result("compete-pfs"),
    "The result is specific to edotreotide and a pooled gastroenteropancreatic population. It leaves the relative benefit of dotatate versus everolimus in pancreatic tumours unresolved."),
  limitation("oclurandom-design", "oclurandom-dotatate-pfs", { quote: quote("OCLURANDOM published abstract", pubmed("42225102"),
    "OCLURANDOM is a randomised, open-label, non-comparative, phase 2 trial") },
  "Sunitinib served as an internal control in a trial designed to assess activity. The observed difference does not establish formal superiority or an optimal treatment sequence.", "open"),
  limitation("oclurandom-late-leukaemia", "oclurandom-dotatate-high-grade", { quote: quote("OCLURANDOM published abstract", pubmed("42225102"),
    "One treatment-related death (acute leukaemia) occurred in the [177Lu]Lu-dota-tate group.") },
  "Acute leukaemia was a late treatment-related death in the dotatate group. The trial is too small to estimate the long-term risk precisely."),
];
