import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

// A planning model only. No rendered decision card uses this slice.
export const metastaticHrpos = { bindings, claims, cohorts, decisions, defeaters, inputs, consumers: [] };
