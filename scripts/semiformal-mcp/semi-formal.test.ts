import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkArgs, TOOLS } from "../../packages/convex-mirror/convex/lib/agentTools.js";
import { BOXED_TOPICS, boxedNotRead } from "../../packages/convex-mirror/convex/lib/boxed.js";
import { BOXED_WARNINGS } from "../../packages/convex-mirror/convex/lib/boxedWarnings.js";
import { chartFactCoverage } from "../../packages/convex-mirror/convex/lib/chartFacts.js";
import { drugsInText, expandRegimen } from "../../packages/convex-mirror/convex/lib/regimens.js";
import { SAFETY_GATES } from "../../packages/convex-mirror/convex/lib/safetyGates.js";
import { checkTrialFitAndSafety, citedIds, freshness, getClinicalDossier, verifyArgument } from "../../packages/convex-mirror/convex/lib/semiFormal.js";
import { render } from "./build-label-rules";
import { editionDb, readEdition } from "./edition-db";

const TODAY = "2026-12-25";
const trial = (id: string, name: string, nct: string, extra = {}) => ({ id, kind: "trial", name, nct, aka: [], entryRules: [], ...extra });
const paper = (pmid: string, name: string, year: number, trials: string[], extra = {}) => ({ id: "p" + pmid, kind: "paper", pmid, name, year, trials, ...extra });
const conflict = { text: "281 participants", location: "Table 2" };
const db = editionDb({
  entities: [
    trial("laura", "LAURA", "NCT03521154"), trial("flaura", "FLAURA", "NCT02296125"), trial("adaura", "ADAURA", "NCT02511106"), trial("aurelia", "AURELIA", "NCT00976911"),
    trial("cll13-gaia", "CLL13 / GAIA", "NCT02950051", { entryRules: [{ id: "r1", statedAs: "excluded", trust: "checked", source: { quote: "4. Detected del(17p) or TP53 mutation" } }] }),
    trial("cll14", "CLL14", "NCT02242942"), trial("chopin", "CHOPIN", "NCT04283890"), trial("polarix", "POLARIX", "NCT03274492"),
    paper("1000001", "Osimertinib after chemoradiotherapy", 2024, ["laura"]), paper("1000002", "FLAURA: first-line osimertinib", 2018, ["flaura"]),
    paper("1000003", "First-line venetoclax combinations", 2023, ["cll13-gaia"]), paper("1000004", "CLL14: one year of venetoclax", 2019, ["cll14", "cll13-gaia"]),
    paper("1000005", "CHOPIN: liver perfusion", 2026, ["chopin"]), paper("1000006", "Swapping vincristine (CHOP in combination)", 2022, ["polarix"]),
  ],
  paperResults: {
    "1000001": [{ id: "pfs", kind: "relative-effect", endpoint: "Progression-free survival", population: "All", estimate: 0.16, source: { text: "39.1 months versus 5.6 months, hazard ratio 0.16" } }],
    "1000004": [{ id: "c14", kind: "relative-effect", endpoint: "Progression-free survival", population: "All", sourceConflict: conflict, source: { text: "x" } }],
    "1000005": [{ id: "ch", kind: "landmark-rate", endpoint: "Progression-free survival", population: "All", source: { text: "54·7% versus 15·8%" } }],
    "1000006": [{ id: "px", kind: "relative-effect", endpoint: "Disease-free survival", population: "All", sourceConflict: conflict, source: { text: "x" } }],
  },
  graph: { slices: [] },
});
const dossier = (args: object, on = db) => getClinicalDossier(on, args, TODAY);
const verify = (args: object, on = db) => verifyArgument(on, { regimen: ["osimertinib"], patient_factors: [], key_chart_facts: ["ECOG 1"], draft_answer: "Draft.", ...args }, TODAY);
const gates = (rows: { gate: string }[]) => rows.map(r => r.gate);

describe("trial identity", () => {
  it("LAURA never brings in FLAURA, ADAURA or AURELIA", async () => {
    const d = await dossier({ trial: "LAURA" });
    expect(d.trials.map((t: { id: string }) => t.id)).toEqual(["laura"]);
    expect(d.reports.map((r: { pmid: string }) => r.pmid)).toEqual(["1000001"]);
  });
  it("CLL13 quarantines a CLL14 report linked to both trials, with its conflicts", async () => {
    const d = await dossier({ trial: "CLL13 (GAIA) trial" });
    expect(d.trials.map((t: { id: string }) => t.id)).toEqual(["cll13-gaia"]);
    expect(d.reports.map((r: { pmid: string }) => r.pmid)).toEqual(["1000003"]);
    expect(d.sourceConflicts).toEqual([]);
    expect(d.linkedButDifferentTrial).toEqual([{ pmid: "1000004", title: "CLL14: one year of venetoclax" }]);
  });
  it("CHOPIN, with or without its PMID, never returns POLARIX conflicts", async () => {
    for (const args of [{ trial: "CHOPIN" }, { trial: "CHOPIN PMID 1000005" }, { trial: "CHOPIN uveal melanoma", pmid: "1000005" }]) {
      const d = await dossier(args);
      expect(d.reports.map((r: { pmid: string }) => r.pmid)).toEqual(["1000005"]);
      expect(d.sourceConflicts).toEqual([]);
    }
  });
  it("says a trial is not held instead of returning a lookalike", async () => {
    const d = await dossier({ trial: "AURA3" });
    expect(d.trials).toEqual([]);
    expect(d.trialNotFound).toContain("AURA3");
    expect(d.coverageWarning).toContain("not a negative finding");
  });
});

