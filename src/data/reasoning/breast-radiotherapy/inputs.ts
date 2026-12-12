import type { ModelInputInput } from "@/lib/reasoning/argument";

function input(id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: "brt-input-" + id, use: "breast-radiotherapy-decision", label, values, basis: "claim", claim: "brt-" + id };
}

export const inputs: ModelInputInput[] = [
  input("boost-20y", "Twenty-year breast recurrence with and without boost (%)", 12, 16.4),
  input("fibrosis", "Twenty-year severe fibrosis with and without boost (%)", 5.2, 1.8),
  input("import", "Five-year breast relapse with integrated 48 Gy and sequential boost (%)", 2, 1.9),
  input("rtog", "Seven-year breast recurrence with concurrent and sequential boost (%)", 2.6, 2.2),
  input("fast-10y", "Ten-year breast recurrence after 26 and 40 Gy (%)", 2.1, 3.6),
  input("fast-late", "Ten-year tissue effects after 26, 27 and 40 Gy (%)", 14.4, 19.3, 13.1),
  input("start", "Ten-year locoregional relapse after 40 and 50 Gy (%)", 4.3, 5.5),
  input("hypog", "Three-year arm lymphoedema after 15 and 25 fractions (%)", 23.4, 22.2),
  input("pmrt", "Five-year locoregional recurrence after 43.5 and 50 Gy (%)", 8.3, 8.1),
  input("charm", "Two-year reconstruction complications after 16 and 25 fractions (%)", 12.3, 10.2),
  input("heart", "Relative increase in major coronary event rate per gray of mean heart dose (%)", 7.4),
  input("prime-local", "Ten-year local recurrence without and with irradiation (%)", 9.5, 0.9),
  input("prime-os", "Ten-year survival without and with irradiation (%)", 80.8, 80.7),
  input("lumina", "Five-year local recurrence on endocrine therapy alone (%)", 2.3),
  input("calgb", "Ten-year freedom from local or regional recurrence without and with irradiation (%)", 90, 98),
  input("europa", "Adjusted difference in global health status change at two years (points)", 6.39),
  input("pembro", "Grade 1 dermatitis with concurrent pembrolizumab and with radiation alone (%)", 83.3, 43.9),
];
