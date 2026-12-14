import batch from "../paper-results-fulltext-pool290-breast-genetics-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC6093350 JATS SHA-256 e2332292e7039ed8fa2c1dfd8833554cabe7f964d9918494706213e525d903d7
// djy106_supp.pdf SHA-256 763d9b6e733627cd5f25a174272816c4194ba3836ee87163fbfef09903da42f0
// PMC6161833 JATS SHA-256 5fcd329a6aa3b897dcb75ba5e6bbe1be07d61bfb6c7696551f90d468e0796a75
// PMC6161833 article.pdf SHA-256 25ba4a600206fb20b33451e72513ea1c36aaf8db182639fb53f0e37d6dd418d0
// PMC6161833 Tables 1 and 2 are images in the XML and were not quoted. Both were checked against the PDF text
// layer and saved in research/paper-archive/review/30130155.json. Table 2 prints five TP53 cases, as the abstract
// does; the Results print four. It also prints 0.3% for four BRCA2 controls of 997. Neither is resolved here.
// Both reports study inherited susceptibility. Neither compares treatment
// options or measures a change in outcomes from offering genetic testing.
export const pool290 = definePool({
  pool: 290, results: batch, additions: {}, readings: [],
});
