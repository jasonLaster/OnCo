import type { Defeater } from "@/lib/reasoning/argument";
import { deaths, origin, progression } from "./claims";
import { egct } from "./cohorts";

function limit(id: string, issue: string, statement: string, basis: Defeater["basis"] = { result: egct(id) }): Defeater {
  return { id: egct(id) + "-" + issue, target: { claim: egct(id) }, status: "open",
    kind: issue === "no-control" ? "undermining" : "undercutting", basis, statement };
}

export const defeaters: Defeater[] = [
  limit("origin", "no-control", "The retrospective series had no control group. A scar cannot by itself prove where the cancer began.", { quote: origin }),
  limit("progression", "no-control", "The groups had no randomised control. Differences in who received radiotherapy could influence the result, and the study did not isolate small retroperitoneal tumours.", { quote: progression }),
  limit("progression", "surrogate", "Time without progression cannot establish an overall survival benefit.", { quote: progression }),
  limit("vip-os", "population", "The trial enrolled men with advanced disease across primary sites. It cannot establish equivalent survival or the safest regimen before chest surgery."),
  limit("respiratory", "no-control", "This surgical series had no randomised control. The reported exposure groups cover only part of the cohort. Treatment selection and surgical care may explain part of the difference."),
  limit("blood", "no-control", "The historical cohort had no treatment control group. The association does not show that chemotherapy caused a blood cancer."),
  limit("salvage-os", "no-control", "This single-centre series had no conventional-dose control group and included later salvage treatment. It cannot show which first salvage treatment works better."),
  limit("salvage-harm", "no-control", "The series cannot compare treatment-related deaths between regimens.", { quote: deaths }),
];
