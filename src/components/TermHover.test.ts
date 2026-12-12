// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, createElement as h, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot, type Root } from "react-dom/client";
import { TermHover, type TermHoverRef } from "./TermHover";
import { roundMesh } from "./Wireframe3DMesh";

/**
 * The page carries only a record's id, name and kind for each hover; the TL;DR is fetched from
 * /api/v1/entities/<id>.json when the popover opens. These tests hold what that must not cost the reader: the
 * summary still appears, one request per record, and something useful with no connection.
 */
const record = (id: string, tldr: string) => new Response(JSON.stringify({ entity: { id, kind: "term", name: id, tldr, summary: "s" }, route: `/terms/${id}/`, neighbours: {} }), { status: 200 });

const roots: Root[] = [];
beforeAll(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; });
afterEach(async () => {
  await act(async () => { for (const r of roots.splice(0)) r.unmount(); });
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function mount(el: ReactElement) {
  vi.useFakeTimers();
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  roots.push(root);
  await act(async () => { root.render(el); });
  return container;
}
const hover = (term: TermHoverRef) => h(TermHover, { term, children: term.name });
const open = async (trigger: Element) => {
  await act(async () => { trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })); });
  await act(async () => { await vi.advanceTimersByTimeAsync(200); });
};
const escape = (trigger: Element) => act(async () => { trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
const popover = () => document.querySelector('[role="tooltip"]');

describe("TermHover", () => {
  it("renders the focusable term alone on the server, with no summary and no popover", () => {
    const html = renderToStaticMarkup(hover({ id: "receptor", name: "Receptor" }));
    expect(html).toBe('<span><span tabindex="0" role="button" class="term-hover">Receptor</span></span>');
  });

  it("asks for nothing until it opens, then shows the summary and links the page; a record is requested once", async () => {
    const fetch = vi.fn(async () => record("ssr-once", "What it is, in two sentences."));
    vi.stubGlobal("fetch", fetch);
    const term = { id: "ssr-once", name: "Once" };
    const c = await mount(h("p", null, hover(term), " and ", hover(term)));
    expect(fetch).not.toHaveBeenCalled();
    const [first, second] = c.querySelectorAll(".term-hover");
    await open(first);
    expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/v1/entities/ssr-once.json");
    expect(popover()!.textContent).toContain("What it is, in two sentences.");
    expect(popover()!.querySelector("a")!.getAttribute("href")).toMatch(/^\/terms\/ssr-once\/?$/);
    expect(popover()!.querySelector("a")!.textContent).toBe("Glossary page →");
    expect(first.getAttribute("aria-describedby")).toBe("term-ssr-once");
    await escape(first);
    expect(popover()).toBeNull();
    await open(second);
    expect(popover()!.textContent).toContain("What it is, in two sentences.");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("opens from the keyboard, and links another kind to its own route", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => record("some-drug", "A medicine.")));
    const c = await mount(hover({ id: "some-drug", name: "Some drug", kind: "drug" }));
    await act(async () => { c.querySelector<HTMLElement>(".term-hover")!.focus(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(200); });
    expect(popover()!.textContent).toContain("A medicine.");
    expect(popover()!.querySelector("a")!.getAttribute("href")).toMatch(/^\/drugs\/some-drug\/?$/);
    expect(popover()!.querySelector("a")!.textContent).toBe("Open page →");
  });

  it("keeps the name and the link when the record cannot be loaded, and tries again on the next opening", async () => {
    const fetch = vi.fn<() => Promise<Response>>().mockRejectedValueOnce(new TypeError("offline")).mockImplementation(async () => record("later", "Loaded on the second try."));
    vi.stubGlobal("fetch", fetch);
    const c = await mount(hover({ id: "later", name: "Later" }));
    const trigger = c.querySelector(".term-hover")!;
    await open(trigger);
    expect(popover()!.textContent).toContain("Later");
    expect(popover()!.textContent).toContain("could not be loaded");
    expect(popover()!.querySelector("a")).not.toBeNull();
    await escape(trigger);
    await open(trigger);
    expect(popover()!.textContent).toContain("Loaded on the second try.");
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe("roundMesh", () => {
  it("rounds vertices and label anchors to three decimals and leaves the rest alone", () => {
    const mesh = { points: [[0.123456, -1.999999, 2.379888747368793]] as [number, number, number][], segments: [[0, 0]] as [number, number][], labels: [{ at: [0.1000001, 0, 0] as [number, number, number], text: "a" }] };
    expect(roundMesh(mesh)).toEqual({ points: [[0.123, -2, 2.38]], segments: [[0, 0]], labels: [{ at: [0.1, 0, 0], text: "a" }] });
    expect(mesh.points[0][0]).toBe(0.123456);
  });
});