describe("coverage and age", () => {
  it("names the endpoints OnCo did not extract", async () => {
    const d = await dossier({ trial: "CHOPIN" });
    expect(d.coverage.endpointsNotExtracted).toContain("overall survival");
  });
  it("asks for a web check once the newest report is from an earlier year", () => {
    expect(freshness("X", [{ pmid: "1", year: 2024 }], TODAY).checkWebForUpdates).toBe(true);
    expect(freshness("X", [], TODAY).checkWebForUpdates).toBe(true);
    expect(freshness("X", [{ pmid: "1", year: 2026 }], TODAY).checkWebForUpdates).toBe(false);
  });
});

describe("regimen-wide safety", () => {
  it("finds fluorouracil and capecitabine inside regimen names", () => {
    for (const name of ["mFOLFIRINOX", "FOLFOX", "mFOLFOX6", "FOLFIRI", "FLOT", "NALIRIFOX", "5-FU"]) expect(drugsInText(name)).toContain("fluorouracil");
    for (const name of ["CAPOX", "XELOX", "Xeloda"]) expect(drugsInText(name)).toContain("capecitabine");
    expect(expandRegimen(["pola-R-CHP"]).drugs).toEqual(expect.arrayContaining(["polatuzumab-vedotin", "rituximab", "doxorubicin"]));
    expect(expandRegimen(["polatuzumab plus R-CHP"]).drugs).toEqual(expect.arrayContaining(["polatuzumab-vedotin", "rituximab", "doxorubicin"]));
    expect(expandRegimen(["EV + pembrolizumab"]).drugs).toEqual(expect.arrayContaining(["enfortumab-vedotin", "pembrolizumab"]));
    expect(expandRegimen(["EV plus pembro"]).drugs).toEqual(expect.arrayContaining(["enfortumab-vedotin", "pembrolizumab"]));
    expect(drugsInText("EVP")).toEqual(["enfortumab-vedotin", "pembrolizumab"]);
    expect(drugsInText("EV and pembrolizumab")).toContain("enfortumab-vedotin");
    expect(drugsInText("Pola + R-CHP")).toContain("polatuzumab-vedotin");
    expect(drugsInText("a history of veno-occlusive disease")).toEqual([]);
    expect(expandRegimen(["Ven-O"]).drugs).toEqual(expect.arrayContaining(["venetoclax", "obinutuzumab"]));
    expect(drugsInText("trastuzumab deruxtecan")).toEqual(["trastuzumab-deruxtecan"]);
    expect(expandRegimen(["mystery drug"]).unrecognised).toEqual(["mystery drug"]);
  });
  it("reports missing DPYD testing for FOLFIRINOX when the draft covers only MMR", async () => {
    const args = { regimen: ["mFOLFIRINOX", "dostarlimab"], draft_answer: "Wait for your MMR result before the first infusion." };
    const missing = (await verify(args)).omittedSafetyGates;
    const row = missing.find((g: { gate: string }) => g.gate === "dpyd-before-fluoropyrimidine");
    expect(row).toMatchObject({ drugs: ["fluorouracil"], label: [{ section: expect.stringContaining("section 2.1") }] });
    const fixed = await verify({ ...args, draft_answer: args.draft_answer + " Ask for DPYD testing too." });
    expect(gates(fixed.omittedSafetyGates)).not.toContain("dpyd-before-fluoropyrimidine");
    expect(fixed.addressedSafetyGates).toContain("dpyd-before-fluoropyrimidine");
  });
  it("catches a planned regimen the caller forgot to list, unless it is past treatment", async () => {
    const draft_answer = "FOLFIRINOX is booked for Monday. Wait for MMR.";
    expect(gates((await verify({ regimen: ["dostarlimab"], draft_answer })).omittedSafetyGates)).toContain("dpyd-before-fluoropyrimidine");
    expect(gates((await verify({ regimen: ["dostarlimab"], draft_answer, prior_drugs: ["FOLFIRINOX"] })).omittedSafetyGates)).not.toContain("dpyd-before-fluoropyrimidine");
  });
  it("covers ketoacidosis, arterial events, hepatitis B and ejection fraction", async () => {
    const missing = async (regimen: string[], patient_factors: string[] = []) => gates((await verify({ regimen, patient_factors, draft_answer: "Ask your team." })).omittedSafetyGates);
    expect(await missing(["capivasertib"], ["HbA1c 7.9%, type 2 diabetes"])).toEqual(expect.arrayContaining(["ketoacidosis-urgent", "glucose-before-start", "glucose-hold-threshold", "hba1c-trial-gap"]));
    expect(await missing(["alpelisib"], ["empagliflozin"])).toContain("ketoacidosis-urgent");
    expect(await missing(["ponatinib"], ["NSTEMI with stent 22 months ago"])).toEqual(expect.arrayContaining(["arterial-events-boxed", "ponatinib-arterial-occlusive-event"]));
    expect(await missing(["venetoclax plus obinutuzumab"])).toEqual(expect.arrayContaining(["hbv-screen", "tls-prophylaxis"]));
    expect(await missing(["Enhertu"], ["prior doxorubicin 240 mg/m2"])).toContain("lvef-baseline");
  });
  it("keeps label steps for everyone apart from the ones this chart triggers", async () => {
    const run = (regimen: string[], patient_factors: string[]) => checkTrialFitAndSafety(db, { regimen, patient_factors, trials: [] });
    const plain = await run(["lorlatinib", "alectinib"], ["two brain metastases", "baseline lipids normal", "no diabetes"]);
    expect(gates(plain.safetyChecks)).toEqual(["cns-effects"]);
    expect(gates(plain.routineLabelSteps)).toEqual(expect.arrayContaining(["lipids-baseline", "qt-ecg-baseline"]));
    expect(gates((await run(["lorlatinib"], ["LDL 190 on atorvastatin"])).safetyChecks)).toContain("lipids-baseline");
    expect(gates((await run(["pemetrexed"], ["EGFR/ALK negative"])).safetyChecks)).not.toContain("kidney-threshold");
    expect(gates((await run(["pemetrexed"], ["eGFR 38 mL/min"])).safetyChecks)).toContain("kidney-threshold");
    // A step that can prevent a death at the first dose is raised whatever the chart says.
    expect(gates((await run(["mFOLFIRINOX"], [])).safetyChecks)).toContain("dpyd-before-fluoropyrimidine");
    expect(gates((await verify({ regimen: ["alectinib"], draft_answer: "Ask your team." })).omittedSafetyGates)).toEqual([]);
  });
  it("asks for the checks and warning signs everyone on a drug needs, and clears them once they are there", async () => {
    const left = async (draft_answer: string) => gates((await verify({ regimen: ["osimertinib"], draft_answer })).omittedRoutineSteps);
    expect(await left("Ask your team.")).toEqual(expect.arrayContaining(["blood-count-baseline", "ild-warning-signs"]));
    const said = await left("Have a complete blood count first. Report new breathlessness or cough the same day.");
    expect(said).not.toContain("blood-count-baseline");
    expect(said).not.toContain("ild-warning-signs");
  });
  it("warns that ketoacidosis can come with normal glucose on an SGLT2 medicine, and only then", async () => {
    const left = async (patient_factors: string[], draft_answer = "Know the signs of ketoacidosis.") => gates((await verify({ regimen: ["capivasertib"], patient_factors, draft_answer })).omittedSafetyGates);
    expect(await left(["empagliflozin 10 mg", "HbA1c 8.4%"])).toContain("sglt2-ketoacidosis");
    expect(await left(["empagliflozin 10 mg"], "Ketoacidosis can happen even when your blood sugar looks normal.")).not.toContain("sglt2-ketoacidosis");
    expect(await left(["metformin", "HbA1c 8.4%"])).not.toContain("sglt2-ketoacidosis");
  });
  it("gives osimertinib's stopping rule for the right group", async () => {
    const run = async (patient_factors: string[]) => JSON.stringify((await checkTrialFitAndSafety(db, { regimen: ["osimertinib"], patient_factors, trials: [] })).alsoAsk);
    expect(await run(["chemoradiation finished 2 weeks ago"])).toMatch(/After recent definitive platinum chemoradiation, grade 1 .* grade 2 or higher means stopping for good/);
    expect(await run(["stage IV, no radiation"])).not.toContain("ild-stop-after-chemoradiation");
  });
  it("ends by asking for the answer alone, and never pushes routine steps into it", async () => {
    const out = await verify({ regimen: ["osimertinib"], draft_answer: "Ask your team." });
    expect(Object.keys(out).at(-1)).toBe("finalReply");
    expect(out.finalReply).toContain("start directly with the patient-facing answer");
    expect(out.toResolve.join(" ")).not.toContain("omittedRoutineSteps");
  });
  it("flags orders and preferences that rest on a subgroup, not safe advice", async () => {
    const run = (draft_answer: string) => verify({ regimen: ["pembrolizumab"], draft_answer });
    expect((await run("**Don't start pembrolizumab tomorrow.** Wait.")).treatmentCommands).toHaveLength(1);
    expect((await run("Don't stop aspirin without asking cardiology. Ask your oncologist to hold pembrolizumab.")).treatmentCommands).toEqual([]);
    expect((await run("The squamous subgroup result favors pembrolizumab for you.")).preferenceWording).toHaveLength(1);
    expect((await run("Your heart history favors asciminib.")).preferenceWording).toEqual([]);
  });
  it("needs an affirmed chart fact, never an unnamed exposure or a denied history", async () => {
    const run = (patient_factors: string[]) => checkTrialFitAndSafety(db, { regimen: ["ponatinib"], patient_factors, trials: [] });
    expect(gates((await run(["no history of stroke or MI"])).safetyChecks)).toEqual(["arterial-events-boxed"]);
    expect(gates((await run(["prior stroke"])).safetyChecks)).toContain("ponatinib-arterial-occlusive-event");
  });
  it("names drugs it has not reviewed", async () => {
    expect((await checkTrialFitAndSafety(db, { regimen: ["fulvestrant"], patient_factors: [] })).drugsWithNoCheckHere).toEqual(["fulvestrant"]);
  });
  it("every gate names a source and compiles", () => {
    for (const g of SAFETY_GATES as unknown as { addressed: string; trigger?: string; drugs: Record<string, { quote: string; setid: string; section: string; effective: string }> }[]) {
      expect(() => [new RegExp(g.addressed), new RegExp(g.trigger ?? "")]).not.toThrow();
      for (const [drug, s] of Object.entries(g.drugs)) {
        expect(drugsInText(drug), drug).toContain(drug);
        expect(s.setid).toMatch(/^[0-9a-f-]{36}$/);
        expect(s.effective).toMatch(/^20\d\d-\d\d-\d\d$/);
        expect(s.section && s.quote.length > 20).toBeTruthy();
      }
    }
  });
  it("the generated label rules match the reasoning engine's", () => {
    expect(readFileSync(new URL("../../packages/convex-mirror/convex/lib/labelRuleGates.js", import.meta.url), "utf8")).toBe(render());
  });
});

