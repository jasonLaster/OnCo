import type { Cohort } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { claims } from "./claims";
import registry from "./cohorts.json";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

// JSON widens an envelope's `cns` to string; CohortSchema checks the enum when the graph is assembled.
const cohorts: Cohort[] = registry as Cohort[];
export const urothelialTreatment = { bindings, claims, cohorts, decisions, defeaters, inputs, consumers: [] };
