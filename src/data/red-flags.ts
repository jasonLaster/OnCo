import { siteContentData } from "@/lib/convex-site";

/**
 * Red-flag "when to call" cards, keyed by drug id and/or by a regular expression over `drug.modality`.
 *
 * Each flag names the symptom, the threshold as the source phrases it, the action tier and the source.
 * Sources are boxed warnings and Warnings and Precautions in the US prescribing information (DailyMed
 * or accessdata.fda.gov), the ASCO immune-related adverse events guideline, the ASTCT consensus grading
 * for CRS and ICANS, and NICE CG151 for the fever rule. Nothing here is a number without a source.
 *
 * `general` applies to everyone on systemic anticancer treatment and is always shown first.
 *
 * Verifying a source URL before you cite it. A status code is not proof either way. A CMS that has
 * lost a file answers a `.pdf` request with an HTML "page not found" page, sometimes with a 200 and
 * sometimes with a 404 (the retired UKONS triage URL, `ukons.org/site/assets/files/1134/...`, serves
 * a 43 KB HTML page with a 404). So check the content type and the size, not the status:
 *     curl -sL -o /dev/null -w '%{http_code} %{content_type} %{size_download}\n' <url>
 * A PDF citation must report `application/pdf` and a plausible size; anything answering `text/html`
 * is a soft 404 however healthy the status looks. `scripts/check-links.ts` applies the same rule to
 * every URL here (exported as `redFlagSourceUrls`): a `.pdf` URL that answers with HTML is recorded
 * as broken, so the weekly link check catches the next move on its own.
 */
export type RedFlagAction = "call-today" | "call-now" | "emergency";

export type RedFlag = {
  symptom: string;
  threshold: string;
  action: RedFlagAction;
  source: { label: string; url: string };
  /**
   * Care protocols (records of kind `protocol`) that manage what this line warns of, so the protocol's page can show
   * the line and a red card reaches the protocol. Only where the protocol's own population covers this treatment:
   * a blistering rash is not linked to the skin-care protocol, which puts severe reactions outside its scope.
   */
  protocols?: string[];
};

export type RedFlagSet = {
  id: string;
  /** Class name shown on the card, e.g. "Immune checkpoint inhibitors". */
  label: string;
  /** Exact product ids this set applies to. */
  drugIds?: string[];
  /** Regular expression source tested (case-insensitive) against `drug.modality`. */
  modalityRe?: string;
  /** Cancer ids this set applies to whatever the treatment: emergencies of the disease itself (a blocked bile duct, a stent). */
  cancerIds?: string[];
  /** Entity ids the cards of a cancer-scoped set link to (a technology such as biliary stenting, or the care protocol that manages the emergency); the cancer itself when empty. */
  concernIds?: string[];
  /** When the risk is highest, if the label states a window. */
  window?: string;
  flags: RedFlag[];
};

const _data = siteContentData<{
  ACTION_LABEL: Record<RedFlagAction, string>;
  GENERAL_RED_FLAGS: RedFlagSet;
  redFlagSets: RedFlagSet[];
}>("clinical-guide/red-flags");

export const ACTION_LABEL: Record<RedFlagAction, string> = _data.ACTION_LABEL;
export const GENERAL_RED_FLAGS: RedFlagSet = _data.GENERAL_RED_FLAGS;
export const redFlagSets: RedFlagSet[] = _data.redFlagSets;

const label = (query: string) => ({ label: `US prescribing information (DailyMed: ${query})`, url: `https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=${encodeURIComponent(query)}` });

/** Cancer-scoped sets: the emergencies of the disease itself, independent of any product. */
export function redFlagsForCancerId(cancerId: string): RedFlagSet[] {
  return redFlagSets.filter((s) => s.cancerIds?.includes(cancerId));
}

/** Every red-flag set that applies to a product: matched by id, then by modality. `general` and cancer-scoped sets are not included. */
export function redFlagsFor(drugId: string, modality?: string): RedFlagSet[] {
  const m = (modality ?? "").toLowerCase();
  return redFlagSets.filter((s) => s.drugIds?.includes(drugId) || (s.modalityRe && m && new RegExp(s.modalityRe, "i").test(m)));
}

/**
 * Every distinct source cited by a red-flag row, for the weekly link check (`scripts/check-links.ts`).
 * Red-flag rows are not corpus entities, so they are invisible to the entity-walking collector; without
 * this export a dead urgent-advice citation is never noticed. See the note at the top of this file on
 * verifying a PDF source properly.
 */
export function redFlagSources(): { label: string; url: string }[] {
  const byUrl = new Map<string, { label: string; url: string }>();
  for (const s of [GENERAL_RED_FLAGS, ...redFlagSets]) for (const f of s.flags) if (!byUrl.has(f.source.url)) byUrl.set(f.source.url, f.source);
  return [...byUrl.values()].sort((a, b) => a.url.localeCompare(b.url));
}

/** The URLs of `redFlagSources()`, in the same order. */
export const redFlagSourceUrls = (): string[] => redFlagSources().map((s) => s.url);