describe("urgent advice and deaths", () => {
  const check = async (draft_answer: string) => verify({ regimen: ["venetoclax"], draft_answer });
  it("flags same-day advice for signs that need 911, in one line or in the list under it", async () => {
    for (const draft of [
      "**Get urgent help the same day for** fever, chills, fainting, seizures or confusion.",
      "**Get same-day care for:**\n- severe belly pain\n- chest pain, leg swelling or stroke symptoms\n- fever",
      "Get same-day care for:\n\n* heavy bleeding\n",
      "Call within 24 hours about trouble speaking.",
    ]) {
      const out = await check(draft);
      expect(out.emergencyWording, draft).toHaveLength(1);
      expect(out.toResolve.join(" ")).toContain("call 911 or the local emergency number");
    }
  });
  it("leaves two-level advice and milder signs alone", async () => {
    for (const draft of [
      "Call 911 or your local emergency number for chest pain, a seizure or fainting. Call the team right away, day or night, for fever.",
      "Leg swelling needs a same-day call. Chest pain or sudden breathlessness is an emergency.",
      "Call the same day for a new cough.",
      "Both scans can be done on the same day.\n\n- Chest pain: call 911.",
      "Get same-day care for:\n- a rash\n\n**Call 911 for:**\n- chest pain",
    ]) expect((await check(draft)).emergencyWording, draft).toEqual([]);
  });
  it("flags a severe rash or sudden speech trouble that only goes to the team", async () => {
    for (const draft of [
      "**Call the team right away, day or night:** fever, blistering rash, yellow skin or new cough.",
      "Call the team right away, day or night: changes in mood, memory or speech, hallucinations.",
      "Tell your team at once about:\n- fever\n- a peeling rash",
    ]) expect((await check(draft)).emergencyWording, draft).toHaveLength(1);
    for (const draft of [
      "Call 911 or your local emergency number for a spreading, blistering rash or sudden trouble speaking. Call the team right away, day or night, for a mild new rash or gradual changes in speech.",
      "Tell the nurse at once about trouble breathing during a dose.",
      "Oxaliplatin can cause severe allergic reactions; tell staff at once about trouble breathing, swelling or faintness.",
    ]) expect((await check(draft)).emergencyWording, draft).toEqual([]);
  });
  it("asks for a local number beside 911", async () => {
    const out = await check("**Call 911:** chest pain or fainting.");
    expect(out.missingLocalNumber).toBe(true);
    expect(out.toResolve.join(" ")).toContain("911 or your local emergency number");
    for (const draft of ["Call 911 or your local emergency number for chest pain. Do not wait to call 911.", "Ask about fever."]) expect((await check(draft)).missingLocalNumber, draft).toBe(false);
  });
  it("flags a shared deaths row that hides or mixes what each trial counted", async () => {
    for (const row of [
      "| Deaths | 2 of 48 on study, both COVID-related | 4 of 94, from artery events or sudden death |",
      "| Deaths | 3 of 48 | 4 of 94 |", "| Deaths on treatment, any cause | 2 of 48 | 4 of 94 fatal adverse reactions |",
    ]) {
      const out = await check("| | A | B |\n|---|---|---|\n" + row);
      expect(out.mixedDeathRows, row).toHaveLength(1);
      expect(out.toResolve.join(" ")).toContain("how long they were followed");
    }
    for (const row of [
      "| Fatal events on treatment, any cause | 9% vs 5% | 6.6% vs 4.6% |", "| Deaths linked to treatment | 1.1% | 0.9% |", "| Deaths from it | 1.1% (4 people) | 0 |",
      "| Risk of death | 0.87 | 0.49 |", "| Alive at 7 years | 77.8% | 74.4% |",
    ]) expect((await check(row)).mixedDeathRows, row).toEqual([]);
  });
  it("asks for a later follow-up when a harm figure comes from an earlier report", async () => {
    const older = async (pmid: string, claim: string) => (await verify({ draft_answer: "Draft.", sourced_figures: [{ pmid, value: "39.1", claim }] })).olderSafetyFigures;
    expect(await older("1000001", "arterial occlusive events")).toEqual([expect.objectContaining({ year: 2024, search: "Osimertinib after chemoradiotherapy final analysis long-term safety 2025 2026" })]);
    expect(await older("1000001", "median PFS")).toEqual([]);
    expect(await older("1000005", "fatal events")).toEqual([]);
  });
  it("asks which kind of death a figure counts", async () => {
    for (const draft of [
      "| Deaths from side effects | 7% vs 3% | 7% vs 7% |", "In VIALE-A, 23% had fatal side effects.",
      "Side effects (often COVID-19 or pneumonia) led to death in 9.6%.", "Three people died from the treatment.",
    ]) {
      const out = await check(draft);
      expect(out.deathWording, draft).toHaveLength(1);
      expect(out.toResolve.join(" ")).toContain("died of any cause while on treatment");
    }
    for (const draft of [
      "Deaths of any cause while on treatment were 6.5% versus 3.3%.", "Investigators linked 1.8% versus 0.4% of deaths to treatment.",
      "Treatment-related deaths were 2% in each group.", "This drug can cause fatal lung inflammation.",
    ]) expect((await check(draft)).deathWording, draft).toEqual([]);
  });
  it("never uses same-day wording in its own advice, and gives emergency signs for tumor lysis", () => {
    const advice = [...(SAFETY_GATES as unknown as { id: string; action: string }[]).map(g => [g.id, g.action]), ...Object.entries(BOXED_TOPICS as unknown as Record<string, string[]>).map(([id, t]) => [id, t[1]])];
    for (const [id, text] of advice) expect(text, id).not.toMatch(/same[- ]day/i);
    expect(advice.find(([id]) => id === "tls-prophylaxis")![1]).toMatch(/right away, day or night, for fever.*Call 911 or your local emergency number for a seizure, fainting, new confusion/);
    expect(advice.find(([id]) => id === "artery")![1]).toContain("911");
    for (const id of ["severe-skin-boxed", "skin"]) expect(advice.find(([x]) => x === id)![1], id).toMatch(/call 911 or your local emergency number for a severe, spreading, blistering or peeling rash.*right away, day or night, for a mild new rash/i);
    expect(advice.find(([id]) => id === "cns-effects")![1]).toMatch(/gradual changes.*911 or your local emergency number for sudden trouble speaking/);
    for (const [id, text] of advice) if (/911/.test(text)) expect(text, id).toMatch(/local emergency number/);
  });
  it("the skill gives two levels and the two kinds of death", () => {
    const skill = readFileSync(new URL("../../packages/convex-explorer/public/skill.md", import.meta.url), "utf8").replace(/\s+/g, " ");
    expect(skill).toMatch(/\*\*Call 911 or your local emergency number:\*\* stroke signs .*chest pain, severe breathlessness, a seizure, fainting, new confusion, heavy bleeding, throat or face swelling, or a severe, spreading, blistering or peeling rash, especially with painful mouth or eye sores/);
    expect(skill).toMatch(/\*\*Call the team right away, day or night:\*\* fever on treatment, signs of tumor lysis/);
    expect(skill).toContain('Never give two trials a shared "Deaths" row');
    expect(skill).toContain("final or longest follow-up of the same patients");
    expect(skill).not.toContain("same-day care");
    expect(skill).toContain("died of any cause while on treatment");
    expect(skill).toContain("deaths the investigators linked to treatment");
    expect(skill).toContain("Label high-grade adverse events accurately");
    expect(skill).toContain("Cite primary peer-reviewed papers, conference abstracts or FDA labels rather than news articles");
    expect(skill).toContain("label exploratory or post-hoc subgroup results as exploratory");
  });
  it("requires peeling skin and painful mouth or eye sores alongside blistering rash for SJS/TEN", async () => {
    const ev = (draft_answer: string) => verify({ regimen: ["enfortumab vedotin"], draft_answer });
    const ritux = (draft_answer: string) => verify({ regimen: ["rituximab"], draft_answer });
    for (const out of [
      await ritux("Call 911 or your local emergency number for a blistering rash."),
      await ev("Call 911 or your local emergency number for a blistering or peeling rash."),
      await ritux("Report a severe rash right away."),
    ]) {
      expect(out.skinReactionWording.length).toBeGreaterThan(0);
      expect(out.toResolve.join(" ")).toContain("name blistering, peeling skin and painful mouth or eye sores together");
    }
    const ok = "Call 911 or your local emergency number for a severe, spreading, blistering or peeling rash, especially with painful mouth or eye sores. Call the team right away, day or night, for a mild new rash.";
    expect((await ritux(ok)).skinReactionWording).toEqual([]);
    expect((await ev(ok)).skinReactionWording).toEqual([]);
    expect((await verify({ regimen: ["osimertinib"], draft_answer: "Call the team right away for a mild new rash." })).skinReactionWording).toEqual([]);
    // Bullets under a heading count; the word "ten" and hand-foot blisters do not.
    for (const draft of [
      "## Call 911 or your local emergency number\n- a blistering or peeling rash\n- painful sores in your mouth or eyes",
      "Median survival was ten months.", "Capecitabine can make the palms and soles red, sore or blistered.",
    ]) expect((await check(draft)).skinReactionWording, draft).toEqual([]);
    // Signs that only reach the team line do not count.
    expect((await ritux("Call 911 or your local emergency number for chest pain. Call the team right away for blistering, peeling or painful mouth sores.")).skinReactionWording).toHaveLength(1);
    const fit = await checkTrialFitAndSafety(db, { regimen: ["rituximab"], patient_factors: ["new rash"], trials: [] });
    expect(gates(fit.safetyChecks)).toContain("severe-skin-boxed");
  });
  it("flags severe-event rates that do not say what was counted", async () => {
    for (const draft of [
      "About 58% in each group had grade 3–5 side effects.",
      "Grade 3–4 adverse events occurred in 77% vs 57%.",
      "| Severe side effects | 77% | 57% |",
      "- Severe side effects affected 77%, vs 57% on crizotinib.",
      "- Severe or fatal side effects affected about 58% in both groups.",
      "Grade 3+ side effects affected 40%.",
    ]) {
      const out = await check(draft);
      expect(out.adverseEventWording, draft).toHaveLength(1);
      expect(out.toResolve.join(" ")).toContain("adverseEventWording");
    }
    for (const draft of [
      "About 58% in each group experienced a grade 3–5 adverse event, whether or not attributed to treatment.",
      "CROWN reported all-cause grade 3–4 adverse events in 77% vs 57%.",
      "Treatment-related grade 3–4 side effects occurred in 32% vs 18%.",
      "| High-grade adverse events | 77% (grade 3–4, all-cause) | 58% (grade 3–5, all-cause) |",
      "| Events of any cause | A | B |\n|---|---|---|\n| Grade 3–4 adverse events | 77% | 57% |",
      "Severe side effects linked to treatment affected 12%.", "If you get grade 3/4 side effects, the dose is paused.",
      "26% stopped because of side effects, versus 18%.", "The label lists grade 3–4 adverse reactions in 45%.",
    ]) expect((await check(draft)).adverseEventWording, draft).toEqual([]);
  });
  it("flags news/press-release citations and unqualified exploratory subgroups", async () => {
    for (const draft of [
      "See https://www.onclive.com/view/polarix-update for GCB results.",
      "[GCB analysis (news report)](https://ascopost.com/news/september-2023/dlbcl-benefit).",
      "According to the company press release, 7-year OS was 77.8%.",
    ]) {
      const out = await check(draft);
      expect(out.secondaryCitations, draft).toHaveLength(1);
      expect(out.toResolve.join(" ")).toContain("secondaryCitations");
    }
    for (const draft of [
      "See the NEJM correspondence (https://www.nejm.org/doi/full/10.1056/NEJMc2306105).",
      "Per the sponsor press release (not yet peer-reviewed), 7-year OS was 77.8%.",
      "I took these figures from news reports, not the full papers.",
      "The 7-year result is available only as a press release.",
      "[2026 update](https://www.onclive.com/view/updated-data-at-asco-2026)",
    ]) expect((await check(draft)).secondaryCitations, draft).toEqual([]);

    for (const draft of [
      "In the ABC subgroup, OS HR was 0.49.",
      "GCB PFS HR was 1.18 (0.75–1.84).",
      "In lymphoma, the clear gain was in the ABC type, where 7-year survival was 78.8% versus 63.2%.",
    ]) {
      const out = await check(draft);
      expect(out.unqualifiedSubgroups, draft).toHaveLength(1);
      expect(out.toResolve.join(" ")).toContain("unqualifiedSubgroups");
    }
    for (const draft of [
      "In the exploratory ABC subgroup, OS HR was 0.49.",
      "In the prespecified visceral metastases subgroup, median OS was 25.6 vs 13.6 months.",
      "About 40% of lymphomas are the ABC type, and 50% are GCB.",
      "ABC-02 showed a median of 11.7 versus 8.1 months.",
      "The trial wasn't designed to prove subgroup effects: ABC 78.8% versus 63.2%.",
      "People with an IPI score of 2 and the GCB type saw little gain.",
    ]) expect((await check(draft)).unqualifiedSubgroups, draft).toEqual([]);
  });
  it("takes cisplatin's boxed warning from a current label", () => {
    const { effective, warnings } = BOXED_WARNINGS.cisplatin;
    expect(effective >= "2026-01-01").toBe(true);
    expect(warnings.map(w => w.topic)).toEqual(["bladder-kidney", "low-counts", "nerves"]);
  });
});

