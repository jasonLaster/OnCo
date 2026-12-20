import { renderToString } from "react-dom/server";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import type { ClaimRow, EntityDetail, OverviewData, Row } from "../src/api";
import { EvidenceApp, ErrorBoundary } from "../src/evidence/EvidenceApp";
import { entityDirectoryQueryArgs } from "../src/evidence/EntitiesDirectory";
import { GRAPH_SECTIONS, type GraphSection } from "../src/evidence/GraphView";
import {
  claimFilterForEntity,
  kindLabel,
  kindMeta,
  kindSlug,
  parseEntitiesParams,
} from "../src/evidence/entityModel";
import { parseEvidenceParams, parseEvidencePath, searchArgsFromState } from "../src/evidence/model";
import { SsrProvider, ssrQueryKey, type SsrPayload } from "../src/evidence/ssr";
import { createConvexHttpQuery, type ConvexQueryFn } from "./convexHttp";

const VALID_GRAPH_SECTIONS = new Set<string>(GRAPH_SECTIONS.map(s => s.id));
const DEFAULT_ORIGIN = "https://onco.jlast.io";

interface SsrMeta {
  title: string;
  description: string;
  canonicalPath: string;
}

export interface SsrRenderResult {
  status: number;
  html: string;
  cacheControl: string;
  ssrHit: boolean;
  durationMs: number;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

function truncateDesc(raw: string, max = 180): string {
  const clean = raw.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).trimEnd() + "…";
}

