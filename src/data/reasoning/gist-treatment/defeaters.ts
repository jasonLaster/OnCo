import type { Defeater } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function limit(key: string, target: string, statement: string, basis: Defeater["basis"], status: "open" | "residual" = "residual"): Defeater {
  return { id: id(key), kind: "undercutting", status, target: { claim: id(target) }, statement, basis };
}
const quote = (label: string, url: string, text: string) => ({ quote: { label, url, text, checkedOn: "2026-12-12" } });
const abstract = (pmid: string, label: string, text: string) => quote(label, "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/", text);
const meta = "https://pmc.ncbi.nlm.nih.gov/articles/PMC2834472/";
const poster = "https://www.deciphera.com/sites/default/files/publication-files/ESMO%202021%20INVICTUS%20Update%20Poster_FINAL.pdf";

export const defeaters: Defeater[] = [
  limit("z9001-risk", "z9001-rfs", "Entry depended on tumour size and KIT staining. This trial included people at differing risks of recurrence.",
    abstract("19303137", "ACOSOG Z9001 eligibility", "Eligible patients had complete gross resection of a primary gastrointestinal stromal tumour at least 3 cm in size and positive for the KIT protein by immunohistochemistry.")),
  limit("ssg-resistance", "ssg-os", "Do not extrapolate the overall survival result to imatinib-resistant PDGFRA D842V or KIT/PDGFRA wild-type disease.",
    { claim: id("adjuvant-resistance") }),
  limit("ssg-duration", "ssg-os", "The comparison with a shorter course leaves open the survival effect of continuing beyond three years.",
    { claim: id("imadgist-os") }),
  limit("extension-selection", "imadgist-dfs", "People were randomised only after tolerating three years. A survival advantage remained unproven.",
    abstract("39241959", "IMADGIST interpretation", "Three additional years of adjuvant imatinib reduces the risk of relapse in patients who have received 3 years of adjuvant imatinib with an acceptable tolerance.")),
  limit("b2222-doses", "b2222-response", "Both groups received imatinib. The pooled response rate has no control group and cannot tell us which starting dose works better.",
    abstract("12181401", "B2222 randomisation", "A total of 147 patients were randomly assigned to receive 400 mg or 600 mg of imatinib daily."), "open"),
  limit("eortc-follow-up", "eortc-pfs", "The initial advantage in progression-free survival did not persist at longer follow-up.",
    quote("MetaGIST review of the first dose trial", meta, "which was no longer demonstrated with longer follow-up (median follow-up, 40 months; 657 observed events) and which did not translate into an OS improvement")),
  limit("meta-heterogeneity", "meta-exon9", "The subgroup effect was stronger in the European and Australasian trial. The pooled estimate reuses both trials.",
    quote("MetaGIST discussion", meta, "Those results were not consistent between trials and were essentially observed in the EU-AUS data")),
  limit("meta-survival", "meta-exon9", "The higher starting dose has no demonstrated survival advantage in this subgroup.",
    quote("MetaGIST survival analysis", meta, "For OS, none of the investigated cofactors showed any predictive value, and no significant advantage of high-dose therapy (P = .15, Wald test) was documented in patients with KIT exon 9 mutations")),
  limit("navigator-no-control", "navigator-response", "NAVIGATOR had no control group. Response alone cannot establish superiority over another drug.",
    { result: id("navigator-response") }, "open"),
  limit("navigator-prior", "navigator-response", "Most participants had already received a kinase inhibitor. The response rate pools different treatment histories.",
    abstract("33465704", "NAVIGATOR follow-up", "56 patients were included in the PDGFRA D842V population, 11 were TKI-naïve.")),
  limit("navigator-survival", "navigator-pfs", "Without a control group the study cannot measure how much avapritinib delayed progression.",
    { result: id("navigator-pfs") }, "open"),
  limit("voyager-selection", "voyager-pfs", "The later-line trial was molecularly unselected. Its overall result cannot settle the first-line D842V question.",
    abstract("34343033", "VOYAGER conclusion", "There was no significant difference in median PFS between avapritinib and regorafenib in patients with molecularly unselected, late-line GIST.")),
  limit("sunitinib-crossover", "sunitinib-os", "Most patients assigned placebo later received sunitinib, complicating the survival comparison.",
    abstract("22661587", "Final crossover analysis", "In total, 243 patients were randomized to receive sunitinib and 118 to placebo, 103 of whom crossed over to open-label sunitinib.")),
  limit("sunitinib-unblinding", "sunitinib-ttp", "The study was unblinded early and allowed crossover. Time to progression and survival answer different questions.",
    abstract("17046465", "Demetri and colleagues, interim analysis", "the trial was unblinded early when a planned interim analysis showed significantly longer time to tumour progression with sunitinib.")),
  limit("intrigue-testing", "intrigue-pfs", "The overall test was nominal after the KIT exon eleven comparison failed to show superiority.",
    quote("INTRIGUE statistical analysis", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9746771/",
      "Within each end point, the KIT exon 11 ITT population was tested before the overall ITT population. If a testing in the sequence failed to meet statistical significance, subsequent P values were considered nominal.")),
  limit("intrigue-confirmation", "intrigue-loop", "The blood subgroup finding is exploratory. INSIGHT is the prospective test of this hypothesis.",
    { claim: id("insight-pending") }, "open"),
  limit("intrigue-exon9-size", "intrigue-exon9", "The trial was designed to assess the exon eleven group. The smaller exon nine finding needs caution.",
    quote("INTRIGUE discussion", "https://pmc.ncbi.nlm.nih.gov/articles/PMC9746771/",
      "Limitations for this study include small sample sizes of additional mutational subgroups (KIT exon 9, KIT/PDGFRA WT, and other KIT/PDGFRA). The study was powered to investigate the KIT exon 11 population, and limited information was available for the other subgroups.")),
  limit("intrigue-selection", "intrigue-interaction", "Only some participants had detectable KIT mutations in blood. The observed pattern needs prospective confirmation.",
    abstract("38182785", "INTRIGUE blood analysis", "ctDNA was detected in 280/362 (77%) samples with KIT mutations in 213/362 patients (59%).")),
  limit("grid-crossover", "grid-os", "Most people assigned placebo switched to regorafenib after progression.",
    abstract("23177515", "GRID crossover", "After progression, 56 patients (85%) assigned placebo crossed over to regorafenib.")),
  limit("invictus-testing", "invictus-os", "An earlier test in the planned sequence failed. The survival comparison is descriptive and crossover was allowed.",
    quote("INVICTUS figure two", "https://pmc.ncbi.nlm.nih.gov/articles/PMC8383051/",
      "Owing to the hierarchical testing procedures of the endpoints, overall survival endpoint could not be formally tested because the objective response rate was not statistically significant.")),
  // The meeting update has no separate indexed paper. Keep its later estimates on the poster, off the primary result.
  limit("invictus-update", "invictus-os", "Longer follow-up changed the survival medians. The conference update does not remove the testing limitation.",
    quote("INVICTUS long-term update, ESMO 2021, abstract 1540P", poster,
      "mOS was 18.2 months with ripretinib vs 6.3 months with placebo (hazard ratio 0.41, 95% CI 0.26‒0.65; Figure 6)")),
  limit("invictus-safety-update", "invictus-ae", "The meeting update described few additional events leading to dose changes or death.",
    quote("INVICTUS long-term update, ESMO 2021, abstract 1540P", poster,
      "With 19 months of additional follow-up after the primary analysis, the increase in TEAEs (Table 4) and the number of new TEAEs leading to dose modification or death (Table 5) in patients were minimal")),
];