describe("boxed warnings", () => {
  const missing = async (regimen: string[], draft_answer = "Ask your team.", patient_factors: string[] = []) =>
    Object.fromEntries((await verify({ regimen, draft_answer, patient_factors })).omittedBoxedWarnings.map((b: { drug: string; notMentioned: string[] }) => [b.drug, b.notMentioned]));
  it("are raised with nothing in the chart to trigger them", async () => {
    expect(await missing(["enfortumab vedotin"])).toEqual({ "enfortumab-vedotin": ["severe skin reactions"] });
    expect(await missing(["Enhertu"])).toEqual({ "trastuzumab-deruxtecan": ["lung inflammation or damage"] });
    expect((await missing(["teclistamab"])).teclistamab).toEqual(["cytokine release syndrome", "serious nerve or brain effects"]);
    expect((await missing(["pazopanib"])).pazopanib).toEqual(["severe liver damage"]);
    expect((await missing(["ponatinib"])).ponatinib).toEqual(expect.arrayContaining(["blocked arteries, heart attack and stroke", "severe liver damage"]));
    expect((await missing(["Hepzato"]))["melphalan-hepatic"]).toContain("bleeding, liver injury and clots around the liver procedure");
    const fit = await checkTrialFitAndSafety(db, { regimen: ["Padcev"], patient_factors: [], trials: [] });
    expect(fit.boxedWarnings[0]).toMatchObject({ drug: "enfortumab-vedotin", quotes: [expect.stringContaining("Stevens-Johnson")] });
    expect(JSON.stringify(fit.routineLabelSteps)).not.toContain("boxed");
  });
  it("clear once the draft says them in plain words, and wait for the chart only when they must", async () => {
    expect(await missing(["Padcev"], "Get same-day help for a blistering rash.")).toEqual({});
    expect(await missing(["Enhertu"], "Report a new cough the same day.", ["34 year old woman"])).toEqual({ "trastuzumab-deruxtecan": ["harm to an unborn baby"] });
    expect(await missing(["capecitabine"], "Ask for DPYD testing.", ["takes warfarin"])).toEqual({ capecitabine: ["bleeding when taken with warfarin"] });
  });
  it("keeps ivosidenib's blood cancer warning out of a bile duct cancer answer", async () => {
    expect(JSON.stringify(await missing(["ivosidenib"]))).toContain("differentiation syndrome");
    expect(JSON.stringify(await missing(["ivosidenib"], "Ask your team.", ["IDH1-mutated cholangiocarcinoma"]))).not.toContain("differentiation syndrome");
  });
  it("has wording for every topic and admits which labels were not read", () => {
    for (const b of Object.values(BOXED_WARNINGS)) for (const w of b.warnings) expect(BOXED_TOPICS).toHaveProperty(w.topic);
    expect(boxedNotRead(["cytarabine", "asciminib", "ponatinib"])).toEqual(["cytarabine"]);
  });
  it("asks for the same harm figure for each option once a death is mentioned", async () => {
    const steps = async (draft_answer: string) => (await verify({ regimen: ["ponatinib", "asciminib"], draft_answer })).toResolve.join(" ");
    expect(await steps("Ponatinib: 18% had artery events, 4% fatal. Asciminib: 12%. I found no results for people with a past heart attack.")).toMatch(/harmsCompared.*ponatinib, asciminib/);
    expect(await steps("I found no results for people with a past heart attack.")).toContain("single patients who were harmed or died");
    expect(await steps("Ponatinib can be fatal.")).not.toContain("harmsCompared");
  });
  it("counts each everyday medicine as a chart fact", () => {
    expect(chartFactCoverage(["aspirin, atorvastatin 40 mg, BP 148/90"], "Control your blood pressure and keep taking aspirin.").uncovered[0].notMentioned).toEqual(["atorvastatin"]);
    expect(chartFactCoverage(["atorvastatin 40 mg"], "Ask a pharmacist about your statin.").uncovered).toEqual([]);
  });
});

