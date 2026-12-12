import type { Cohort } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { claims } from "./claims";
import registry from "./cohorts.json";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

const cohorts: Cohort[] = registry;
export const biliaryTractTreatment = { bindings, claims, cohorts, decisions, defeaters, inputs, consumers: [] };
