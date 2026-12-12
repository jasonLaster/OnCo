import type { ModelInputInput } from "@/lib/reasoning/argument";
import { id } from "./cohorts";

function input(key: string, label: string, ...values: number[]): ModelInputInput {
  return { id: id("input-" + key), use: "bone-sarcoma-decision", label, values, basis: "claim", claim: id(key) };
}

export const inputs = [
  input("mapie-toxicity", "Grade 4 non-haematological toxicity with MAPIE and MAP (%)", 24, 12),
  input("mtp-os", "Six-year overall survival with and without mifamurtide across chemotherapy groups (%)", 78, 70),
  input("rego-control", "No progression at eight weeks on regorafenib in REGOBONE (%)", 65),
  input("sarc-pfs", "Median months alive without progression on regorafenib and placebo", 3.6, 1.7),
  input("cabo-osteo-orr", "Osteosarcoma response to cabozantinib in the single-arm cohort (%)", 12),
  input("cabo-ewing-orr", "Ewing sarcoma response to cabozantinib in the single-arm cohort (%)", 26),
  input("interval-efs", "Event-free survival with shorter and conventional VDC/IE intervals (%)", 73, 65),
  input("euro-efs", "Three-year event-free survival with VDC/IE and VIDE strategies across stages (%)", 67, 61),
  input("euro-fever", "Severe febrile neutropenia with VDC/IE and VIDE strategies (%)", 58, 74),
  input("vtc-os", "Five-year overall survival with and without topotecan-containing cycles (%)", 88, 86),
  input("high-risk-os", "Overall survival hazard ratio for high-dose treatment versus VAI in localised high-risk disease", 0.63),
  input("pulmonary-os", "Overall survival hazard ratio for high-dose treatment versus VAI with lung irradiation", 1),
];