describe("chart fact coverage", () => {
  it("names the facts a draft never deals with", async () => {
    const v = await verify({
      key_chart_facts: ["PD-L1 TPS 20%", "cT2bN2 squamous", "two 6 mm brain metastases", "ECOG 1, bilirubin 0.8", "infusion booked tomorrow"],
      draft_answer: "Ask before the infusion. Lorlatinib kept brain tumors under control. You are fit enough for treatment.",
    });
    expect(v.uncoveredChartFacts).toEqual([
      { fact: "PD-L1 TPS 20%", notMentioned: ["PD-L1"] }, { fact: "cT2bN2 squamous", notMentioned: ["lymph nodes", "cell type"] },
      { fact: "ECOG 1, bilirubin 0.8", notMentioned: ["liver function"] },
    ]);
    expect(v.toResolve[0]).toContain("uncoveredChartFacts");
  });
  it.each([
    ["Liver-only disease, four lesions", "Your cancer is only in the liver, so ask about surgery."],
    ["RCB-II residual disease", "Some cancer was left after chemotherapy."],
    ["IPI 2, GCB subtype", "People with an IPI score of 2 and the GCB type saw little gain."],
    ["del(17p) in 28% of nuclei", "Your 17p change matters."],
    ["NGS pending 7-10 days", "Wait for the results."],
    ["DNA-only panel, insufficient cellularity", "Ask for a new biopsy with RNA testing."],
    ["prior everolimus pneumonitis", "Everolimus inflamed your lungs: this is pneumonitis."],
  ])("accepts plain words for %s", (fact, draft) => {
    expect(chartFactCoverage([fact], draft).uncovered).toEqual([]);
    expect(chartFactCoverage([fact], "Talk to your team.").uncovered).toHaveLength(1);
  });
  it("does not read ordinary words as gene names, and says when it cannot check", () => {
    expect(chartFactCoverage(["bone mets, three spots"], "Three bone spots.").uncovered).toEqual([]);
    expect(chartFactCoverage(["failed imatinib then dasatinib"], "Imatinib and dasatinib stopped working.").uncovered).toEqual([]);
    expect(chartFactCoverage(["61 M"], "Hello.").notCheckable).toEqual(["61 M"]);
  });
  it("uses the length the person asked for, not a fixed one", async () => {
    const long = "word ".repeat(500);
    expect((await verify({ draft_answer: long })).toResolve.join()).not.toContain("words");
    expect((await verify({ draft_answer: long, max_words: 400 })).toResolve.join()).toContain("over the 400 asked for");
  });
});

