import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";
import { mdsClaims } from "./mds";

// The compiled questions concern AML. Keep the MDS evidence on its own cancer populations.
export const amlMdsTreatment = { bindings, claims: [...claims, ...mdsClaims], cohorts, decisions, defeaters, inputs, consumers: [] };
