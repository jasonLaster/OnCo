import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});

function observationalArticle(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  year: number,
): Pick<
  PaperInput,
  "kind" | "paperType" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links"
> {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper",
    paperType: "observational",
    year,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: journal, url: `https://doi.org/${doi}` },
      paperLink(pmid),
      { label: "Full text", url },
    ],
  };
}

export const papersWave90Pool696: PaperInput[] = [
  {
    ...observationalArticle(
      "40952741",
      "PMC12439053",
      "10.1001/jamanetworkopen.2025.31577",
      "JAMA Network Open",
      2025,
    ),
    id: "paper-mortimer-inspire-brca1-brca2-breast-jama-netw-open-2025",
    name: "Prevalence of BRCA1 and BRCA2 Variants in an Unselected Population of Women With Breast Cancer",
    authors: "Mortimer JE, Lindsey SS, Zukin E, et al.",
    studyRole: "primary-report",
    participants: 2401,
    cancers: ["tnbc", "breast-hr-positive", "breast-her2-positive"],
    targets: ["brca"],
    tldr: "In the City of Hope INSPIRE unselected germline testing cohort of 2,401 women with breast cancer (stages 0 to IV; 30.7% Hispanic), 4.8% carried a pathogenic or likely pathogenic (P/LP) BRCA1 or BRCA2 variant (8.1% in African American or Black women, 4.8% in White women, 4.4% in Asian women), and Hispanic women were more likely than non-Hispanic women to carry BRCA1 variants (3.0% vs 1.6%; OR 1.87).",
    summary:
      "Mortimer and colleagues reported a planned interim analysis of the City of Hope INSPIRE biorepository cohort (Duarte and Upland, California; July 2020 to October 2023), in which 2,401 women with breast cancer of any stage (0 to IV; median age 54 years, range 18 to 93 years) opted in to no-cost germline testing of 155 cancer genes regardless of age or guideline criteria.\n\nOverall, 116 of 2,401 women (4.8%) carried a pathogenic or likely pathogenic (P/LP) variant in either BRCA1 (52 of 2,401; 2.2%) or BRCA2 (65 of 2,401; 2.7%), including one Hispanic woman who carried both variants. By self-reported race, P/LP BRCA1 or BRCA2 prevalence was 8.1% (11 of 136) in African American or Black women, 6.7% (1 of 15) in American Indian or Alaska Native women, 4.8% (80 of 1,666) in White women, 4.7% (4 of 86) in women reporting other race, 4.4% (16 of 365) in Asian women, 3.2% (4 of 125) in women with unknown race, and 0% (0 of 8) in Native Hawaiian or Other Pacific Islander women. Comparing African American or Black with White women gave an unadjusted odds ratio of 1.74 (95% CI, 0.91 to 3.36; P = 0.09), which crossed no effect. By self-reported ethnicity, overall BRCA1/2 prevalence was 5.0% (37 of 737) in Hispanic women and 4.7% (72 of 1,545) in non-Hispanic women, but Hispanic women were more likely to carry a BRCA1 variant (3.0% vs 1.6%; OR 1.87, 95% CI 1.04 to 3.34; Table 2 P = 0.03, Results and Abstract P = 0.02) and, among carriers, more likely to carry BRCA1 than BRCA2 (OR 2.58, 95% CI 1.16 to 5.88; P = 0.02), while BRCA2 prevalence did not differ significantly (2.2% vs 3.0%; OR 0.71, 95% CI 0.39 to 1.23; P = 0.24). Among the 116 carriers, 16 (13.7%) were aged 60 years or older.",
    findings: [
      "Across 2,401 unselected women with breast cancer (stages 0 to IV) in INSPIRE, 116 (4.8%) carried a P/LP germline variant in either BRCA1 (52; 2.2%) or BRCA2 (65; 2.7%), with one patient carrying both.",
      "By self-reported race, BRCA1 or BRCA2 P/LP prevalence was 8.1% (11 of 136) in African American or Black women and 4.8% (80 of 1,666) in White women (OR 1.74, 95% CI 0.91 to 3.36; P = 0.09, crossing no effect), 4.4% (16 of 365) in Asian women, 6.7% (1 of 15) in American Indian or Alaska Native women, 4.7% (4 of 86) in other race, 0% (0 of 8) in Native Hawaiian or Other Pacific Islander women, and 3.2% (4 of 125) in unknown race.",
      "Hispanic women (n = 737) had higher BRCA1 P/LP prevalence than non-Hispanic women (n = 1,545) (3.0% vs 1.6%; OR 1.87, 95% CI 1.04 to 3.34; Table 2 P = 0.03, Results P = 0.02) and higher odds of BRCA1 versus BRCA2 among carriers (57.9% vs 34.7% of variant counts; OR 2.58, 95% CI 1.16 to 5.88; P = 0.02), whereas BRCA2 prevalence was similar (2.2% vs 3.0%; OR 0.71, 95% CI 0.39 to 1.23; P = 0.24).",
      "Sixteen of the 116 BRCA1 or BRCA2 P/LP carriers (13.7%) were aged 60 years or older, and six recurrent variants previously reported in Hispanic families were observed in the cohort.",
    ],
    whatItMeans:
      "Offering universal germline BRCA1 and BRCA2 testing regardless of age or guideline criteria identifies clinically actionable variants across racial and ethnic groups, including in older women and underrepresented populations who have historically faced lower testing rates.",
    caveats: [
      "Single-institution observational biorepository cohort (City of Hope Duarte and Upland, California) enriched for Hispanic women; opt-in enrolment is subject to selection bias.",
      "Planned interim analysis reporting only BRCA1 and BRCA2 from a 155-gene panel, without clinical follow-up on how variant results changed treatment decisions or cascade testing.",
      "Minor internal reporting inconsistencies appear in the published paper: Table 2 prints P = 0.03 for Hispanic versus non-Hispanic BRCA1 prevalence while the Abstract and Results print P = 0.02; Table 4 prints 123 (91.9%) African American or Black VUS/negative women versus 125 (91.9%) of 136 in Table 1; the Discussion prints 747 Hispanic women versus 737 in Table 1 and Results; and the Abstract and Discussion phrase 16 of 116 (13.7%) as among women aged 60 years or older although 116 is the total carrier count in Table 1.",
    ],
  },
];