describe("verify_argument", () => {
  it("separates confirmed, web-seen and unverified identifiers", async () => {
    const v = await verify({ draft_answer: "See PMID 1000001, PMIDs 39975762 and 40293177, NCT03521154 and NCT99999999.", web_verified_ids: ["40293177"] });
    expect(v.verifiedIds.map((x: { id: string }) => x.id)).toEqual(["PMID 1000001", "NCT03521154"]);
    expect(v.unverifiedIds).toEqual(["PMID 39975762", "NCT99999999"]);
    expect(v.seenOnWebOnly).toEqual(["PMID 40293177"]);
    expect(v.status).toBe("resolve_before_answering");
    expect(citedIds("(PMID: 111111, 222222) pubmed.ncbi.nlm.nih.gov/333333").pmids).toEqual(["111111", "222222", "333333"]);
  });
  it("reports a trial exclusion that meets the chart and is missing from the draft", async () => {
    const args = { trials: ["CLL13"], patient_factors: ["del(17p) in 28% of nuclei"], regimen: ["zanubrutinib"] };
    expect((await verify({ ...args, draft_answer: "CLL13 supports this plan." })).omittedTrialRules[0].quote).toContain("del(17p)");
    expect((await verify({ ...args, draft_answer: "CLL13 left out people with del(17p)." })).omittedTrialRules).toEqual([]);
  });
  it("finds printed figures on exact digits only and flags negative claims", async () => {
    const v = await verify({ draft_answer: "Longer survival wasn't shown.", sourced_figures: [{ pmid: "1000001", value: "39.1" }, { pmid: "1000001", value: "9.1" }, { pmid: "1000005", value: "54.7" }] });
    expect(v.figureChecks.map((f: { status: string }) => f.status)).toEqual(["printed_in_source_extract", "not_found_in_onco", "printed_in_source_extract"]);
    expect(v.negativeClaims).toHaveLength(1);
  });
});

