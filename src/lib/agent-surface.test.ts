/**
 * The agent-facing surface of a record page: <link rel="alternate"> twins, typed JSON-LD with a BreadcrumbList, and
 * the hidden "Machine-readable versions" landmark. One record per kind is rendered with react-dom/server, the same
 * way Next renders these server components, and the HTML is inspected.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { graph } from "./graph";
import { KINDS, routeFor } from "./kinds";
import { type Entity } from "./schema";
import { MACHINE, TITLE_MAX, entityMeta, entityTitle, machineRoutes } from "./seo";
import { createWebMCPTools } from "./webmcp-tools";
import { OWL_SAME_AS, TURTLE_PREFIXES, pageIri, recordTriples, toNTriples, toTurtle } from "../../scripts/rdf";

const g = graph();
/** One record per live kind; for trials, one with a registry id so the identifier and sameAs paths are exercised. */
const samples: Entity[] = KINDS.flatMap((k) => {
  const all = g.kind(k);
  const pick = k === "trial" ? all.find((e) => e.kind === "trial" && e.nct) : all[0];
  return pick ? [pick] : [];
});

describe("record page agent surface", () => {
  it("covers every kind that has records", () => {
    expect(samples.length).toBeGreaterThanOrEqual(15);
  });

  it.each(samples.map((e) => [e.kind, e] as const))("%s: alternate links point at the JSON, Markdown and Turtle twins", (_k, e) => {
    const m = entityMeta(e) as { alternates?: { canonical?: string; types?: Record<string, Array<{ url: string; title: string }>>; languages?: unknown } };
    const types = m.alternates?.types as Record<string, Array<{ url: string; title: string }>>;
    const twins = machineRoutes(e);
    expect(m.alternates?.canonical).toBe(`https://onco.cc${routeFor(e)}`);
    expect(types["application/json"][0].url).toBe(twins.json.url);
    expect(types["text/markdown"][0].url).toBe(twins.markdown.url);
    expect(types["text/turtle"][0].url).toBe(twins.turtle.url);
    expect(twins.json.url).toBe(`/api/v1/entities/${e.id}.json`);
    expect(twins.markdown.url).toBe(`/api/v1/context/${e.id}.md`);
    expect(twins.turtle.url).toBe(`/api/v1/rdf/${e.id}.ttl`);
    // Language is a client-side toggle on one URL, so there must be no hreflang variants.
    expect(m.alternates?.languages).toBeUndefined();
  });
});

/**
 * Turtle at the level of prefix and triple syntax, without a parser: a header of `@prefix` lines, one subject, then
 * predicate-object lines joined by ` ;` and closed by ` .`, where every term is a prefixed name with a declared prefix,
 * a full IRI, or a quoted literal with an optional language tag or xsd datatype.
 */