function injectIntoTemplate(
  template: string,
  meta: SsrMeta,
  origin: string,
  appHtml: string,
  payload: SsrPayload,
): string {
  const canonicalUrl = `${origin}${meta.canonicalPath}`;
  const headTags = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(truncateDesc(meta.description))}" />`,
    `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(truncateDesc(meta.description))}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  ].join("\n    ");

  let html = template.replace(/<title>[^<]*<\/title>/, () => headTags);
  html = html.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);
  const scriptTag = `<script id="__ONCO_SSR__" type="application/json">${safeJsonForScript(payload)}</script>`;
  html = html.replace("</body>", () => `${scriptTag}\n  </body>`);
  return html;
}

export async function renderEvidenceSsr(opts: {
  requestUrl: string;
  template: string;
  convexUrl: string;
  origin?: string;
  queryFn?: ConvexQueryFn;
  timeoutMs?: number;
}): Promise<SsrRenderResult> {
  const t0 = performance.now();
  const origin = (opts.origin || DEFAULT_ORIGIN).replace(/\/+$/, "");
  const fullUrl = opts.requestUrl.startsWith("http")
    ? opts.requestUrl
    : `${origin}${opts.requestUrl.startsWith("/") ? opts.requestUrl : "/" + opts.requestUrl}`;

  const url = new URL(fullUrl);
  const route = parseEvidencePath(url.pathname);
  const state = parseEvidenceParams(url.searchParams);
  const entitiesState = parseEntitiesParams(url.searchParams);
  const query = opts.queryFn ?? createConvexHttpQuery(opts.convexUrl, opts.timeoutMs ?? 2800);

  const queries: Record<string, unknown> = {};
  const record = (name: string, args: Record<string, unknown>, value: unknown) => {
    if (value !== undefined) {
      queries[ssrQueryKey(name, args)] = value;
    }
  };

  let status = 200;
  let meta: SsrMeta = {
    title: "Claims & Evidence · OnCo",
    description:
      "Inspect structured oncology claims, primary clinical estimates, verbatim source passages, and open objections.",
    canonicalPath: url.pathname === "/" ? "/" : "/claims",
  };
  let fetchedPrimary = false;

  try {
    if (route.view === "entities" && route.entityId) {
      const entityArgs = { entityId: route.entityId };
      const [overview, entity] = await Promise.all([
        query<OverviewData>("explorer:overview", {}),
        query<EntityDetail | null>("explorer:getEntity", entityArgs),
      ]);
      record("overview", {}, overview);
      if (entity !== undefined) {
        record("getEntity", entityArgs, entity);
        fetchedPrimary = true;
      }

      if (entity === null) {
        status = 404;
        meta = {
          title: `Entity not found · OnCo`,
          description: `Entity ${route.entityId} was not found in the live OnCo index.`,
          canonicalPath: url.pathname,
        };
      } else if (entity) {
        meta = {
          title: `${entity.entity.name} · ${kindLabel(entity.entity.kind)} · OnCo`,
          description:
            entity.entity.tldr ||
            `${entity.entity.name} (${kindLabel(entity.entity.kind)}) in the OnCo oncology evidence index.`,
          canonicalPath: `/entities/${encodeURIComponent(kindSlug(entity.entity.kind))}/${encodeURIComponent(entity.entity.entityId)}`,
        };

        const secondary: Promise<void>[] = [];
        const claimsSpec = claimFilterForEntity(
          entity.entity,
          entity.payload,
          entity.linkedPmids,
          overview?.stats?.claimFacets,
        );
        if (claimsSpec) {
          const claimsArgs = {
            ...claimsSpec.queryArgs,
            limit: entitiesState.tab === "claims" ? claimsSpec.queryArgs.limit ?? 40 : 1,
          };
          secondary.push(
            query("explorer:searchClaims", claimsArgs).then(res => {
              record("searchClaims", claimsArgs, res);
            }),
          );
        }
        const activePmid =
          entitiesState.pmid || (entity.entity.kind === "paper" ? entity.entity.pmid ?? "" : "");
        if (entitiesState.tab === "results" && activePmid) {
          const paperArgs = { pmid: activePmid, onlyConflicts: false, limit: 300 };
          secondary.push(
            query("explorer:getPaperResults", paperArgs).then(res => {
              record("getPaperResults", paperArgs, res);
            }),
          );
        }
        if (secondary.length) await Promise.all(secondary);
      }
    } else if (route.view === "entities") {
      const activeKind = route.entityKind ?? "";
      const { isPayloads, effectiveKind, payloadArgs, listArgs } = entityDirectoryQueryArgs(
        activeKind,
        entitiesState,
      );
      const primaryPromise = isPayloads
        ? query("explorer:searchEntities", payloadArgs).then(res => {
            record("searchEntities", payloadArgs, res);
            if (res !== undefined) fetchedPrimary = true;
          })
        : query("explorer:searchEntities", listArgs).then(res => {
            record("searchEntities", listArgs, res);
            if (res !== undefined) fetchedPrimary = true;
          });

      const [overview] = await Promise.all([query<OverviewData>("explorer:overview", {}), primaryPromise]);
      record("overview", {}, overview);

      const km = effectiveKind && !isPayloads ? kindMeta(effectiveKind) : undefined;
      meta = {
        title: isPayloads
          ? "Payloads · OnCo Entities"
          : km
            ? `${km.plural} · OnCo Entities`
            : "Entities · OnCo",
        description: isPayloads
          ? "Explore antibody-drug conjugate payload families across live ledger claims, chemical observations, and linked drugs."
          : km?.blurb ??
            "Browse oncology trials, papers, drugs, targets, cancers, and institutions linked to structured evidence.",
        canonicalPath: activeKind ? `/entities/${encodeURIComponent(activeKind === "payloads" ? "payloads" : kindSlug(activeKind))}` : "/entities",
      };
    } else if (route.view === "decisions") {
      const overview = await query<OverviewData>("explorer:overview", {});
      record("overview", {}, overview);
      const stats = overview?.stats;
      if (stats) {
        const slices = [...stats.slices]
          .filter(s => s.decisions > 0)
          .sort((a, b) => b.decisions - a.decisions || b.claims - a.claims || a.id.localeCompare(b.id));
        const activeSlice = (route.sliceId ? slices.find(s => s.id === route.sliceId) : undefined) ?? slices[0];
        if (activeSlice) {
          const sliceArgs = { sliceId: activeSlice.id, kind: "decision-model", limit: 150 };
          const sliceData = await query("explorer:getSlice", sliceArgs);
          record("getSlice", sliceArgs, sliceData);
          if (sliceData !== undefined) fetchedPrimary = true;
          meta = {
            title: `${activeSlice.title} · Clinical Decisions · OnCo`,
            description: `Structured clinical decision models and cited arguments for ${activeSlice.title}.`,
            canonicalPath: `/decisions/${encodeURIComponent(activeSlice.id)}`,
          };
        }
      }
    } else if (route.view === "graph") {
      const overview = await query<OverviewData>("explorer:overview", {});
      record("overview", {}, overview);
      const stats = overview?.stats;
      const graphSectionRaw = url.searchParams.get("section") ?? "graph";
      const section: GraphSection = VALID_GRAPH_SECTIONS.has(graphSectionRaw)
        ? (graphSectionRaw as GraphSection)
        : "graph";

      if (stats) {
        const slices = [...stats.slices].sort((a, b) => b.claims - a.claims || a.id.localeCompare(b.id));
        const slice = (route.sliceId ? slices.find(s => s.id === route.sliceId) : undefined) ?? slices[0];
        if (slice) {
          const sliceClaimsArgs = { sliceId: slice.id, sort: "priority" as const, limit: 60 };
          const fetches: Promise<void>[] = [];
          let sliceClaimsItems: ClaimRow[] = [];

          fetches.push(
            query<{ items: ClaimRow[] }>("explorer:searchClaims", sliceClaimsArgs).then(res => {
              record("searchClaims", sliceClaimsArgs, res);
              if (res !== undefined) {
                fetchedPrimary = true;
                sliceClaimsItems = res.items ?? [];
              }
            }),
          );
          if ((section === "graph" || section === "decision-model") && slice.decisions > 0) {
            const decArgs = { sliceId: slice.id, kind: "decision-model", limit: 150 };
            fetches.push(
              query<{ sliceId: string; sections: Record<string, Row[]> }>("explorer:getSlice", decArgs).then(
                res => {
                  record("getSlice", decArgs, res);
                },
              ),
            );
          }
          if (section === "defeater" || section === "cohort" || section === "binding") {
            const secArgs = { sliceId: slice.id, kind: section, limit: 150 };
            fetches.push(
              query("explorer:getSlice", secArgs).then(res => {
                record("getSlice", secArgs, res);
              }),
            );
          }
          await Promise.all(fetches);

          const requestedClaimId = url.searchParams.get("claim") ?? "";
          const activeClaimId = requestedClaimId || sliceClaimsItems[0]?.claimId || "";
          const secondary: Promise<void>[] = [];
          if (activeClaimId && !sliceClaimsItems.some(c => c.claimId === activeClaimId)) {
            const directArgs = { sliceId: slice.id, claimId: activeClaimId, limit: 1 };
            secondary.push(
              query("explorer:searchClaims", directArgs).then(res => {
                record("searchClaims", directArgs, res);
              }),
            );
          }
          if (section === "graph" && activeClaimId) {
            const downArgs = { sliceId: slice.id, q: activeClaimId, limit: 50 };
            secondary.push(
              query("explorer:searchClaims", downArgs).then(res => {
                record("searchClaims", downArgs, res);
              }),
            );
          }
          if (secondary.length) await Promise.all(secondary);

          meta = {
            title: `${slice.title} · Reasoning Graph · OnCo`,
            description: `Explore upstream evidence, claims, objections, and downstream clinical decisions for ${slice.title}.`,
            canonicalPath: `/graph/${encodeURIComponent(slice.id)}`,
          };
        }
      }
    } else {
      const listArgs = searchArgsFromState(state);
      const [overview, listData] = await Promise.all([
        query<OverviewData>("explorer:overview", {}),
        query<{ items: ClaimRow[]; totalMatched: number }>("explorer:searchClaims", listArgs),
      ]);
      record("overview", {}, overview);
      if (listData !== undefined) {
        record("searchClaims", listArgs, listData);
        fetchedPrimary = true;
      }

      const items = listData?.items ?? [];
      let selected: ClaimRow | undefined = state.claim
        ? items.find(r => r.key === state.claim)
        : state.claimId
          ? items.find(r => r.claimId === state.claimId)
          : undefined;

      if ((state.claim || state.claimId) && listData && !selected) {
        const directArgs = {
          claimKey: state.claim || undefined,
          claimId: !state.claim && state.claimId ? state.claimId : undefined,
          limit: 1,
        };
        const directData = await query<{ items: ClaimRow[] }>("explorer:searchClaims", directArgs);
        record("searchClaims", directArgs, directData);
        selected = directData?.items?.[0];
      }

      if (selected) {
        meta = {
          title: `${selected.statement.slice(0, 64)} · OnCo Evidence`,
          description: selected.statement,
          canonicalPath: `/claims?claim=${encodeURIComponent(selected.key)}`,
        };
      }
    }

    if (!fetchedPrimary) {
      return {
        status: 200,
        html: opts.template,
        cacheControl: "no-store",
        ssrHit: false,
        durationMs: Math.round(performance.now() - t0),
      };
    }

    const payload: SsrPayload = { url: fullUrl, queries };
    const ssrClient = new ConvexReactClient(opts.convexUrl);
    const appHtml = renderToString(
      <ConvexProvider client={ssrClient}>
        <SsrProvider value={payload}>
          <ErrorBoundary convexUrl={opts.convexUrl}>
            <EvidenceApp initialUrl={fullUrl} />
          </ErrorBoundary>
        </SsrProvider>
      </ConvexProvider>,
    );

    const hasSearchOrCursor = Boolean(url.searchParams.get("q") || url.searchParams.get("cursor"));
    const cacheControl =
      status === 404 || hasSearchOrCursor
        ? "public, max-age=0, s-maxage=30, stale-while-revalidate=120"
        : "public, max-age=0, s-maxage=120, stale-while-revalidate=3600";

    return {
      status,
      html: injectIntoTemplate(opts.template, meta, origin, appHtml, payload),
      cacheControl,
      ssrHit: true,
      durationMs: Math.round(performance.now() - t0),
    };
  } catch {
    return {
      status: 200,
      html: opts.template,
      cacheControl: "no-store",
      ssrHit: false,
      durationMs: Math.round(performance.now() - t0),
    };
  }
}
