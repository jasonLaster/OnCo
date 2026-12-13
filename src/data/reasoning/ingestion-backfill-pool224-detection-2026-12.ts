import batch from "../paper-results-fulltext-pool224-detection-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC7509949  0a5c99b64506c022cfbd859a4db9be16656a48111c9992000442a4437d6a9273
// PMC5217262  cd4cba53a45759d95273d8153fd7b20869f65f949d368b1b258728fc3249d6a1

// Neither population maps to a treatment slice. DETECT-A measured detection and
// workup, including symptom-led diagnoses, without a mortality comparison. TOSCA
// describes specialist clinic records with different coverage for each feature.
// Its age and growth analyses use different counts for adult SEGA diagnoses.
export const pool224 = definePool({
  pool: 224, results: batch, additions: {}, readings: [],
});
