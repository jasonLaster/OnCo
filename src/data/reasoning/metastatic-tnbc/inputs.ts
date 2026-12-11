import type { ModelInputInput } from "@/lib/reasoning/argument";

const input = (id: string, label: string, ...values: number[]): ModelInputInput => ({
  id: `mtnbc-plan-${id}`, use: "metastatic-tnbc-sequencing-plan", label, values, basis: "claim", claim: `mtnbc-${id}`,
});

export const inputs = [
  input("keynote-pfs", "KEYNOTE-355 CPS ≥10, progression or death HR", 0.65),
  input("keynote-os", "KEYNOTE-355 CPS ≥10, death HR", 0.73),
  input("ascent-04-pfs", "ASCENT-04 with pembrolizumab in both arms, progression or death HR", 0.65),
  input("ascent-03-pfs", "ASCENT-03 without checkpoint inhibition, progression or death HR", 0.62),
  input("tropion-pfs", "TROPION-Breast02 progression or death HR", 0.57),
  input("tropion-os", "TROPION-Breast02 death HR", 0.79),
  input("olympiad-pfs", "OlympiAD overall progression or death HR", 0.58),
  input("olympiad-os", "OlympiAD extended overall death HR", 0.89),
  input("embraca-pfs", "EMBRACA overall progression or death HR", 0.54),
  input("embraca-os", "EMBRACA overall death HR", 0.848),
  input("ascent-pfs", "ASCENT without brain metastases, progression or death HR", 0.41),
  input("ascent-os", "ASCENT without brain metastases, death HR", 0.48),
  input("db04-pfs", "DESTINY-Breast04 HR-negative exploratory investigator-assessed progression or death HR", 0.29),
  input("db04-os", "DESTINY-Breast04 HR-negative exploratory updated death HR", 0.58),
  input("adc-orders", "ADC-Low mixed receptor groups, median months without progression on second ADC (T-DXd, SG)", 3.1, 2.2),
  input("adc-sg-first", "ADC-Low triple-negative subgroup, median months without progression on T-DXd after SG", 3.2),
];
