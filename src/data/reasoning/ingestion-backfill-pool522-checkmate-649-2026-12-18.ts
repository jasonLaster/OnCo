import batch from "../paper-results-fulltext-pool522-checkmate-649-2026-12-18.json";
import { arms } from "./gastric-gej-treatment/bindings";
import { cpsFive, cpsOne, negative } from "./gastric-gej-treatment/situations";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";

const cm = { ...arms.cm, slice: "gastric-gej-treatment", comparatorKind: "active" } as const;
const designs = {
  all: { ...cm, population: negative },
  one: { ...cm, population: cpsOne },
  five: { ...cm, population: cpsFive },
} satisfies Record<string, PoolDesign>;

const pooled = "The analysis pools stomach, junction and oesophageal cancers. The score groups overlap and cannot show whether the treatment effect differs between groups.";
const weighted = "This post hoc analysis gives half weight to time with severe side effects and to time after progression. Individual preferences may differ.";
const limits = {
  main: weighted + " " + pooled,
  relative: weighted + " The percentage uses mean survival with chemotherapy alone as the denominator.",
  eq: "This exploratory calculation uses separate weights for each arm from a UK health questionnaire. Both the weights and survival time affect the estimate. " + pooled,
  sensitivity: "This post hoc sensitivity analysis also counts persistent moderate side effects. It still excludes side effects after progression. " + pooled,
  twist: "The researchers subtracted time with severe treatment side effects from time before progression. Milder symptoms could still occur. " + pooled,
  tox: "This post hoc analysis counts time with severe treatment side effects before progression only. Side effects may persist beyond progression. " + pooled,
  os: "This report summarises survival at an earlier cut than the published five-year update. It gives no starting point for the survival clock. " + pooled,
  pfs: "Central review assessed progression. Time before progression or death cannot tell us how people felt. The report gives no starting point for this clock. " + pooled,
  safety: "The paper gives percentages without arm denominators or a detailed reporting window. " + pooled,
};

