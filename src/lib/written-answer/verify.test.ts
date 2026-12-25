import { describe, expect, it } from "vitest";
import { extractFigures, extractIdentifiers, splitParts } from "./extract";
import { createSourceReader, plainText, type FetchText } from "./sources";
import { flagged, verifyAnswer } from "./verify";

const paper = (pmid: string, title: string, abstractText: string, extra = {}) => ({ id: pmid, pmid, title, abstractText, pubYear: "2020", ...extra });
const PAPERS: Record<string, object> = {
  "11111111": paper("11111111", "Drug A in lung cancer: the ALPHA-1 trial", "Among 402 patients, median overall survival was 14.2 months with drug A and 10.1 months with placebo (hazard ratio, 0.64; 95% CI, 0.51 to 0.81). Severe diarrhea occurred in 23% of patients. NCT00000001."),
  "22222222": paper("22222222", "Drug B in breast cancer", "Progression-free survival was 7.5 months with drug B. Rash occurred in 41% of patients."),
  "33333333": paper("33333333", "A withdrawn study of drug A in lung cancer", "Response was 50%.", { pubTypeList: { pubType: ["Retracted Publication"] } }),
};
const study = { protocolSection: { identificationModule: { briefTitle: "ALPHA-1: drug A for lung cancer" }, statusModule: { overallStatus: "COMPLETED" } } };
const fetchText: FetchText = async url => {
  const pmid = decodeURIComponent(url).match(/EXT_ID:(\d+)/)?.[1];
  if (pmid === "99999998") return { status: 503, body: "" };
  if (pmid) return { status: 200, body: JSON.stringify({ resultList: { result: PAPERS[pmid] ? [PAPERS[pmid]] : [] } }) };
  if (url.includes("NCT00000001")) return { status: 200, body: JSON.stringify(study) };
  return { status: 404, body: "" };
};
const check = (answer: string, chartText?: string) => verifyAnswer(answer, createSourceReader(fetchText), { chartText });
const statuses = async (answer: string, chartText?: string) => Object.fromEntries((await check(answer, chartText)).findings.map(f => [f.text, f.status]));

describe("written answer: reading the answer", () => {
  it("splits the four parts and reports a missing one", () => {
    const text = "## What decides it\nA\n## What the evidence shows and does not show\nB\n## What to do this week\nC";
    expect(splitParts(text)).toEqual({ parts: { decides: "A", evidence: "B", week: "C", ask: "" }, missing: ["ask"] });
  });
  it("finds each identifier once, and a link that opens another paper", () => {
    const ids = extractIdentifiers("[PMID 11111111](https://pubmed.ncbi.nlm.nih.gov/22222222/) and NCT00000001, again NCT00000001; PMC7654321; https://doi.org/10.1056/abc.");
    expect(ids.map(i => i.id)).toEqual(["PMID:11111111", "PMID:22222222", "NCT00000001", "PMC7654321", "DOI:10.1056/abc"]);
    expect(ids[0]!.linkTarget).toBe("PMID:22222222");
  });
  it("reads the second number of a pair whole, and does not take side effects for a lab marker", () => {
    const texts = (s: string) => extractFigures(s).map(f => f.text);
    expect(texts("Severe side effects 24%, progression 31% (PMID 11111111).")).toEqual(["24%", "31%"]);
    expect(texts("For EF below 50% or ER 10% (PMID 11111111).")).toEqual([]);
    expect(texts("Severe effects: 58.4% versus 27.9% (PMID 11111111).")).toEqual(["58.4%", "27.9%"]);
    expect(texts("It lasted 5.4 months versus 2.1 months (PMID 11111111).")).toEqual(["5.4 months", "2.1 months"]);
    expect(texts("Alive: 72% versus 58 (PMID 11111111).")).toEqual(["72% versus 58"]);
  });
  it("keeps the text between two comparison signs, and drops real tags", () => {
    expect(plainText("lower (81.2%, p<0.001) but 58.4% vs. 27.9%, age (75 vs >80)<h4>Conclusion</h4>Done<!-- x -->")).toBe("lower (81.2%, p<0.001) but 58.4% vs. 27.9%, age (75 vs >80) Conclusion Done");
  });
  it("leaves out the patient's own numbers, schedules and marker cut-offs", () => {
    const figures = extractFigures("Your LVEF is 48%. PD-L1 of 50% or more. Take it for 6 months. Response was 48% (PMID 11111111).", "LVEF 55%");
    expect(figures.map(f => f.text)).toEqual(["48%"]);
    expect(extractFigures("The scan showed 30% blockage.", "30% blockage")).toEqual([]);
  });
});

describe("written answer: checking it against the record", () => {
  it("confirms printed figures, rounding and simple arithmetic", async () => {
    expect(await statuses("In lung cancer, people lived a median of 14 months versus 10 months (HR 0.64, 95% CI 0.51 to 0.81), a 36% lower risk of death (PMID 11111111). About 77 in 100 did not have severe diarrhea (PMID 11111111).")).toEqual({
      "PMID 11111111": "verified", "14 months": "verified", "10 months": "verified", "HR 0.64": "verified", "95% CI 0.51 to 0.81": "verified", "36%": "derived", "77 in 100": "derived",
    });
  });
  it("flags a number the study does not print, and one from the other study", async () => {
    const r = await statuses("In lung cancer, drug A caused severe diarrhea in 37% (PMID 11111111).\n\nIn breast cancer, drug B caused diarrhea in 23% (PMID 22222222).");
    expect(r["37%"]).toBe("unverified");
    expect(r["23%"]).toBe("wrong-source");
  });
  it("reads the subject of a bullet from the lines above it", async () => {
    const r = await statuses("## What the evidence shows and does not show\n**Drug B for breast cancer**\n- Severe side effects affected 23 in 100 (PMID 22222222).");
    expect(r["PMID 22222222"]).toBe("verified");
  });
  it("flags survival described with a figure for cancer control", async () => {
    expect((await statuses("People with breast cancer lived a median of 7.5 months (PMID 22222222)."))["7.5 months"]).toBe("mismatch");
  });
  it("flags identifiers that do not exist, do not match, were retracted or are no longer open", async () => {
    expect((await statuses("Drug A helps in lung cancer (PMID 12345678)."))["PMID 12345678"]).toBe("missing-record");
    expect((await statuses("Aspirin prevents bowel polyps in Lynch syndrome (PMID 22222222)."))["PMID 22222222"]).toBe("wrong-study");
    expect((await statuses("Drug A shrinks lung cancer (PMID 33333333)."))["PMID 33333333"]).toBe("retracted");
    expect((await statuses("ALPHA-1 in lung cancer is recruiting now (NCT00000001)."))["NCT00000001"]).toBe("status-conflict");
  });
  it("says a failed lookup was not checked, never that it passed or was invented", async () => {
    const r = await check("Drug A helps in lung cancer, with median survival of 14 months (PMID 99999998).");
    expect(r.findings.map(f => f.status)).toEqual(["unreachable", "unreachable"]);
    expect(r.verdict).toBe("flagged");
    expect(flagged(r)).toHaveLength(2);
  });
  it("flags a figure with no study to check it against", async () => {
    expect((await statuses("About 30% of people respond."))["30%"]).toBe("no-source");
  });
});
