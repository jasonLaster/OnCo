"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { REGION_META, REGION_ORDER, useRegion, guessRegion } from "@/lib/region";
import { useT, type UiKey } from "@/lib/i18n/ui";

function GlobeIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3Z" /></svg>;
}

type CountryHit = { name: string; route: string; note: string };

/** Lower case, accents removed, so "reunion" finds La Réunion and "cote" finds Côte d'Ivoire. */
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Country search inside the globe menu. The seven regulator choices above it change what "approved" means; this
 * goes to a country's own page (/countries/<code>/), and every country has one. The list of names is the public
 * /api/v1/countries.json (about 27 KB), fetched the first time the menu opens, so it is in no page's own weight.
 * A territory covered inside another country's page (French Guiana in France) is found by its own name.
 */
function CountrySearch({ onGo }: { onGo: () => void }) {
  const { t } = useT();
  const [q, setQ] = useState("");
  const [all, setAll] = useState<CountryHit[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/v1/countries.json").then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((d: { countries: Array<{ iso2: string; name: string; region: string; route: string; parts?: Array<{ name: string; route: string }> }> }) => {
      if (!live) return;
      setAll(d.countries.flatMap((c) => [{ name: c.name, route: c.route, note: c.region }, ...(c.parts ?? []).map((p) => ({ name: p.name, route: p.route, note: c.name }))]));
    }).catch(() => { if (live) setAll([]); /* offline: the "All countries" link below still works */ });
    return () => { live = false; };
  }, []);
  const hits = useMemo(() => {
    const k = fold(q.trim());
    if (!k || !all) return [];
    const starts = all.filter((c) => fold(c.name).startsWith(k));
    const inside = all.filter((c) => !fold(c.name).startsWith(k) && fold(c.name).split(/[\s,()'-]+/).some((w) => w.startsWith(k)));
    return [...starts, ...inside].slice(0, 8);
  }, [q, all]);
  const searching = q.trim().length > 0;
  return (
    <div className="px-1 pb-1">
      <label className="block">
        <span className="kicker block px-1.5 pb-1">{t("region.find")}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("region.findPlaceholder")} autoComplete="off" spellCheck={false} data-onco-country-search
          onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) { window.location.assign(hits[0].route); onGo(); } }}
          className="w-full rounded-lg border border-border bg-background px-2.5 py-2 text-sm outline-none focus:border-accent" />
      </label>
      {searching && (
        <ul className="mt-1" aria-live="polite">
          {hits.map((h) => (
            <li key={h.route}><Link href={h.route} onClick={onGo} className="flex items-baseline justify-between gap-3 rounded-lg px-2.5 py-2 text-sm hover:bg-surface"><span className="min-w-0 truncate">{h.name}</span><span className="shrink-0 text-xs text-muted">{h.note}</span></Link></li>
          ))}
          {all && hits.length === 0 && <li className="px-2.5 py-2 text-sm text-muted">{t("region.findNone")}</li>}
        </ul>
      )}
      <Link href="/countries/" onClick={onGo} className="mt-1 block rounded-lg px-2.5 py-1.5 text-sm text-accent hover:bg-surface">{t("region.allCountries")} →</Link>
    </div>
  );
}

/** Header control: which country's regulator decides what "approved" means on this site. Not a language switch. */
export function RegionToggle() {
  const { region, setRegion } = useRegion();
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDoc); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const countryName = (r: string) => t(`country.${r}` as UiKey);
  const meta = region ? { label: countryName(region), regulator: REGION_META[region].regulator, flag: REGION_META[region].flag } : { label: t("region.global"), regulator: t("region.allRegulators"), flag: null };
  return (
    <div ref={box} className="relative flex items-center">
      <button type="button" data-onco-toggle="region" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={t("region.aria", { region: meta.label })} title={t("region.title", { region: meta.label, regulator: meta.regulator })}
        className="ctl px-2 gap-1.5">
        {/* A drawn globe rather than the emoji; flag and globe share one 20px glyph box, so the control keeps its width and centre whichever is showing. */}
        <span aria-hidden className="ctl-glyph">{meta.flag ?? <GlobeIcon />}</span>
        {region && <span className="ctl-label hidden sm:inline xl:hidden 2xl:inline">{region}</span>}
      </button>
      {open && (
        <div role="listbox" aria-label={t("region.listbox")} className="absolute end-0 top-full mt-1.5 z-50 card shadow-pop w-72 p-1.5 max-h-[calc(100dvh-var(--header-h)-1rem)] overflow-y-auto overscroll-contain max-sm:fixed max-sm:inset-x-3 max-sm:top-[calc(var(--header-h)+0.375rem)] max-sm:w-auto max-sm:max-h-[75vh] max-sm:overflow-y-auto">
          <CountrySearch onGo={() => setOpen(false)} />
          <div className="my-1 border-t border-border" />
          <div className="px-2.5 pt-1.5 pb-2 text-xs text-muted leading-snug">
            {t("region.intro").split("{approved}").map((part, i, arr) => <span key={i}>{part}{i < arr.length - 1 && <span className="font-medium text-foreground">{t("region.approved")}</span>}</span>)}
          </div>
          <button role="option" aria-selected={region === null} onClick={() => { setRegion(null); window.setTimeout(() => setOpen(false), 80); }} className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm hover:bg-surface ${region === null ? "bg-surface font-medium" : ""}`}>
            <span aria-hidden className="text-lg leading-none">🌐</span>
            <span className="min-w-0"><span className="block leading-snug">{t("region.global")}</span><span className="block text-xs text-muted leading-snug">{t("region.globalBlurb")}</span></span>
            {region === null && <span className="ms-auto text-xs text-accent">{t("selected")}</span>}
          </button>
          <button type="button" onClick={() => { setRegion(guessRegion()); window.setTimeout(() => setOpen(false), 80); }} className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm hover:bg-surface text-muted"><span aria-hidden className="text-lg leading-none">📍</span><span className="leading-snug">{t("region.useBrowser")}</span></button>
          <div className="my-1 border-t border-border" />
          {REGION_ORDER.map((r) => {
            const m = REGION_META[r];
            const on = r === region;
            return (
              <button key={r} role="option" aria-selected={on} onClick={() => { setRegion(r); window.setTimeout(() => setOpen(false), 80); }}
                className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm hover:bg-surface ${on ? "bg-surface font-medium" : ""}`}>
                <span aria-hidden className="text-lg leading-none">{m.flag}</span>
                <span className="min-w-0"><span className="block leading-snug">{countryName(r)}</span><span className="block text-xs text-muted leading-snug">{m.regulator}</span></span>
                {on && <span className="ms-auto text-xs text-accent">{t("selected")}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
