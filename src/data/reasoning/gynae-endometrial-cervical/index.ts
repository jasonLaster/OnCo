import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { bindings, claims, inputs } from "./evidence";

const cohorts: Cohort[] = registry;
export const gynaeEndometrialCervical = { bindings, claims, cohorts, decisions, defeaters, inputs, consumers: [] };