// Keep the post-progression partitions and the MSI-high intersections at paper level.
// There is no partition endpoint or exact MSI-high situation. Table 1 also has a
// conflicting mean survival contrast for CPS ≥1. The arm means remain searchable.
export const pool522 = definePool({
  pool: 522, results: batch, prefix: "40632415-", designs, limits,
  rules: {
    kind: (r, c) => r.endpointType === "safety" ? "safety"
      : r.subgroup || r.analysis === "post-hoc" || r.analysis === "exploratory" ? "rate" : DEFAULT_RULES.kind(r, c),
  },
  additions: {
    "gastric-gej-treatment": {
      cohorts: [
        { id: "p522-msi-all", trial: "checkmate-649", containedIn: "gge-cm", description: "CheckMate 649, high microsatellite instability in the chemotherapy comparison" },
        { id: "p522-msi-one", trial: "checkmate-649", containedIn: ["p522-msi-all", "gge-cm-one"], description: "CheckMate 649, high microsatellite instability and PD-L1 CPS ≥1" },
        { id: "p522-msi-five", trial: "checkmate-649", containedIn: ["p522-msi-one", "gge-cm-high"], description: "CheckMate 649, high microsatellite instability and PD-L1 CPS ≥5" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  readings: [
    ["all-tox", "all", "adverse-event", "tox", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy increased mean time with severe treatment side effects before progression by 0.8 months (95% CI 0.5 to 1.2)."],
    ["all-twist", "all", "quality-of-life", "twist", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy increased mean time before progression without severe treatment side effects by 2.6 months (95% CI 0.9 to 4.4)."],
    ["all-qtwist", "all", "quality-of-life", "main", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 3.4 months (95% CI 1.8 to 5.1)."],
    ["all-mean-os", "all", "overall-survival", "os", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy increased mean overall survival by 4.2 months (95% CI 2.5 to 6.0)."],
    ["all-mean-pfs", "all", "progression-free-survival", "pfs", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy increased mean progression-free survival by 3.4 months (95% CI 1.8 to 5.3)."],
    ["all-eq", "all", "quality-of-life", "eq", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 3.8 months using UK questionnaire weights (95% CI 2.5 to 5.3)."],
    ["all-eq-relative", "all", "quality-of-life", "eq", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 23.0% of mean survival with chemotherapy alone using UK questionnaire weights."],
    ["all-relative", "all", "quality-of-life", "relative", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 20.5% of mean survival with chemotherapy alone."],
    ["all-sensitivity", "all", "quality-of-life", "sensitivity", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 2.6 months when persistent moderate side effects were also counted."],
    ["all-sensitivity-relative", "all", "quality-of-life", "sensitivity", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 15.7% of mean survival with chemotherapy alone when persistent moderate side effects were also counted."],
    ["all-os", "all", "overall-survival", "os", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy gave a hazard ratio for death of 0.79 (95% CI 0.71 to 0.88)."],
    ["all-median-os", "all", "overall-survival", "os", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, median overall survival was 13.7 months with first-line nivolumab plus chemotherapy and 11.6 months with chemotherapy alone."],
    ["all-pfs", "all", "progression-free-survival", "pfs", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, adding nivolumab to first-line chemotherapy gave a hazard ratio for progression or death of 0.8 (95% CI 0.71 to 0.89)."],
    ["all-median-pfs", "all", "progression-free-survival", "pfs", "In CheckMate 649, among 1,581 people with advanced gastric, junction or oesophageal adenocarcinoma, median progression-free survival was 7.7 months with first-line nivolumab plus chemotherapy and 6.9 months with chemotherapy alone."],
    ["one-tox", "one", "adverse-event", "tox", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy increased mean time with severe treatment side effects before progression by 0.9 months (95% CI 0.4 to 1.3)."],
    ["one-twist", "one", "quality-of-life", "twist", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy increased mean time before progression without severe treatment side effects by 3.2 months (95% CI 1.3 to 5.3)."],
    ["one-qtwist", "one", "quality-of-life", "main", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 4.2 months (95% CI 2.4 to 6.1)."],
    ["one-mean-pfs", "one", "progression-free-survival", "pfs", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy increased mean progression-free survival by 4.1 months (95% CI 2.1 to 6.2)."],
    ["one-eq", "one", "quality-of-life", "eq", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 4.6 months using UK questionnaire weights (95% CI 3.0 to 6.2)."],
    ["one-eq-relative", "one", "quality-of-life", "eq", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 28.4% of mean survival with chemotherapy alone using UK questionnaire weights."],
    ["one-relative", "one", "quality-of-life", "relative", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 26.1% of mean survival with chemotherapy alone."],
    ["one-sensitivity", "one", "quality-of-life", "sensitivity", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 3.3 months when persistent moderate side effects were also counted."],
    ["one-sensitivity-relative", "one", "quality-of-life", "sensitivity", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 20.3% of mean survival with chemotherapy alone when persistent moderate side effects were also counted."],
    ["one-os", "one", "overall-survival", "os", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy gave a hazard ratio for death of 0.75 (95% CI 0.67 to 0.85)."],
    ["one-median-os", "one", "overall-survival", "os", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, median overall survival was 13.8 months with first-line nivolumab plus chemotherapy and 11.4 months with chemotherapy alone."],
    ["one-pfs", "one", "progression-free-survival", "pfs", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, adding nivolumab to first-line chemotherapy gave a hazard ratio for progression or death of 0.77 (95% CI 0.68 to 0.88)."],
    ["one-median-pfs", "one", "progression-free-survival", "pfs", "In CheckMate 649, among 1,297 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 1, median progression-free survival was 7.5 months with first-line nivolumab plus chemotherapy and 6.9 months with chemotherapy alone."],
    ["five-tox", "five", "adverse-event", "tox", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy increased mean time with severe treatment side effects before progression by 0.8 months (95% CI 0.4 to 1.4)."],
    ["five-twist", "five", "quality-of-life", "twist", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy increased mean time before progression without severe treatment side effects by 4.2 months (95% CI 1.7 to 6.6)."],
    ["five-qtwist", "five", "quality-of-life", "main", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 5.4 months (95% CI 3.0 to 7.7)."],
    ["five-mean-os", "five", "overall-survival", "os", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy increased mean overall survival by 6.6 months (95% CI 4.0 to 8.9)."],
    ["five-mean-pfs", "five", "progression-free-survival", "pfs", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy increased mean progression-free survival by 5.0 months (95% CI 2.4 to 7.6)."],
    ["five-eq", "five", "quality-of-life", "eq", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 6.1 months using UK questionnaire weights (95% CI 4.0 to 7.9)."],
    ["five-eq-relative", "five", "quality-of-life", "eq", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 37.6% of mean survival with chemotherapy alone using UK questionnaire weights."],
    ["five-relative", "five", "quality-of-life", "relative", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 33.4% of mean survival with chemotherapy alone."],
    ["five-sensitivity", "five", "quality-of-life", "sensitivity", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 4.3 months when persistent moderate side effects were also counted."],
    ["five-sensitivity-relative", "five", "quality-of-life", "sensitivity", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy gave an estimated gain in quality-adjusted survival of 26.4% of mean survival with chemotherapy alone when persistent moderate side effects were also counted."],
    ["five-os", "five", "overall-survival", "os", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy gave a hazard ratio for death of 0.7 (95% CI 0.61 to 0.81)."],
    ["five-median-os", "five", "overall-survival", "os", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, median overall survival was 14.4 months with first-line nivolumab plus chemotherapy and 11.1 months with chemotherapy alone."],
    ["five-pfs", "five", "progression-free-survival", "pfs", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, adding nivolumab to first-line chemotherapy gave a hazard ratio for progression or death of 0.71 (95% CI 0.61 to 0.82)."],
    ["five-median-pfs", "five", "progression-free-survival", "pfs", "In CheckMate 649, among 955 people with advanced gastric, junction or oesophageal adenocarcinoma and PD-L1 CPS of at least 5, median progression-free survival was 8.3 months with first-line nivolumab plus chemotherapy and 6.1 months with chemotherapy alone."],
    ["safety-severe", "all", "adverse-event", "safety", "In CheckMate 649 for advanced gastric, junction or oesophageal adenocarcinoma, grade 3 or 4 treatment-related side effects affected 60% with first-line nivolumab plus chemotherapy and 45% with chemotherapy alone."],
  ],
});
