import batch from "../paper-results-fulltext-pool308-addis-promise-2026-12.json";
import { definePool } from "./ingestion-pool";

// PMC13219234 JATS b9d28eb2614767af63e1795d44314ec44110073ce50cf14344eef0a810b670f3
// PMC12925926 JATS 719ea845dcdc32d2571bbb97d7078bb5eefc9d41f05b6292df8cedeb72e67a80
// PMC12925926 mmc1.pdf 5825afb73a40b8014c5ff959d9c4b8b1103e4c4da1339ee7e3b0ce00751494f5
// Registry incidence and a case-control blood test study compare no treatment
// options. Keep both at paper level.
export const pool308 = definePool({
  pool: 308, results: batch, additions: {}, readings: [],
});
