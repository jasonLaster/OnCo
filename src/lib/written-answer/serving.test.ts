import { describe, expect, it } from "vitest";
import { cleanAnswer, generate, type Generated } from "./generate";
import { checkQuestion, mentionsUrgentSign, QUESTION_MAX, raiseUrgency } from "./intake";
import { admit, costOf, LIMITS, switchedOn, visitorKey, visitorNetwork, type Ledger } from "./limits";
import { createLiveAsk, LiveError, publishable, worstCase, type StreamMessage } from "./live";
import { allowedPage, passages } from "./pages";
import { applyEdits } from "./prompts";
import type { SourceReader } from "./sources";

const read: SourceReader = async id => ({ id, state: "missing", linkedTrials: [], texts: [], readInFull: false, url: "" });
const fetchText = async () => ({ status: 404, body: "" });
const calm: Ledger = { monthUsd: 0, dayUsd: 0, visitorToday: 0, running: 0 };

describe("written answer: what is checked before the model is asked", () => {
  it("accepts a plain question", () => {
    expect(checkQuestion("  I have stage III colon cancer and I am 71.\nDo I need oxaliplatin?  ")).toEqual({ ok: true, question: "I have stage III colon cancer and I am 71. Do I need oxaliplatin?" });
    // Trial numbers, doses and years are not personal details.
    for (const q of ["Is NCT03734029 still open for HER2-low breast cancer?", "Is 1,250 mg/m2 of capecitabine too much for a DPYD carrier?", "Diagnosed in 2023, relapsed in 2025: is a CAR-T an option for me?"]) expect(checkQuestion(q).ok, q).toBe(true);
  });
  it("refuses personal details, copied records and long pastes", () => {
    for (const q of ["My name is Pat Example and I have lung cancer, what now?", "Results to pat@example.org please: is osimertinib right?", "MRN 00123456, is osimertinib right for this patient?", "DOB 1961, stage II breast cancer, chemo or not?",
      "Surgery on 03/14/2025, should I still have chemo now?", "Call me on 415-555-0100 about my lymphoma options", "IMPRESSION: 2.1 cm mass in the right upper lobe. What does it mean?"]) expect(checkQuestion(q), q).toMatchObject({ ok: false, code: "personal" });
    expect(checkQuestion("a ".repeat(QUESTION_MAX))).toMatchObject({ code: "too-long" });
    for (const q of ["help", undefined, 7]) expect(checkQuestion(q)).toMatchObject({ code: "too-short" });
  });
  it("puts up the urgent notice for signs that cannot wait", () => {
    for (const q of ["I had chemo last week and have a fever of 38.4 C", "my temp is 101 F on chemo", "I can't breathe well since immunotherapy", "My legs feel weak and I have prostate cancer in my spine", "he is suddenly confused after CAR-T", "I took too many capecitabine pills", "I don't want to live like this"]) expect(mentionsUrgentSign(q), q).toBe(true);
    expect(mentionsUrgentSign("Is lutetium better than cabazitaxel for prostate cancer?")).toBe(false);
  });
});

describe("written answer: urgent wording", () => {
  it("never tells someone with a warning sign to wait until later that day", () => {
    expect(raiseUrgency("**Get same-day help for** leg weakness. Call the team the same day for fever. Call sooner for bleeding.")).toBe("**Get help right away for** leg weakness. Call the team right away for fever. Call right away for bleeding.");
    expect(raiseUrgency("Phone the nurse on the same day if a rash spreads.")).toBe("Phone the nurse right away if a rash spreads.");
    for (const s of ["Ask whether the scan and visit can be on the same day.", "It is same-day surgery."]) expect(raiseUrgency(s)).toBe(s);
  });
});

describe("written answer: money, visitors and the switch", () => {
  it("is on only for the exact word", () => {
    expect(["on", "true", "ON", "1", "", undefined].map(switchedOn)).toEqual([true, false, false, false, false, false]);
  });
  it("refuses at each limit, and when a number is missing", () => {
    expect(admit(true, calm)).toBeUndefined();
    expect(admit(false, calm)).toBe("off");
    expect(admit(true, { ...calm, monthUsd: LIMITS.monthUsd - LIMITS.reserveUsd })).toBeUndefined();
    expect(admit(true, { ...calm, monthUsd: LIMITS.monthUsd - LIMITS.reserveUsd + 0.01 })).toBe("month-cap");
    expect(admit(true, { ...calm, monthUsd: NaN })).toBe("month-cap");
    expect(admit(true, { ...calm, dayUsd: LIMITS.dayUsd })).toBe("day-cap");
    expect(admit(true, { ...calm, visitorToday: LIMITS.visitorPerDay })).toBe("visitor-limit");
    expect(admit(true, { ...calm, running: LIMITS.running })).toBe("busy");
    expect(LIMITS.monthUsd).toBe(50);
  });
  it("counts one connection as one visitor, with a key that changes daily", async () => {
    expect(visitorNetwork("2001:db8:1:2:aaaa::1")).toBe(visitorNetwork("2001:0db8:1:2:bbbb:cccc:dddd:2"));
    expect(visitorNetwork("::ffff:203.0.113.9")).toBe("203.0.113.9");
    const key = await visitorKey("203.0.113.9", "2026-12-24", "secret");
    expect(key).toMatch(/^[0-9a-f]{32}$/);
    expect(await visitorKey("203.0.113.9", "2026-12-24", "secret")).toBe(key);
    expect(await visitorKey("203.0.113.9", "2026-12-25", "secret")).not.toBe(key);
    expect(await visitorKey("203.0.113.9", "2026-12-24", "other")).not.toBe(key);
  });
  it("prices a call from its usage, and has no price for a call without one", () => {
    expect(costOf({ input_tokens: 1e6, output_tokens: 1e6, cache_read_input_tokens: 1e6, cache_creation_input_tokens: 1e6, server_tool_use: { web_search_requests: 3 } })).toBeCloseTo(29.23);
    expect(costOf(undefined)).toBeUndefined();
  });
});

