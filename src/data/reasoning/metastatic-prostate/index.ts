import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

// Planning model only. No existing decision-tool card consumes this slice.
export const metastaticProstate = { bindings, claims, cohorts, decisions, defeaters, inputs, consumers: [] };
