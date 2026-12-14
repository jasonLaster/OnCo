import batch from "../paper-results-fulltext-pool305.json";
import { definePool } from "./ingestion-pool";

// PMC4816642 JATS SHA-256 85ca29caed518edcbe9bdccc3f1631d6187384790c2bf4543dd70488cc4e8005
// PMC4155738 JATS SHA-256 d94e33acd60f2ebe63ff1b0b6836b7bdfd491870a5fab23295017a78259c9b29
// An uncontrolled series of ten people and a case series of four children. No slice covers vestibular
// schwannoma or radiation necrosis, so the results stay at paper level and no claim cites them.
export const pool305 = definePool({
  pool: 305, results: batch, additions: {}, readings: [],
});
