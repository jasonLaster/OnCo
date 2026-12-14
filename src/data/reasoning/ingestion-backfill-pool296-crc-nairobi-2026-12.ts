import batch from "../paper-results-fulltext-pool296-crc-nairobi-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC4850357 JATS 6b156e39c272cce03a4451b25afd337613052be26c40d17fd5ad535895b6fdb5
// mmc3.pdf 9c4ce4da47830e67a38e4b6562238f495f15dd8cca243f19def6cf82d932940d
// PMC5840871 JATS ea2af87e32e72555ab6f7aa79fd8cdaac1ca930c95d0fc3a91e25565dfa7227e
// Neither tumour characteristics in an observational series nor registry
// expenditure compares treatment options. Keep both at paper level.
export const pool296 = definePool({
  pool: 296, results: batch, additions: {}, readings: [],
});