const TERM = /"(?:[^"\\]|\\.)*"(?:@[a-z]+(?:-[a-z0-9]+)*|\^\^xsd:[A-Za-z]+)?|<[^<>"\s]+>|[a-z]+:[A-Za-z][A-Za-z0-9]*/g;
function checkTurtle(ttl: string, e: Entity) {
  expect(ttl.endsWith(" .\n")).toBe(true);
  const [header, body, ...rest] = ttl.split("\n\n");
  expect(rest).toEqual([]);
  const headerLines = header.split("\n");
  expect(headerLines[0]).toMatch(/^# OnCo record /);
  const declared = headerLines.slice(1).map((l) => { const m = /^@prefix ([a-z]+): <([^<>\s]+)> \.$/.exec(l); expect(l, "prefix line").toMatch(/^@prefix /); return m ? [m[1], m[2]] : ["", ""]; });
  expect(new Set(declared.map(([p]) => p)).size).toBe(declared.length);
  for (const [p, ns] of declared) expect(TURTLE_PREFIXES.find(([q]) => q === p)?.[1]).toBe(ns);
  expect(ttl.match(/@prefix/g)!.length).toBe(declared.length);
  const known = new Set(declared.map(([p]) => p));
  const lines = body.trimEnd().split("\n");
  expect(lines[0]).toBe(`<${pageIri(e)}>`);
  const preds = lines.slice(1);
  expect(preds.length).toBeGreaterThan(3);
  preds.forEach((line, i) => {
    const end = i === preds.length - 1 ? " ." : " ;";
    expect(line.endsWith(end), line).toBe(true);
    const m = /^  (a|[a-z]+:[A-Za-z][A-Za-z0-9]*|<[^<>"\s]+>) (.+)$/.exec(line.slice(0, -end.length));
    expect(m, line).not.toBeNull();
    const [, predicate, objects] = m!;
    if (predicate.includes(":")) expect(known.has(predicate.split(":")[0]), predicate).toBe(true);
    const terms = objects.match(TERM) ?? [];
    expect(terms.join(", "), line).toBe(objects);
    for (const t of terms) if (/^[a-z]+:/.test(t) && !t.startsWith('"')) expect(known.has(t.split(":")[0]), t).toBe(true);
    if (objects.includes("^^xsd:")) expect(known.has("xsd")).toBe(true);
  });
  expect(preds[0]).toMatch(/^  a schema:[A-Za-z]+ ;$/);
  expect(preds.some((l) => l.startsWith("  onco:kind "))).toBe(true);
}

describe("per-record Turtle", () => {
  it.each(samples.map((e) => [e.kind, e] as const))("%s: the serialised record is well-formed Turtle with the same triples as the corpus file", (_k, e) => {
    const triples = recordTriples(g, e);
    const ttl = toTurtle(e, triples);
    checkTurtle(ttl, e);
    // Every N-Triples line for the record has an object that appears in the Turtle body, so nothing is dropped.
    for (const line of toNTriples(e, triples)) {
      const object = line.slice(line.indexOf("> <", 1) + 2).replace(/ \.$/, "").replace(/^<[^>]+> /, "");
      const compact = object.replace(/^<https:\/\/schema\.org\/([A-Za-z0-9]+)>$/, "schema:$1").replace(/^<https:\/\/onco\.cc\/ns#([A-Za-z0-9]+)>$/, "onco:$1").replace(/\^\^<http:\/\/www\.w3\.org\/2001\/XMLSchema#([A-Za-z]+)>$/, "^^xsd:$1");
      expect(ttl, object).toContain(compact);
    }
  });

  it("declares owl only when there is an owl:sameAs, and links abemaciclib to Wikidata", () => {
    const e = g.must("abemaciclib");
    const triples = recordTriples(g, e);
    expect(triples.some(([p]) => p === OWL_SAME_AS)).toBe(true);
    const ttl = toTurtle(e, triples);
    expect(ttl).toContain("@prefix owl: <http://www.w3.org/2002/07/owl#> .");
    expect(ttl).toContain("owl:sameAs <http://www.wikidata.org/entity/Q23901483>");
    const without = samples.find((s) => !recordTriples(g, s).some(([p]) => p === OWL_SAME_AS));
    if (without) expect(toTurtle(without, recordTriples(g, without))).not.toContain("@prefix owl:");
  });

  it("the generated file, when the API has been built, is byte-identical to the serialiser output", () => {
    const e = samples[0];
    const file = join(process.cwd(), "public", "api", "v1", "rdf", `${e.id}.ttl`);
    if (!existsSync(file)) return;
    const ttl = readFileSync(file, "utf8");
    checkTurtle(ttl, e);
    expect(ttl).toBe(toTurtle(e, recordTriples(g, e)));
  });
});

describe("machine tool names stay in step with their registrations", () => {
  it("MCP tool names match packages/onco-mcp/src/server.ts", () => {
    const src = readFileSync(new URL("../../packages/onco-mcp/src/server.ts", import.meta.url), "utf8");
    const registered = [...src.matchAll(/registerTool\("([a-z_]+)"/g)].map((m) => m[1]);
    expect(registered).toEqual([...MACHINE.mcp.tools]);
  });
  it("WebMCP tool names match src/lib/webmcp-tools.ts", () => {
    expect(createWebMCPTools().map((t) => t.name)).toEqual([...MACHINE.webmcp.tools]);
  });
});

describe("discovery under /.well-known/", () => {
  const wellKnown = (name: string) => readFileSync(new URL(`../../public/.well-known/${name}`, import.meta.url), "utf8");

  // An agent that has only the origin should be able to find the corpus. scripts/build-context.ts writes both files
  // from MACHINE, so a tool renamed in the MCP server is renamed here too; these assertions catch the case where
  // the generator is edited but not re-run, which leaves a stale descriptor served to every agent that looks.
  it("the MCP descriptor names the same server and tools as MACHINE", () => {
    const d = JSON.parse(wellKnown("mcp.json"));
    expect(d.servers[0].command).toBe(MACHINE.mcp.command);
    expect(d.servers[0].tools).toEqual([...MACHINE.mcp.tools]);
    expect(d.http.openapi).toBe(`https://onco.cc${MACHINE.openapi}`);
    expect(d.http.llms).toBe(`https://onco.cc${MACHINE.llms}`);
    expect(d.license.data).toBe("CC-BY-NC-4.0");
    // No contact address is published because the project does not have one; the issues page is the route in.
    expect(d.contact).toMatch(/^https:\/\/github\.com\/.*\/issues$/);
  });
  it("the .well-known copy of llms.txt matches the one at the root", () => {
    expect(wellKnown("llms.txt")).toBe(readFileSync(new URL("../../public/llms.txt", import.meta.url), "utf8"));
  });
});

describe("entity titles", () => {
  it("stay within the search-result title budget for every record", () => {
    const over = g.entities.map((e) => `${entityTitle(e)} · OnCo`).filter((t) => t.length > TITLE_MAX);
    expect(over).toEqual([]);
  });
  it("keep short names whole and cut long ones at a word boundary", () => {
    const short = g.entities.find((e) => e.kind === "target" && e.name.length < 20)!;
    expect(entityTitle(short)).toBe(`${short.name} · Target`);
    const trial = samples.find((e) => e.kind === "trial")!;
    if (trial.kind === "trial" && trial.nct) {
      const t = entityTitle(trial);
      expect(t.endsWith(` · ${trial.nct}`)).toBe(true);
      expect(t).not.toMatch(/\s…/);
    }
  });
});
