import { renderToString } from "react-dom/server";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import type { ClaimRow, EntityDetail, HistoryData, OverviewData, Row } from "../src/api";
import { EvidenceApp, ErrorBoundary } from "../src/evidence/EvidenceApp";
import { findBlogPost } from "../src/evidence/blogData";
import { findDocPage } from "../src/evidence/docsData";
import { entityDirectoryQueryArgs } from "../src/evidence/EntitiesDirectory";
import {
  parseAtlasNodeKey,
  pickDefaultSlice,
  resolveAtlasNodeKey,
} from "../src/evidence/atlasModel";
import {
  claimFilterForEntity,
  kindLabel,
  kindMeta,
  kindSlug,
  parseEntitiesParams,
} from "../src/evidence/entityModel";
import { parseEvidenceParams, parseEvidencePath, searchArgsFromState } from "../src/evidence/model";
import { SsrProvider, ssrQueryKey, type SsrPayload } from "../src/evidence/ssr";
import { text } from "../src/format";
import { createConvexHttpQuery, type ConvexQueryFn } from "./convexHttp";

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
    if (route.view === "home") {
      const overview = await query<OverviewData>("explorer:overview", {});
      record("overview", {}, overview);
      if (overview?.stats) fetchedPrimary = true;
      meta = {
        title: "OnCo · Total information dominance on cancer",
        description:
          "Every cancer, drug, target, trial, and paper in one linked graph, compiled into source-verified claims. Built to answer what works, for whom, and where the evidence stops.",
        canonicalPath: "/",
      };
    } else if (route.view === "blog") {
      fetchedPrimary = true;
      const slug = route.blogSlug ?? "";
      if (!slug) {
        meta = {
          title: "Blog · OnCo",
          description:
            "Evidence reviews and other writing from OnCo and the sites around it. Every figure links back to the study it comes from.",
          canonicalPath: "/blog",
        };
      } else {
        const post = findBlogPost(slug);
        if (post && post.body) {
          meta = {
            title: `${post.title} · OnCo Blog`,
            description: post.summary,
            canonicalPath: `/blog/${encodeURIComponent(post.slug)}`,
          };
        } else {
          status = 404;
          meta = {
            title: "Post not found · OnCo Blog",
            description: `Blog post ${slug} was not found in OnCo.`,
            canonicalPath: url.pathname,
          };
        }
      }
    } else if (route.view === "trials") {
      // Zero Convex reads during SSR: the client loads the static CDN index and fetches one spec only on selection.
      fetchedPrimary = true;
      const tid = route.trialId ?? "";
      meta = tid
        ? {
            title: `${tid} · Trial Protocol Specs · OnCo`,
            description:
              "Audited registry-stated trial eligibility limits, verbatim ClinicalTrials.gov quotes, and withheld passages. Checked by a second model, not by a clinician.",
            canonicalPath: `/trials/${encodeURIComponent(tid)}`,
          }
        : {
            title: "Trial Protocol Specs · OnCo",
            description:
              "Browse and filter audited ClinicalTrials.gov protocol limits (age, ECOG, kidney, cardiac, CNS, biomarkers) with source quotes. Reference index, not eligibility advice.",
            canonicalPath: "/trials",
          };
    } else if (route.view === "docs") {
      fetchedPrimary = true;
      const slug = route.docSlug ?? "";
      if (!slug) {
        meta = {
          title: "Claims engine docs · OnCo",
          description:
            "OnCo's technical documentation: architecture, ingestion, the argument graph, the reasoning kernel, the decision compiler, the Explorer and the evaluation registry.",
          canonicalPath: "/docs",
        };
      } else {
        const doc = findDocPage(slug);
        if (doc) {
          meta = {
            title: `${doc.title} · OnCo Docs`,
            description: doc.summary,
            canonicalPath: `/docs/${encodeURIComponent(doc.slug)}`,
          };
        } else {
          status = 404;
          meta = {
            title: "Doc not found · OnCo Docs",
            description: `Documentation page ${slug} was not found in OnCo.`,
            canonicalPath: url.pathname,
          };
        }
      }
    } else if (route.view === "entities" && route.entityId) {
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
        if (claimsSpec && (entitiesState.tab === "claims" || claimsSpec.knownTotal === undefined)) {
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
        : listArgs === "skip"
          ? Promise.resolve()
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
        const defaultSlice = slices.find(s => s.id === "tnbc-residual") ?? slices[0];
        const activeSlice = (route.sliceId ? slices.find(s => s.id === route.sliceId) : undefined) ?? defaultSlice;
        if (activeSlice) {
          const sliceArgs = { sliceId: activeSlice.id, kind: "decision-model", limit: 150 };
          const claimsArgs = { sliceId: activeSlice.id, sort: "priority" as const, limit: 80 };
          const decParam = url.searchParams.get("decision") || "";
          const flagshipIds: Record<string, string> = {
            "tnbc-residual": "tnbc-residual-adjuvant-decision",
            "myeloma-treatment": "myeloma-treatment-decision",
            "her2-residual": "her2-residual-adjuvant-decision",
            "prostate-localised": "prostate-localised-decision",
            "nsclc-early-local": "nsclc-early-local-decision",
          };
          const reportArgs = decParam
            ? { decisionId: decParam }
            : flagshipIds[activeSlice.id]
              ? { decisionId: flagshipIds[activeSlice.id]! }
              : { sliceId: activeSlice.id };
          const [sliceData, claimsData, serverReport] = await Promise.all([
            query("explorer:getSlice", sliceArgs),
            query("explorer:searchClaims", claimsArgs),
            query("explorer:getDecisionReport", reportArgs),
          ]);
          record("getSlice", sliceArgs, sliceData);
          record("searchClaims", claimsArgs, claimsData);
          record("getDecisionReport", reportArgs, serverReport);
          if (sliceData !== undefined || serverReport !== undefined) fetchedPrimary = true;
          meta = {
            title: `${activeSlice.title} · Clinical Decisions · OnCo`,
            description: `Structured clinical decision report and cited arguments for ${activeSlice.title}.`,
            canonicalPath: `/decisions/${encodeURIComponent(activeSlice.id)}`,
          };
        }
      }
    } else if (route.view === "graph") {
      const overview = await query<OverviewData>("explorer:overview", {});
      record("overview", {}, overview);
      const stats = overview?.stats;
      if (stats) {
        const defaultSlice = pickDefaultSlice(stats.slices, route.sliceId);
        const explicitKey = resolveAtlasNodeKey(route.sliceId, url.searchParams);
        let parsed = explicitKey ? parseAtlasNodeKey(explicitKey, defaultSlice?.id || "") : null;
        let focusedClaim: ClaimRow | undefined;

        if (!parsed && defaultSlice) {
          if (defaultSlice.decisions > 0) {
            const decArgs = { sliceId: defaultSlice.id, kind: "decision-model", limit: 150 };
            const decRes = await query<{ sliceId: string; sections: Record<string, Row[]> }>("explorer:getSlice", decArgs);
            record("getSlice", decArgs, decRes);
            if (decRes !== undefined) fetchedPrimary = true;
            const rows = decRes?.sections["decision-model"] ?? [];
            const chosen =
              (defaultSlice.id === "tnbc-residual"
                ? rows.find(r => text(r.body?.id) === "tnbc-residual-adjuvant-decision")
                : undefined) ?? rows[0];
            if (chosen) {
              const decId = text(chosen.body?.id) || chosen.key.split("/").pop() || chosen.key;
              parsed = parseAtlasNodeKey(`decision:${defaultSlice.id}/${decId}`);
            }
          } else {
            const sliceClaimsArgs = { sliceId: defaultSlice.id, sort: "priority" as const, limit: 20 };
            const sliceClaims = await query<{ items: ClaimRow[] }>("explorer:searchClaims", sliceClaimsArgs);
            record("searchClaims", sliceClaimsArgs, sliceClaims);
            if (sliceClaims !== undefined) fetchedPrimary = true;
            const items = sliceClaims?.items ?? [];
            focusedClaim = items.find(c => c.evidenceItems.length > 0 && c.decisions.length > 0) ?? items[0];
            if (focusedClaim) parsed = parseAtlasNodeKey(`claim:${focusedClaim.key}`);
          }
        }

        if (parsed?.kind === "claim") {
          const lookupArgs =
            parsed.sliceId && parsed.claimId
              ? { claimKey: `${parsed.sliceId}/${parsed.claimId}`, limit: 1 }
              : { claimId: parsed.claimId || parsed.id, limit: 1 };
          if (!focusedClaim) {
            const lookup = await query<{ items: ClaimRow[] }>("explorer:searchClaims", lookupArgs);
            record("searchClaims", lookupArgs, lookup);
            if (lookup !== undefined) fetchedPrimary = true;
            focusedClaim = lookup?.items?.[0];
          }
          if (focusedClaim) {
            const downArgs = { sliceId: focusedClaim.sliceId, q: focusedClaim.claimId, limit: 50 };
            const decArgs = { sliceId: focusedClaim.sliceId, kind: "decision-model", limit: 150 };
            const [downRes, decRes] = await Promise.all([
              query("explorer:searchClaims", downArgs),
              query("explorer:getSlice", decArgs),
            ]);
            record("searchClaims", downArgs, downRes);
            record("getSlice", decArgs, decRes);
            meta = {
              title: `${focusedClaim.statement.slice(0, 64)} · Graph · OnCo`,
              description: focusedClaim.statement,
              canonicalPath: `/graph?node=${encodeURIComponent(`claim:${focusedClaim.key}`)}`,
            };
          }
        } else if (parsed?.kind === "decision" || parsed?.kind === "card") {
          const sliceId = parsed.sliceId || defaultSlice?.id || "";
          if (sliceId) {
            const decArgs = { sliceId, kind: "decision-model", limit: 150 };
            const claimsArgs = { sliceId, sort: "priority" as const, limit: 120 };
            const targetDecId = parsed.decisionId || parsed.id;
            const reportArgs = targetDecId ? { decisionId: targetDecId } : { sliceId };
            const hasDec = Object.prototype.hasOwnProperty.call(
              queries,
              ssrQueryKey("getSlice", decArgs),
            );
            const [decRes, claimsRes, reportRes] = await Promise.all([
              hasDec
                ? Promise.resolve(undefined)
                : query<{ sliceId: string; sections: Record<string, Row[]> }>("explorer:getSlice", decArgs),
              query("explorer:searchClaims", claimsArgs),
              query("explorer:getDecisionReport", reportArgs),
            ]);
            if (!hasDec) {
              record("getSlice", decArgs, decRes);
              if (decRes !== undefined) fetchedPrimary = true;
            }
            record("searchClaims", claimsArgs, claimsRes);
            record("getDecisionReport", reportArgs, reportRes);
            if (claimsRes !== undefined || reportRes !== undefined) fetchedPrimary = true;
            meta = {
              title:
                parsed.kind === "card"
                  ? `Compiled Option Card · ${sliceId} · OnCo`
                  : `Decision Report & Graph · ${sliceId} · OnCo`,
              description: `Interactive clinical decision report and evidence graph for ${sliceId}.`,
              canonicalPath: `/graph?node=${encodeURIComponent(parsed.raw)}`,
            };
          }
        } else if (parsed?.kind === "entity") {
          const entityArgs = { entityId: parsed.id };
          const entity = await query<EntityDetail | null>("explorer:getEntity", entityArgs);
          record("getEntity", entityArgs, entity);
          if (entity !== undefined) fetchedPrimary = true;
          if (entity) {
            const e = entity.entity;
            const secondary: Promise<void>[] = [];
            if (e.kind === "paper" && e.pmid) {
              const prArgs = { pmid: e.pmid, onlyConflicts: false, limit: 200 };
              secondary.push(
                query("explorer:getPaperResults", prArgs).then(res => record("getPaperResults", prArgs, res)),
              );
            }
            const cArgs =
              e.kind === "paper" && e.pmid
                ? { pmid: e.pmid, limit: 40 }
                : e.kind === "drug"
                  ? { drug: e.entityId, limit: 40 }
                  : e.kind === "target"
                    ? { target: e.entityId, limit: 40 }
                    : e.kind === "cancer"
                      ? { cancer: e.entityId, limit: 40 }
                      : e.kind === "trial" && entity.linkedPmids.length
                        ? { pmids: entity.linkedPmids.slice(0, 10), limit: 40 }
                        : null;
            if (cArgs) {
              secondary.push(
                query("explorer:searchClaims", cArgs).then(res => record("searchClaims", cArgs, res)),
              );
            }
            if (secondary.length) await Promise.all(secondary);
            meta = {
              title: `${e.name} · Graph · OnCo`,
              description: e.tldr || `Explore references and backlinks for ${e.name} in the OnCo Graph.`,
              canonicalPath: `/graph?node=${encodeURIComponent(`entity:${e.entityId}`)}`,
            };
          }
        } else if (parsed?.kind === "result") {
          const revArgs = { kind: "paper-result", key: parsed.id };
          const rev = await query<HistoryData>("explorer:getRevisionHistory", revArgs);
          record("getRevisionHistory", revArgs, rev);
          if (rev !== undefined) fetchedPrimary = true;
          const pmid = text(rev?.body?.pmid) || parsed.id.split("/")[0] || "";
          if (pmid) {
            const paperArgs = { entityId: pmid };
            const prArgs = { pmid, onlyConflicts: false, limit: 150 };
            // Skip explorer:searchClaims during SSR for paper-result nodes: each uncached call reads ~1.1 MB
            // of Convex DB I/O and drives >95% of crawler burn on /graph?node=result:*. Human readers still
            // receive all citing claims immediately on hydration via AtlasGraph's live useQuery(api.searchClaims).
            const [pRes, prRes] = await Promise.all([
              query("explorer:getEntity", paperArgs),
              query("explorer:getPaperResults", prArgs),
            ]);
            record("getEntity", paperArgs, pRes);
            record("getPaperResults", prArgs, prRes);
          }
          meta = {
            title: `${text(rev?.body?.endpoint) || "Paper result"} · Graph · OnCo`,
            description: text(rev?.body?.population) || "Inspect paper result evidence links in the OnCo Graph.",
            canonicalPath: `/graph?node=${encodeURIComponent(parsed.raw)}`,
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