const usage = { input_tokens: 1000, output_tokens: 100 };
const scripted = (replies: object[]) => {
  const bodies: any[] = [];
  const stream: StreamMessage = body => { bodies.push(structuredClone(body)); const r = replies.shift(); return { finalMessage: async () => { if (!r) throw new Error("connection lost"); return r; } }; };
  return { stream, bodies };
};
const request = { step: "write", system: "s", prompt: "p", web: true };

describe("written answer: the paid calls", () => {
  it("runs the page reader, resumes a paused turn and adds up the cost", async () => {
    const { stream, bodies } = scripted([
      { stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t1", name: "read_page", input: { page: "http://169.254.169.254/", find: "x" } }] },
      { stop_reason: "pause_turn", usage, content: [{ type: "server_tool_use", id: "s1" }] },
      { stop_reason: "end_turn", usage, content: [{ type: "text", text: "Done" }] },
    ]);
    const { ask, spent } = createLiveAsk({ stream, model: "m", read, fetchText });
    expect((await ask(request)).text).toBe("Done");
    expect(spent.usd).toBeCloseTo(3 * 0.006);
    expect(bodies[1].messages.at(-1).content[0]).toMatchObject({ type: "tool_result", tool_use_id: "t1", content: expect.stringContaining("only public medical sources") });
    expect(bodies[2].messages.at(-1).role).toBe("assistant");
  });
  it("stops before a call that could pass the limit, and never sends it", async () => {
    const { stream, bodies } = scripted([]);
    await expect(createLiveAsk({ stream, model: "m", read, fetchText, stopUsd: 0.1 }).ask(request)).rejects.toMatchObject({ code: "budget" });
    expect(bodies).toHaveLength(0);
  });
  it("writes from what it has found when there is no money left for more research", async () => {
    const { stream, bodies } = scripted([
      { stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t1", name: "read_page", input: {} }] },
      { stop_reason: "end_turn", usage, content: [{ type: "text", text: "Done" }] },
    ]);
    const stopUsd = worstCase(3, true) + 0.001;
    expect((await createLiveAsk({ stream, model: "m", read, fetchText, stopUsd }).ask(request)).text).toBe("Done");
    expect(bodies.map(b => b.tool_choice?.type)).toEqual([undefined, "none"]);
  });
  it("ends inside five minutes: writes up, then skips checks, and keeps the answer when a check is cut off", async () => {
    expect(LIMITS.deadlineMs).toBeLessThan(290_000);
    const { stream, bodies } = scripted([
      { stop_reason: "tool_use", usage, content: [{ type: "tool_use", id: "t1", name: "read_page", input: {} }] },
      { stop_reason: "end_turn", usage, content: [{ type: "text", text: "Done" }] },
    ]);
    const late = createLiveAsk({ stream, model: "m", read, fetchText, elapsed: () => LIMITS.researchMs + 1 });
    expect((await late.ask(request)).text).toBe("Done");
    expect(bodies.map(b => b.tool_choice?.type)).toEqual([undefined, "none"]);
    await expect(createLiveAsk({ stream, model: "m", read, fetchText, elapsed: () => LIMITS.checksMs + 1 }).ask({ ...request, web: false })).rejects.toMatchObject({ code: "budget" });
    await expect(createLiveAsk({ stream: scripted([]).stream, model: "m", read, fetchText, signal: AbortSignal.abort() }).ask(request)).rejects.toMatchObject({ code: "budget" });
    expect(bodies).toHaveLength(2);
  });
  it("charges a broken or unpriced call in full", async () => {
    const broken = createLiveAsk({ stream: scripted([]).stream, model: "m", read, fetchText });
    await expect(broken.ask(request)).rejects.toThrow("connection lost");
    expect(broken.spent.usd).toBeGreaterThan(0.4);
    const unpriced = createLiveAsk({ stream: scripted([{ stop_reason: "end_turn", content: [{ type: "text", text: "x" }] }]).stream, model: "m", read, fetchText });
    await unpriced.ask(request);
    expect(unpriced.spent.usd).toBeGreaterThan(0.4);
  });
  it("keeps the worst single overrun inside the reservation", () => {
    expect(LIMITS.stopUsd + worstCase(200_000, true)).toBeLessThan(LIMITS.reserveUsd);
  });
  it("reports a refusal and an unfinished reply", async () => {
    for (const [stop_reason, code] of [["refusal", "refused"], ["max_tokens", "incomplete"]])
      await expect(createLiveAsk({ stream: scripted([{ stop_reason, usage, content: [] }]).stream, model: "m", read, fetchText }).ask(request)).rejects.toMatchObject({ code });
  });
});

describe("written answer: what may be shown", () => {
  const made = (over: object): Generated => ({ answer: "a", history: [], steps: [], usd: 0, report: { findings: [], studies: [{ id: "PMID:1", url: "", state: "found" }], counts: { identifiers: 1, figures: 0, confirmed: 1, flagged: 0 }, words: 300, verdict: "clear", ...over } });
  const finding = (status: string) => ({ subject: "identifier", status, text: "PMID 1", start: 0, kind: "pmid", detail: "" });
  it("holds back an answer that cites a study that does not exist or was withdrawn, or cites none", () => {
    expect(publishable(made({})).answer).toBe("a");
    for (const s of ["missing-record", "retracted"]) expect(() => publishable(made({ findings: [finding(s)] }))).toThrow();
    expect(() => publishable(made({ studies: [] }))).toThrow();
    expect(() => publishable(made({ words: 600 }))).toThrow();
    // Shown, with the doubt marked beside it.
    expect(publishable(made({ findings: [finding("unverified")] })).findings).toHaveLength(1);
  });
  it("sends the reader the answer only, not the drafts behind it", () => {
    expect(Object.keys(publishable(made({}))).sort()).toEqual(["answer", "counts", "findings", "studies", "words"]);
  });
  it("drops a remark before the first heading, and keeps the old answer when a repair loses a part", async () => {
    expect(cleanAnswer("Here it is.\n## What decides it\nX")).toBe("## What decides it\nX");
    const full = "## What decides it\nYes (PMID 12345678).\n## What the evidence shows and does not show\nB\n## What to do this week\nC\n## What to ask at the appointment\nD";
    const g = await generate({ question: "q", notes: [] }, async q => ({ text: q.step === "write" ? full : "## What decides it\nonly this", usd: 0 }), read);
    expect(g.answer).toBe(full);
  });
  it("closes the gap when a step or question was deleted", () => {
    expect(cleanAnswer("## What decides it\nx\n1. a\n\n3. c\n## What to ask at the appointment\n1. \n2. **b**\n3. c")).toBe("## What decides it\nx\n1. a\n\n2. c\n## What to ask at the appointment\n1. **b**\n2. c");
  });
  it("lets the second reader patch exact text only, and never a heading", () => {
    const answer = "## What decides it\nTake it. Take care.";
    const reply = (edits: unknown) => "Here: " + JSON.stringify({ edits });
    expect(applyEdits(answer, reply([{ find: "Take care.", replace: "Call $& today." }]))).toMatchObject({ answer: "## What decides it\nTake it. Call $& today.", applied: 1 });
    expect(applyEdits(answer, reply([{ find: "Take", replace: "x" }, { find: "absent", replace: "x" }, { find: "## What decides it", replace: "" }, null]))).toEqual({ answer, applied: 0, dropped: 4 });
    expect(applyEdits(answer, "no edits").answer).toBe(answer);
  });
  it("keeps the first answer when the money runs out during the later checks", async () => {
    const full = "## What decides it\nYes (PMID 12345678).\n## What the evidence shows and does not show\nB\n## What to do this week\nC\n## What to ask at the appointment\nD";
    const failing = (code: "budget" | "refused") => generate({ question: "q", notes: [] }, async q => { if (q.step !== "write") throw new LiveError(code, code); return { text: full, usd: 0 }; }, read);
    expect((await failing("budget")).answer).toBe(full);
    await expect(failing("refused")).rejects.toMatchObject({ code: "refused" });
  });
});

describe("written answer: looking things up", () => {
  it("opens only public medical sites over https", () => {
    for (const u of ["https://www.fda.gov/drugs", "https://pubmed.ncbi.nlm.nih.gov/1/"]) expect(allowedPage(u)).toBeDefined();
    for (const u of ["http://www.fda.gov/", "https://fda.gov.evil.example/", "https://evilfda.gov/", "https://user:pw@fda.gov/", "https://fda.gov:8443/", "file:///etc/passwd", "nonsense"]) expect(allowedPage(u), u).toBeUndefined();
  });
  it("returns the passages that hold the words asked for", () => {
    const text = "start ".repeat(200) + "filler ".repeat(2000) + "median overall survival was 14.2 months" + " filler".repeat(2000);
    const out = passages(text, "overall survival months", 2100);
    expect(out).toContain("14.2 months");
    expect(out.length).toBeLessThan(2300);
  });
});
