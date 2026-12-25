import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { annotate, checkSummary, readEvents, requestAnswer, siteUrl, type AnswerState, type Finding, type Written } from "./answerClient";
import { takeQuestion } from "./Ask";
import { askUrl } from "./router";
import { AnswerCard, AnswerPanel, AskForm, PRIVACY_NOTICE, URGENT_NOTICE } from "./WrittenAnswer";

const finding = (over: Partial<Finding>): Finding => ({ subject: "figure", status: "verified", text: "61%", start: 0, detail: "Printed in the study.", ...over });
const answer = "## What decides it\nYes, for 61% of people (PMID 28564564). See [the label](https://dailymed.nlm.nih.gov/x) and <img src=x onerror=alert(1)> [bad](javascript:alert(1)).";
const written: Written = {
  answer, words: 20, counts: { identifiers: 1, figures: 1, confirmed: 1, flagged: 1 },
  findings: [finding({ status: "unverified", start: answer.indexOf("61%"), detail: "Not in the abstract." })],
  studies: [{ id: "PMID:28564564", title: "Adjuvant capecitabine", journal: "NEJM", year: "2017", url: "https://pubmed.ncbi.nlm.nih.gov/28564564/", state: "found" }],
};

describe("written answer on Ask", () => {
  it("labels the answer, links its sources and marks what the check could not confirm", () => {
    const html = renderToStaticMarkup(<AnswerCard written={written} />);
    for (const text of ["Model-written", "Research prototype", "Not clinician-reviewed", "Not in the abstract.", 'href="https://pubmed.ncbi.nlm.nih.gov/28564564/"', 'href="#unconfirmed"']) expect(html).toContain(text);
    expect(html).not.toMatch(/<img|javascript:/);
  });
  it("shows a table as a table", () => {
    const html = renderToStaticMarkup(<AnswerCard written={{ ...written, findings: [], answer: "| | New | Old |\n|---|---|---|\n| Shrank (PMID 28564564) | 61% | 40% |" }} />);
    expect(html).toContain("<td>61%</td>");
  });
  it("links identifiers once and puts the dagger after the figure", () => {
    expect(annotate({ answer: "61% [PMID 1234567](https://a.b/) PMID 7654321 NCT00000001", findings: [finding({ status: "mismatch" })] }))
      .toBe("61%[†](#unconfirmed) [PMID 1234567](https://a.b/) [PMID 7654321](https://pubmed.ncbi.nlm.nih.gov/7654321/) [NCT00000001](https://clinicaltrials.gov/study/NCT00000001)");
  });
  it("never says everything was confirmed when it was not", () => {
    expect(checkSummary(written)).toContain("confirmed 1 of 2");
    expect(checkSummary({ counts: { identifiers: 0, figures: 0, confirmed: 0, flagged: 0 } })).toContain("no figures");
  });
  it("tells people not to paste charts, and says where the question goes", () => {
    const html = renderToStaticMarkup(<AskForm draft="" setDraft={() => {}} busy={false} closed="Off." onAsk={() => {}} />);
    expect(html).toContain("No real charts or personal details.");
    expect(PRIVACY_NOTICE).toMatch(/Do not paste real charts.*sent to an AI company.*OnCo does not store or log it/);
    expect(html).toContain("Search OnCo&#x27;s records");
  });
  it("puts the urgent notice above the answer, in the server's words", () => {
    const html = renderToStaticMarkup(<AnswerPanel state={{ kind: "done", written, urgent: true }} />);
    expect(html.indexOf("urgent care")).toBeLessThan(html.indexOf("What decides it"));
    expect(readFileSync(new URL("../../../src/lib/written-answer/intake.ts", import.meta.url), "utf8")).toContain(JSON.stringify(URGENT_NOTICE));
  });
});

describe("written answer: where the question goes", () => {
  it("keeps a handed-over question out of the request address", () => {
    const url = askUrl("Is A better than B?");
    expect(url.split("#")[0]).toBe("/ask");
    expect(takeQuestion("https://onco.jlast.io" + url)).toEqual({ question: "Is A better than B?", clean: "/ask" });
    expect(takeQuestion("https://onco.jlast.io/ask?q=old+link")).toEqual({ question: "old link", clean: "/ask" });
  });
  it("finds the HTTP address beside the query address", () => {
    expect(siteUrl("https://expert-gazelle-103.convex.cloud")).toBe("https://expert-gazelle-103.convex.site");
    expect(siteUrl("http://127.0.0.1:3210")).toBe("http://127.0.0.1:3211");
  });
  it("reads events that arrive in pieces", () => {
    const { events, rest } = readEvents('event: step\ndata: {"text":"a"}\n\nevent: beat\ndata: {}\n\nevent: ans');
    expect(events.map(e => e.event)).toEqual(["step", "beat"]);
    expect(rest).toBe("event: ans");
  });

  afterEach(() => vi.unstubAllGlobals());
  const run = async (response: Response) => {
    const states: AnswerState[] = [];
    const fetchStub = vi.fn(async (_url: string, _init: RequestInit) => response);
    vi.stubGlobal("fetch", fetchStub);
    await requestAnswer("https://site/written-answer", "my question", s => states.push(s), new AbortController().signal);
    return { states, call: fetchStub.mock.calls[0]! };
  };
  it("sends the question only in the body and ends with the answer", async () => {
    const { states, call } = await run(new Response(`event: urgent\ndata: {}\n\nevent: step\ndata: {"text":"Reading"}\n\nevent: answer\ndata: ${JSON.stringify(written)}\n\n`));
    expect(call[0]).not.toContain("question");
    expect(call[1]).toMatchObject({ method: "POST", body: '{"question":"my question"}', referrerPolicy: "no-referrer" });
    expect(states.at(-1)).toMatchObject({ kind: "done", urgent: true });
  });
  it("falls back when the budget is used up, the answer is held back or the stream breaks", async () => {
    expect((await run(new Response('{"message":"Budget used up."}', { status: 429 }))).states.at(-1)).toEqual({ kind: "stopped", message: "Budget used up.", edit: false, urgent: false });
    expect((await run(new Response('{"message":"Remove the date."}', { status: 422 }))).states.at(-1)).toMatchObject({ edit: true });
    expect((await run(new Response('event: failed\ndata: {"message":"Held back."}\n\n'))).states.at(-1)).toMatchObject({ kind: "stopped", message: "Held back." });
    expect((await run(new Response('event: step\ndata: {"text":"a"}\n\n'))).states.at(-1)).toMatchObject({ kind: "stopped" });
  });
});