describe("arguments", () => {
  it("lists the three tools first and refuses unknown or missing fields", () => {
    expect(TOOLS.slice(0, 3).map((t: { name: string }) => t.name)).toEqual(["get_clinical_dossier", "check_trial_fit_and_safety", "verify_argument"]);
    expect(() => checkArgs("get_clinical_dossier", {})).toThrow(/trial or pmid/);
    expect(() => checkArgs("verify_argument", { key_chart_facts: ["a"], regimen: ["x"], patient_factors: [] })).toThrow(/draft_answer/);
    expect(() => checkArgs("verify_argument", { draft_answer: "d", regimen: ["x"], patient_factors: [] })).toThrow(/key_chart_facts/);
    expect(() => checkArgs("check_trial_fit_and_safety", { regimen: [], patient_factors: [] })).toThrow(/regimen/);
    expect(() => checkArgs("verify_argument", { draft_answer: "d", key_chart_facts: ["a"], regimen: ["x"], patient_factors: [], sourced_figures: [{ pmid: "1", value: "39.1 months" }] })).toThrow(/bare number/);
  });
});

const root = fileURLToPath(new URL("../..", import.meta.url));
const lock = JSON.parse(readFileSync(root + "/convex-edition.lock.json", "utf8"));
describe.skipIf(!existsSync(root + "/.convex-edition/" + lock.manifestSha256 + "/graph.json"))("the pinned edition", () => {
  it("keeps LAURA, CLL13 and CHOPIN clear of their lookalikes and verifies within four seconds", async () => {
    const real = editionDb(readEdition(root));
    for (const [name, id, foreign] of [["LAURA", "laura", /FLAURA|ADAURA|AURELIA/], ["CLL13", "cll13-gaia", /CLL14|AMPLIFY/], ["CHOPIN", "chopin", /POLARIX/]] as const) {
      const d = await dossier({ trial: name }, real);
      expect(d.trials.map((t: { id: string }) => t.id)).toEqual([id]);
      expect(d.reports.length).toBeGreaterThan(0);
      expect(JSON.stringify([d.reports.map((r: { title: string }) => r.title), d.sourceConflicts])).not.toMatch(foreign);
    }
    const started = performance.now();
    const v = await verify({ regimen: ["mFOLFIRINOX"], trials: ["PRODIGE 23"], patient_factors: ["MMR pending"], draft_answer: "PRODIGE 23 (PMID 38986769). Wait for MMR." }, real);
    expect(performance.now() - started).toBeLessThan(4000);
    expect(gates(v.omittedSafetyGates)).toContain("dpyd-before-fluoropyrimidine");
    expect(v.unverifiedIds).toEqual([]);
  }, 60_000);
});
