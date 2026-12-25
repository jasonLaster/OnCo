# Launch checklist (owner away 10 to 15 September 2026)

> Historical record, September 2026. Current reference: [documentation index](README.md).

The owner returns in five days and expects the site ready to launch and maximised. Every improvement tick
(30-minute cron) should pick the next unchecked item, ship it through the gated chain, and tick it here.

## Ship chain (never skip)
changelog-sync with the commit subject → validate → typecheck → lint → test → `npm run build:api` (the generated files) → commit → `git push origin HEAD` → `vercel deploy --prod --yes --archive=tgz` → verify the alias serves the round's check pages with 200 (up to 30 minutes; the CLI log can drop while the remote build continues).
Decided 25 Sept 2026: the local `next build` is no longer part of the chain. Vercel builds from source and a failed remote build never aliases, so the site cannot regress from a build error; the local build cost about 25 minutes and 9 GB of disk per chain and caused the 21 Sept memory crash. The template is /tmp/drafts/chain-template.sh (recreate from this section after a reboot): `chain-template.sh <n> "<subject>" <check page paths...>`.
Merge finished worktree agents before the chain; never `cd` into a worktree; never `vercel link`.

## Proposals bot: what merges itself and what waits (23 Sept 2026)
The nightly bot (`.github/workflows/propose.yml`) now has two outputs from one decision. EU rows for
`src/data/regional-approvals.ts` merge themselves when every check passes: `scripts/apply-proposals.ts` reads each EMA
medicine page (the page's status field and its dates, not the snapshot diff), matches the product by exact INN, brand or
alias only, maps Authorised, Withdrawn, Application withdrawn and Refused to the file's helpers (A/C, W, R), drops what
is already on main, writes through `scripts/lib/regional-approvals-io.ts` (round trip tested to be a no-op, so no
neighbouring row can be swallowed), and the run validates, typechecks and tests (every written row's page re-read)
before squash-merging the `bot/proposals-auto` pull request, as the weekly maintenance does. Everything else lands on
the `needs-review` pull request (`bot/proposals`) with the reason on each line: no exact match or several, biosimilar
or generic (an additional product, never a missing approval), Revoked, Expired, Lapsed, a pending CHMP opinion, a page
that could not be read, or a hand-written row that disagrees. FDA notices, trial status changes and HTA verdicts stay
review-only because their sources have no status field to quote. Re-decide any past bot PR with
`npx tsx scripts/apply-proposals.ts --from=<its public/proposals/latest.json>`; PR 55's 60 rows gave 0 auto, 53 already
on main, 7 residue. PR 74 (24 Sept) carried 21 EMA residue rows: 6 applied by hand under a dated comment in
regional-approvals.ts (Revoked and Expired became W() with the register wording in the note; two positive CHMP opinions
became UR(); no new helper, two rows do not justify one), 15 were non-cancer medicines or pending and stay closed as no
change.

## Owner asks in flight (agents)
- [x] Accurate 3D molecules (ball and stick) and protein ribbons (Molecule3D): merged 10 Sept, deploying
- [x] Complementary approaches with evidence grades; hair-loss page under Living with cancer: merged 10 Sept
- [x] Whole-site language switch (chrome dictionary, 8 languages, RTL for Arabic): merged 10 Sept; new nav items need entries in src/lib/i18n/nav/*.ts or the i18n test fails
- [x] Graph explorer redesign (SVG, kind icons, side panel): merged 10 Sept
- [x] MCP server and CLI (packages/onco-cli, packages/onco-mcp), /api/ section, docs/ACCESS.md: live 10 Sept; owner publishes to npm (name clash with mcp/package.json "onco-mcp" to resolve)
- [x] Homepage front schematics quality (renderer depth cues, mesh rework): merged 10 Sept
- [x] Completeness denominators per kind (/completeness/, roadmap panel, fetch:universe): merged 10 Sept, 28 denominators, headline 841 of 2,578 listed items
- [x] India deep dive (institutions, companies, CDSCO region, trials, people, /countries/in/): merged 10 Sept
- [x] China deep dive (/countries/cn/, 20 drugs, 20 companies, 18 trials, 17 people): merged 10 Sept
- [ ] Glossary Wikipedia links and aliases; schematics wave 3; KOL people; research leaders batches; summaries chunks; portraits (wired and live 10 Sept, 77 photos)

## Owner asks of 22 Sept 2026
- [x] Column headers open each column's filter on every browser table (ColumnFilter, FilterableTable): chain 96
- [x] Tumour testing: scope and sample card grids with laboratory logos, filterable tests table: chain 96
- [x] Edge (/edge/, feed.xml, feed.json): chain 96
- [x] Idea rankings (/ideas/rankings/) and corpus rankings (/rankings/): chain 96; Most wanted hidden until votes exist
- [x] Pagination for /explore/, /for-me/, /navigator/: chain 96; /explained/ lazy explainer bodies, then sections paged at 10 rows with a noscript list of the rest (1,135 KB to 561 KB of markup)
- [x] Content roadmap (docs/CONTENT-ROADMAP.md, `npm run content:gaps`): chain 96; waves 1 and 2 running
- [x] Cancer map DAG (/cancers/map/, graph.json): chain 97
- [x] Every hand-written table with ten or more rows on the shared filter (docs/TABLES.md): chain 97; seven heavy pages page their rows from /api/v1/tables/ since chain 98
- [x] Content waves 1 to 3 and 5 to 7 (registry outcomes, cited DOI papers, trials for drugs and technologies): chains 97 to 104; wave 4 (278 cancer pages) waits for the owner's taxonomy call
- [x] Heavy pages page their rows: explained, eleven kind browsers, seven hand-written tables, idea rankings: chains 98 to 104 (budgets in src/app/heavy-pages.test.ts)
- [x] Glossary: 75 terms recorded as having no Wikipedia article; gauge explained: chain 104
- [ ] Owner: WHO Blue Books access, taxonomy call (entities versus settings, supportive care, cooperative groups), burden source for the 31 cancers GLOBOCAN does not map (see docs/CONTENT-ROADMAP.md section 4)

## Owner asks of 23 Sept 2026
- [x] Open drug development engine (/pipeline/engine/, modules, permutation grids, stopped with reasons, 60 evidence-backed proposals; docs/OPEN-PIPELINE.md): chains 109 and 110
- [x] Open-source oncology map (/open-source/, 379 verified projects, checked against the Open Medical Registry): chain 110
- [x] Top bar without the tagline (106 to 107); search ranks cancers and treatments first (108); tabs full width and /tagged/<tag>/ power search (109); Edge type and For you pills (109)
- [x] Biomarker readouts under their parent genes (/biomarkers/, 80 readouts, label-quoted thresholds) and the cancer gene layer (1,447 genes, /targets/genome/): chains 110 and 112; no private source touched
- [x] Mobile: controls that drive a visual keep it in view (docs/MOBILE.md, `npm run audit:mobile`): chain 111
- [x] Proposals bot merges register-verified rows itself; residue opens a needs-review PR; PR 55 closed with its analysis: chain 111
- [x] Mechanics of cancer: 56 stage pages, journey hub: chain 111
- [x] /api/ licence wording matches the footer; For me says browser-only with a signed-in version coming; daily spotlight rotation: chains 109 and 110
- [x] Drugs browser fits its card; NHS-Galleri paper, trial outcomes and Galleri test page: chain 113; header fits at 1280 px: chain 114
- [ ] Front navigation counts grid: four options offered (linked-kinds graph, body as entry point, what changed today, search-first chips); owner to pick

## Owner asks of 24 Sept 2026
- [x] Gallbladder cancer deep spike with a UK and NHS focus (record rewritten, eight subtypes, molecular landscape, treatments and 131 registry trials, /cancers/gallbladder/uk/ on the reusable UK pathway page, roadmap, 40 papers, decisions, first 60 days, red cards; reviewed against sources, docs/GALLBLADDER-QA.md): chains 115 to 118
- [x] Issues and PRs swept 24 Sept: 31 reader proposals applied (23 trial records, 7 enriched, 27 papers) and closed with live links; PR 74 residue decided row by row and closed; issue 43 (prognosis) held open with a status reply; issue 63 (Atlas) open pending details from the author
- [x] Checkpoint families map (/checkpoints/), target specificity and distribution (/targets/specificity/), ivermectin evidence page (/drugs/ivermectin/): chains 120 to 122
- [ ] Gallbladder gaps only the owner or time can close: NDRS pages block automated reading (England stage split, 2023 counts); Public Health Scotland publishes no C23 site; five GLHs publish no turnaround; KEYNOTE-966 gallbladder subgroup, ACTICCA-1, GAIN and POLCAGB results not yet published

## Owner asks and decisions of 25 Sept 2026
- [x] Decisions made without waiting: wave 4 taxonomy rule (docs/CANCER-PAGES.md), supportive care flag, cooperative-group company type, modality lens, front navigation graph, Cancersim methods terms as a "Methods and models" category, ship chain without a local build (verified alias instead)
- [x] TNBC as deep as gallbladder: six facets merged (core, treatments and 235 trials, UK and NHS page, molecular landscape, evidence and roadmap, living with it and the after-chemotherapy aid): chains 124 and 125; review pass running
- [x] Information architecture: cancer hubs with section sub-pages from a section registry (docs/INFORMATION-ARCHITECTURE.md); TNBC hub 1.31 MB to 642 KB on the wire, NSCLC 2.3 MB to 540 KB: chain 125
- [x] Perceived speed: route progress bar, skeletons, edge caching with stale-while-revalidate, lazy images, hover prefetch, time-to-interactive ceilings: chain 125
- [x] Ask OnCo recall repaired at the ranking, 0.329 to 0.416, floors table that may only go up: chain 125; wave 4 pushed it to 0.403 and a subtype rule is in progress
- [x] Wave 4 (99 entity pages) and roadmap paging: merged, ship with chain 126 once recall is green **Done:** shipped long before chain 137; the wave 4 pages and the paged roadmaps are live.
- [x] One home for cooperative groups: 35 trial groups are cooperative-group companies with redirects (chain 128); IMPROVEMENTS row 251 done
- [x] Pancreatic cancer deep spike, third after gallbladder and TNBC: six facets and a review pass (chains 129 to 133), docs/PANCREATIC-QA.md
- [ ] Translations of the new records need the model key (stale Chinese and Spanish summaries were removed from tnbc, gallbladder and pancreatic; regenerate with scripts/translate-summaries.ts)

## Owner asks of 28 Sept 2026
- [x] Issue 63 (Atlas) answered with the map the product belongs in: /software/, the software of oncology beyond open source (clinical systems, regulated software as a medical device, genomics and interpretation, trial matching and registries, case review and second opinion, and the research tools /open-source/ excluded for being closed). Generated by `scripts/fetch-software.ts` from `scripts/software-curated.ts` plus three services fetched on the day: the vendor's own page for the claim in its own words, openFDA for the device databases, Europe PMC for the literature. `sourcing` is derived, never curated, so a row is independently sourced only when something outside the company names the product; every other row says on its face that it is the company describing itself. Atlas is recorded on exactly that footing.

### The three gauges no script here can move (reviewed 25 Sept 2026)
After the corpus went from about 12,400 records to 18,160, eleven gauges fell below target. Seven were fixed on
25 September by running a fetcher or by correcting a check that was counting the wrong population. These three are
not work anyone can pick up without something the owner holds:

- **`translations` 7,268/18,160 (40%, target 50).** Seven of the eight languages sit at exactly the same 7,268
  records; Chinese is ahead at 11,822. The gauge reads the `tldr_<lang>` tables in `src/data/i18n/`. Note that
  `scripts/translate-summaries.ts` does **not** write those: it writes the long summaries to
  `public/i18n/summaries/<lang>/`, a different layer. Needs `ANTHROPIC_API_KEY` **and** a TL;DR batch script that
  does not exist yet; `scripts/i18n-coverage.ts --missing <lang> <kind>` already emits the queue to feed it. The
  biggest holes are papers (6%), targets (6%), trials (13%) and cancers (22%).
- **`reviewed` 0/18,141 (0%, target 10).** `src/data/reviews.ts` is empty of real entries. The model panel is not a
  review and is not counted. This needs named clinicians and patient advocates willing to put their name and a
  conflict-of-interest statement to a page: 1,815 records to reach the target, and the review issue form at
  `/review/` is already live to receive them.
- **`simple` 11,459/18,160 (63%, target 80).** 6,701 plain sentences still to write, and no fetcher exists: 2,179
  papers, 2,028 trials and 1,512 targets, the machine-ingested records. Either an authoring push or the model key
  plus a new batch script; the shape and the length limit are enforced by `src/lib/simple.test.ts`.

Also held, not owner-blocked: `backlinks` sits at 94.5% because the 1,365-edit fill from
`scripts/backlink-fill.ts` (removed 24 December 2026; last at `55491784e5`) costs 0.002 of Ask extractive recall and the floor in `src/lib/ask.test.ts` may not be
lowered (see commit "Take the backlink fill back out"). `logos` sits at 80% because 411 organisations have no logo
any source can find; each needs a Wikidata QID by hand.

## Owner asks not yet started
- [x] **Prometheus gaps, second comparison (1 November 2026).** Done 3 November 2026 in src/data/prometheus-gaps-2026-11.ts, prometheus-gaps-institutions.ts and companies-prometheus-gaps-a.ts and -b.ts; CRISPR screens, masked ADCs, mechanistic growth models and sapanisertib were supplemented on their existing records, Atomwise is written as Numerion Labs (its new name), PierianDx is an alias of velsera. Still open: HealthMyne (no primary source for its acquisition found) and Metastage (company not identified). Compared every cancer-related node of
  https://prometheus-umber.vercel.app/ (855 of 17,390) with the corpus; the clear gaps, after removing name variants and
  the longevity and reprogramming nodes left out on purpose in September:
  - Technologies: microbeam radiotherapy, co-culture immune-tumour models, spheroid (hanging-drop, ultra-low-attachment)
    models, mechanistic tumour-growth models (mathematical oncology), genome-wide CRISPR screens, radiohybrid theranostics,
    miniprotein radioconjugates, RGD integrin radioligands, masked (probody) ADCs, safety-switch CAR-T, AI radiology
    triage for oncology, AI mitosis detection and grading.
  - Products: THIO (ateganosine; MAIA Biotechnology is in, the drug is not), DT2216 (BCL-XL degrader), sapanisertib.
  - Companies: Schrödinger, Atomwise, BenevolentAI, AbCellera, Arsenal Bio, DNAtrix, EdiGene, InSphero, MIMETAS, Ionpath,
    RareCyte, Pentixapharm, Nuclidium, Quibim, PierianDx, Metastage, Concr, Celularity, ImmuNext, Cellesce; check
    HealthMyne and Invitae (acquired); institutions ESRF (microbeam) and the Heidelberg Ion-Beam Therapy Center.
  - Collections: the Human Tumor Atlas Network (HTAN). Concepts worth a term: dendritic-cell cross-presentation (cDC1).
  Method in memory onco-prometheus-technology-map; candidate list was /tmp/prom/gaps.tsv (regenerate: it is not kept).
- [ ] **NHS Cancer Alliances list stale since 16 September 2026.** NHS England now answers the page with an empty
  202 (a bot challenge), so scripts/fetch-universe.ts reads nothing. Refresh the 21 alliances by hand from the page in a
  browser, or find an NHS data source that permits automated reads. The weekly freshness issue lists it until fixed.
- [ ] **Hold imaging agents to the regional-approval check (owner, 1 November 2026: "yes re your recommendation").**
  Imaging agents (PSMA, FDG, FES, DOTATATE and choline tracers, Gleolan, pafolacianine, pegulicianine, Lipiodol,
  Tc-99m agents, Zr-89 girentuximab) are licensed as drugs, so remove them from the exemption in the regional-approval
  health check (the shared rule in src/lib/product-class.ts; the exemption is applied in src/data/regional-approvals.ts
  and the health gauge), then add sourced US, EU, UK and other regional rows for each approved one from the regulators'
  own pages, so a reader can see where each scan is available. Tests and devices stay exempt.
- [ ] **Country deep dives, wave 2 (owner, 1 November 2026).** France, Canada, Italy, the Netherlands, South Korea,
  Australia, Spain, Brazil, Sweden and Switzerland, on the pattern in docs/CONTENT-ROADMAP.md section 6 and
  `/countries/in/`: each starts from the country's own registries and regulator in its own language, never from what
  the corpus already holds. The 40 after that are listed in the 30 October chat (strong research systems, large growing
  systems, regional leaders, distinctive models); confirm the order against SCImago's oncology country ranking first.
- [ ] **Add Selvana (owner, 1 November 2026).** Not in the corpus as a company: it appears only in the raw Even One
  Ventures portfolio list (`src/data/universe-lists/evenone-portfolio.json`). Write a company record from its own site
  and a primary source, link it from even-one-ventures (which lists its portfolio in `companies`), and fetch its logo.
- [ ] **Startup monitors must cover all the best places oncology startups appear (owner, 1 November 2026).** Today the
  route is `scripts/ctgov-new-sponsors.ts` (new trial sponsors) plus a manual news sweep, and the 29 October round ran
  out of web search and found most trade press blocks automated reads. Audit and extend the sources: accelerator and
  venture portfolios (Y Combinator bio batches, Even One, Arch, Flagship, Third Rock, a16z Bio, GV, Khosla, OrbiMed,
  RA Capital and the investor records already in the corpus, read from their own portfolio pages), Nasdaq/HKEX/STAR
  IPO filings (EDGAR S-1/F-1, HKEX 18A), FDA and EMA designations for first-time sponsors, conference late-breakers
  (AACR, ASCO, ESMO, SITC, ASH company lists), NIH SBIR/STTR and ARPA-H awards, and government company registers where
  open. Each source gets a small fetcher that writes a review queue only (never data), run monthly, with a count of
  what it found that the corpus lacks. **Done 3 November 2026 for portfolios, EDGAR, HKEX 18A, FDA and EMA orphan
  designations and NCI SBIR/STTR** (`scripts/startup-monitors.ts`, weekly inside the universe refresh, findings in
  issue #336; sources, counts and skipped sources under "Keeping the company list fresh"). Still open: conference
  late-breakers, ARPA-H, STAR Market and company registers.
- [ ] **Map new cancer research as it is published (owner, 1 November 2026).** Example missed: "A preinvasive
  regulatory T cell axis for lung cancer interception" (Nature, 7 October 2026, doi 10.1038/s41586-026-11066-6) is not
  in the corpus. Cause: the weekly `refresh-papers` job (scripts/fetch-papers.ts) only refreshes per-topic "recent
  papers" snapshots in public/papers/; no job creates paper records, so landmark papers enter only when an agent adds
  them by hand. Build a landmark watch: weekly, query Crossref and Europe PMC for new oncology papers in the top
  journals (Nature, Science, Cell, NEJM, Lancet, Lancet Oncology, Nature Medicine, Nature Cancer, Cancer Cell, Cancer
  Discovery, JCO, JAMA Oncology, Annals of Oncology and a few more), score them (journal, citations, trial results,
  links to records we hold), and open a review PR proposing paper records with the abstract read and the entities they
  link to; never auto-merge findings. Then add this paper. **Done 3 November 2026:** `scripts/landmark-papers.ts`
  (Crossref by each journal record's ISSN, Europe PMC, PubMed as the fallback for ids and abstracts; drops DOIs and
  PubMed ids already anywhere in the corpus; proposes every oncology research paper in NEJM, The Lancet, Nature,
  Science, Cell, JAMA and BMJ plus the 25 best of the rest by score) runs weekly from
  `.github/workflows/landmark-papers.yml` and opens a `needs-review` pull request with `docs/proposals/landmark-papers.md`;
  it never merges. The paper is `paper-gamble-preinvasive-treg-axis-lung-cancer-interception-nature-2026` in
  `src/data/papers-watch-2026-11.ts`.
- [ ] **A scoped search beside the title on each major index page (owner, 29 October 2026).** For example
  https://onco.cc/roadmaps/ would carry a search box next to its heading that searches only roadmaps. The owner points at
  ultrametric.ai and its process page for how it is done there: read that pattern first. Likely shape: one shared
  component taking the page's kind (or a filter), placed in the page header, using the existing search index filtered to
  that kind, with "search everything" as the fallback. Product change: show the owner side-by-side screenshots first.
- [ ] **A profile for Melissa Taylor (owner, 29 October 2026).** Confirm with the owner which Melissa Taylor is meant
  (and the role or connection to cancer) before writing anything: several public figures share the name, and a person
  record must be about the right one. Then a person record on the usual sourcing rules, with a portrait only if its
  licence is clear.
- [ ] **GitHub icon in the mobile header, without the star count (owner, 22 October 2026).** Today `GitHubStars` is
  `hidden sm:inline-flex` in `src/components/SiteChrome.tsx`, so phones get no GitHub link in the top bar. The bar
  already holds search, language, text size, theme and sign-in, so an icon only fits if something else moves. Options,
  in order of preference: (1) fold language, text size and theme into one settings button on small screens, which frees
  two slots and leaves room for an icon-only GitHub link (`GitHubStars` with a `compact` prop that drops the count);
  (2) make sign-in icon-only below `sm` and put GitHub beside it; (3) keep the bar as is and put GitHub as the first
  item of the mobile menu. Measure at 360 px wide, the narrowest common phone, and check the tap targets stay 44 px.
  This is a product change: show the owner side-by-side screenshots before shipping.
- [ ] Health data: see docs/HEALTH-DATA-COMPLIANCE.md; decisions listed there (HIPAA does not apply today; stay browser-only, fix explicit consent for cancer type and gate analytics, plan encrypted sync next)
- [x] Weekly maintenance and monthly identifiers now run in .github/workflows/maintenance.yml (owner approved 22 Sept 2026); bot pushes deploy on their own through the ignoreCommand test in vercel.json.
- [ ] Google Search Console verification (needs the owner's TXT token; IndexNow key is live but the host verification was still pending on 10 Sept, retry `api.indexnow.org` each tick)
- [x] www.onco.cc: confirm the domain is attached in Vercel so the redirect in vercel.json applies (curl returned 200 on 10 Sept, not 308) **Done (checked 25 Sept 2026):** `https://www.onco.cc/cancers/prostate/` answers 308 to `https://onco.cc/cancers/prostate/`.
- [ ] Complete coverage: NCI-designated centres and 93 global centres (merged 10 Sept); paediatric and rare cancers (merged 10 Sept, NCI list 100%); screening and diagnostic tests (merged 10 Sept, 72 tests); EU and Japan approvals for every approved drug (merged 10 Sept, gauge clears)
- [ ] Time estimate and speed-up plan written for the owner (docs/LAUNCH.md bottom)
- [ ] Repo housekeeping the owner must do: GitHub Discussions "Objects" category; delete stray Vercel project agent-aa17c7ae82bcaf068
- [ ] ctDNA roadmap upkeep: /roadmaps/ctdna-tests/ (eras from 1948 to the 2029 readouts, "What to watch" with registry dates) is refreshed by `npm run roadmap:watch` (every roadmap; `npm run ctdna:watch` is the one-roadmap alias), which compares every referenced trial's status, phase, enrolment and completion dates with ClinicalTrials.gov, searches Europe PMC for new papers on the trial acronyms since the roadmap's asOf and flags watch items past their expected date. The roadmap-watch workflow runs it every Thursday 05:29 UTC and commits public/roadmap-watch.json when the findings change; each roadmap page shows a "Registry check" line from that file. Contradictions still need a hand edit of the record and a new asOf.
- [ ] Decide whether to add technology sections: the kind-size gauge flags the section kind at 19 records (threshold 25). Candidates that follow the Prometheus map: cancer vaccines, gene therapy and oncolytic viruses, microbiome, manufacturing and supply, trial design and methods, palliative and end-of-life care. Each new section needs technologies re-homed and a SCHEMATIC_ALIAS entry; say which to add and the tick will build them.

- [ ] **cBioPortal ingestion, scoped before built (owner asked 9 October 2026).** We hold 168 of our 431 prevalence
  figures sourced to cbioportal.org by hand, a collection record at /collections/cbioportal/, and a cross-reference
  link on every gene-backed target; there is no fetcher and nothing refreshes. The corpus holds 431 prevalence rows
  across 207 targets and 43 cancers, but only 369 distinct target-by-cancer pairs, because 33 pairs carry more than
  one measure; the grid is 369 of 8,901 cells, 4 per cent, which is the figure the page itself prints. First
  deliverable is a measurement, not a build: take the gene symbols we hold, query a sample of PanCancer Atlas
  studies through the public REST API, and report how many of the 8,532 empty cells could be filled and at what
  confidence, so the owner can see whether this makes the page real or moves it from 4 to 8 per cent.
  While in there: some of the 33 multi-row pairs are genuinely different measures and some are duplicates
  (BRAF in colorectal carries "V600E mutation" twice). `npm run dedupe` should survey them.
  Two things to settle in that scope: the figure must carry its measure, because mutation, amplification, deletion
  and expression are different numbers and conflating them is a clinical error (PR 173 separated exactly that for
  TROP2); and per-study redistribution terms must be read rather than assumed, since the software is AGPL and each
  study carries its own, then recorded in docs/DATA-SOURCES.md like every other fetcher.

- [ ] **Reader actions on a page (owner asked 14 October 2026).** The ask: let a reader act, not just read.
  Contact a hospital, reach a named specialist, find out how to get hold of a medicine, order a test. First
  deliverable named by the owner: find every self-service test a reader could order themselves.
  First measurement, 14 October 2026: 46 technology records look like tests; 11 of them mention at-home,
  self-sampling, saliva, stool or mail, including HPV self-sampling, FIT and multitarget stool RNA (ColoSense),
  germline testing and the consumer biological-age tests. That is a starting set, not an inventory: the corpus
  has no field saying who can order a test, so the scope job is to decide what the field records (ordered by a
  clinician / orderable by the reader / available direct-to-consumer, and in which countries) before writing it.
  Note the hard part is not the data: an action a reader can take is a claim about availability, which varies by
  country and payer and goes out of date faster than anything else on the site. Institutions already carry a
  website and a city; people carry a role and an institution. Those are the honest starting points.

- [ ] **Depth pass on immuno-oncology and the tumour microenvironment (owner asked 15 October 2026).**
  Measured that day: the vocabulary is complete. All eighteen canonical concepts have records, including the ones
  that look missing under their obvious name (extracellular matrix is `desmoplasia`). The gap is that they are
  glossary entries rather than hubs: drugs and trials attached are almost all zero.

  | record | drugs | trials | papers |
  |---|---:|---:|---:|
  | myeloid-derived-suppressor-cells | 0 | 0 | 0 |
  | t-cell-exhaustion-term | 0 | 0 | 0 |
  | tertiary-lymphoid-structures | 0 | 0 | 0 |
  | cancer-associated-fibroblasts | 0 | 0 | 3 |
  | tumor-associated-macrophages | 1 | 0 | 2 |
  | cd73-adenosine | 2 | 0 | 1 |
  | tumor-microenvironment (hub) | 0 | 0 | 17 |
  | cold-vs-hot | 1 | 9 | 21 |

  `cold-vs-hot` is what a developed one looks like and is the target shape. The others name mechanisms that are
  actively drugged and have no agents attached: CSF1R and TAMs (axatilimab is now in the corpus and is not linked
  here), FAP and CAFs, LAG-3/TIM-3/TIGIT and exhaustion, CD73/A2AR and adenosine. This is the TROP2 method
  applied to mechanisms instead of targets: connect each concept to the agents and trials that act on it, and the
  measure of success is the same, trials and products recorded per concept rather than new glossary text.

  **Done 29 October 2026 (owner approved 29 October, quality idea #8).** Links are written on the mechanism
  records' own `drugs` and `trials` fields. A trial is linked only when its own registry text (name, official
  title or the interventions list) names an agent acting through the mechanism; five whose corpus text was
  truncated were confirmed against the live ClinicalTrials.gov interventions list. Measured after, counting both
  directions (graph neighbours):

  | record | drugs before | drugs after | trials before | trials after |
  |---|---:|---:|---:|---:|
  | myeloid-derived-suppressor-cells | 0 | 0 | 0 | 4 |
  | t-cell-exhaustion-term | 0 | 12 | 0 | 88 |
  | tertiary-lymphoid-structures | 0 | 0 | 0 | 2 |
  | cancer-associated-fibroblasts | 0 | 2 | 0 | 4 |
  | tumor-associated-macrophages | 5 | 9 | 0 | 28 |
  | cd73-adenosine | 2 | 5 | 0 | 22 |
  | immune-exclusion | 0 | 2 | 0 | 18 |
  | tumor-microenvironment (hub) | 0 | 0 | 0 | 0 |
  | desmoplasia | 1 | 1 | 2 | 2 |

  What each set is: CD47/SIRP-alpha blockers and CD40 agonists, plus the CSF1R antibodies only where they are
  given in cancer (axatilimab in breast cancer; emactuzumab with atezolizumab) for macrophages; LAG-3, TIM-3 and
  TIGIT antibodies for exhaustion (PD-1 and PD-L1 drugs left on their own pages, or this list would be every
  checkpoint trial); FAP-directed therapies for fibroblasts (FAPI imaging trials stay on `fapi-pet`); CD73
  antibodies and inhibitors and A2A antagonists for adenosine; the PD-L1/TGF-beta and EGFR/TGF-beta traps for
  immune exclusion. Out on purpose: pexidartinib and vimseltinib (tenosynovial giant cell tumour only), chiauranib
  and surufatinib (VEGFR-led multikinase drugs), sabatolimab (TIM-3 on leukaemic cells in MDS), eftilagimod
  alfa (a LAG-3 protein that activates antigen-presenting cells rather than a blocker). No medicine in the corpus
  acts mainly on MDSCs or builds tertiary lymphoid structures: MDSCs carry the four trials of the CXCR1/2
  inhibitor SX-682, and TLS the two trials that select on or measure them. The hub stays a hub: it links the
  mechanism records rather than repeating their lists.

  Found on the way: mitazalimab was recorded as an antibody-drug conjugate (misread from its code ADC-1013); it is
  a CD40 agonist antibody (OPTIMIZE-1, Lancet Oncology 2024). EB-MF-CAR-NK-01 was recorded as a bispecific
  antibody; the registry describes CAR-NK cells. Both corrected with their translations. Still open: nine
  registry-only drug records (domvanalimab, vibostolimab, cobolimab, oleclumab, quemliclustat, uliledlimab,
  evorpacept, ak117, selicrelumab) say their target is not stated publicly, which is no longer true; each
  needs its target and a source.

- [ ] **A tools area for validated calculators, kept small (owner, 15 October 2026).** MSKCC nomograms, the NCI
  colorectal survival calculator and PREDICT Breast, linked from the cancers they apply to, with the paper that
  validated each and without quoting any of their outputs. The owner's steer with it: "i want to really focus our
  work on solutions and possible solutions", so this is a link-out, not a programme of work, and prognosis
  presentation (issue 43) stays parked behind it.

## Keeping the company list fresh (owner, 29 October 2026)
The owner asked to "see all the latest companies in oncology so we can keep onco.cc fresh". On 29 October only 2 of
1,245 company records had been founded in 2024 or later, and no company record had been touched in 30 days. The
freshness SLA passed anyway, because companies, institutions and people share a 365-day SLA
(src/lib/review-due.ts). That SLA cannot see a missing company, and it cannot see an acquisition. The round on
29 October added the new companies to `src/data/companies-new-2026-*.ts` (one file per modality, plus `-sponsors` for
companies found through the registry) and freshened the most-linked existing records. To keep this up:

- **Monthly: new trial sponsors.** Run `npx tsx scripts/ctgov-new-sponsors.ts --since=<first day of last month> --first-trial`.
  It lists industry lead sponsors of interventional cancer studies first posted in the window whose first study
  of any kind falls in the window and which match no company record or sponsor alias. It writes nothing under
  `src/data`. `--apply` only saves the queue to `.cache/ctgov-new-sponsors/queue.json`. In the 29 October run,
  between 6 and 22 rows came from each month of 2024 to 2026, 453 in all. Many are hospitals, named
  individuals or non-oncology sponsors. Confirm each remaining row on the
  company's own website before writing a record.
- **Weekly: startup monitors (added 3 November 2026).** `npx tsx scripts/startup-monitors.ts` (default window 90 days
  for dated sources, `--days=`, `--only=`) reads the places new oncology companies appear and writes a review queue to
  `.cache/startup-monitors/` (one JSON per source and `summary.json`). It never writes under `src/data`. The weekly
  universe refresh runs it before `scripts/universe-gaps.ts`, so its "not yet in OnCo" findings join the standing issue
  "Freshness: stale sources and companies to add" (#336), grouped by company, 30 lines a group; the full queue is the
  workflow's `startup-monitors` artefact. Matching is `scripts/lib/company-match.ts`: companyKey/companyKeys, sponsor
  aliases, website host and stock code, against company and institution records. Oncology is decided by the source's
  own words (word-bounded, `isOncologyText`), or by the firm's own tag (Third Rock "Cancer", YC "oncology"). Every
  web page is checked against its robots.txt first (`scripts/lib/robots.ts`); a refusal skips the source and says so.
  Sources, with the 3 November 2026 local run (read / oncology / not in OnCo):
  - Y Combinator, via the open yc-oss dataset of YC's directory: 80 / 80 / 25.
  - Portfolio pages of investors with records: ARCH 128 / 21 / 8; Third Rock 74 / 26 / 11; a16z 883 / 11 / 2;
    Khosla 115 / 4 / 1; OrbiMed 202 / 51 / 18; RA Capital 252 / 58 / 20; Atlas 79 / 15 / 6; Flagship 36 / 4 / 4
    (Flagship's grid has names only, so the company page is read for each unmatched name). GV gives names and
    sectors only: 646 read, 149 Life Sciences names unmatched, kept in the queue as unscreened, not in the issue.
  - SEC EDGAR full-text search, S-1 and F-1 mentioning oncology or cancer from drug, biotech, diagnostics and device
    filers: 56 / 56 / 48, of which 19 have no ticker (a filer with no ticker is usually an IPO; a mention of cancer is not an oncology company).
  - HKEX list of securities, Chapter 18A issuers (short name ending "-B"): 76 read, 54 unmatched by stock code or
    name, unscreened (the list gives no description).
  - FDA Orphan Drug Designations database export, oncology designations in the window: 26 sponsors / 10 not in
    OnCo, each with its earliest designation so first-time sponsors are marked (8 of the 10 were).
  - EMA orphan designations (EMA's JSON data file, sponsor from each designation page): 8 / 8 / 4. EMA pages often
    name a regulatory consultant (Comac Medical, FGK Representative Service) rather than the developer.
  - NIH RePORTER, NCI SBIR and STTR awards: 159 small businesses / 136 not in OnCo (many are tool and device makers).
  Not read, and why: YC's own directory filtered by industry (robots.txt disallows `/companies?*`; the yc-oss dataset
  is read instead); FDA Breakthrough Therapy designations (FDA publishes no list of designations with sponsors, only
  counts and the approvals that had one); EMA PRIME (no machine-readable list at a stable address); Crunchbase and
  PitchBook (terms forbid scraping); the trade press (most refuse automated reads). Still owed from the owner's list:
  conference late-breakers (AACR, ASCO, ESMO, SITC, ASH company lists), ARPA-H awards, STAR Market filings and
  government company registers.
- **Monthly: launches and rounds.** Read the launch and financing news from the last month (Fierce Biotech,
  Endpoints, STAT, BioSpace and the Business Wire, PR Newswire and GlobeNewswire company releases) as pointers.
  Also read the portfolio pages of the investor records in `src/data/investors.ts`. Confirm each company on its
  own site, and confirm each round amount in the company's or investor's release. Crunchbase and PitchBook forbid
  scraping, so do not use them.
- **Quarterly: IPOs.** Search SEC EDGAR full-text search for S-1 and F-1 filings that mention oncology or cancer,
  and look at HKEX Chapter 18A listings. Add `ticker` and `stage: "public"` to the records they belong to.
- **Quarterly: acquisitions and shutdowns.** Rank companies by inbound links (`g.incoming(id)` in src/lib/graph.ts)
  and check the top 150 for acquisitions, mergers, renamings, shutdowns and delistings. Check every record whose text
  says "pending", "definitive agreement" or "expected to close". Update `stage`, `acquiredBy`, an "Acquisition" funding
  row with its source, and `asOf`.
- **Every round:** `website` is always the company's own domain, never a news article. When a company's site has
  gone, omit the field and say so in `notes`. New company records get their inbound link from their technologies
  through `npx tsx scripts/orphan-links.ts --apply`. Read the plan first, and apply only the edits for the new ids.
- Leave multi-cancer early detection companies to the MCED pass that owns them.
- **What 29 October added, and what is still owed.** The round added 262 company records: 61 from launch and
  financing news, and 201 from the registry list. The web search budget ran out early, and most trade-press sites
  refuse automated reads, so the launch-news side is thin. Run it again with search available. Most of the 201
  registry companies existed before 2024, but their first cancer trial was registered in 2024 to 2026.
  Each record states its founding year only where the company gives one. 185 existing records went into the
  freshening pass (the 150-plus most linked, every pending deal, and the four wrong websites), and 82 were updated.
  These were not reached, or were checked only lightly because their sites block automated reads, and need a
  second pass: servier, boehringer-ingelheim, siemens-healthineers, ge-healthcare, natera, medilink, moderna,
  elekta, varian, foundation-medicine, kelun-biotech, remegen, systimmune, hutchmed, cspc, innovent, alphamab,
  zelgen, lonza, ferring, pharmamar, taiho, canon-medical, fujifilm, deciphera and haihe-biopharma. Karyopharm's
  lender forbearance ran to 1 November 2026, so check it after that date.

## Standing rules (see memory)
Plain English first, UK spelling, no em-dashes in copy, no "as of", no invented numbers, corrections via issue form only,
theme follows the device by default (owner, 10 Nov 2026), pink accent, no red buttons, never "spike", survival figures behind a click, solution and mechanism first,
every problem paired with what is being done, Global region default, icons everywhere, tooltips on technical terms,
data licence CC BY-NC 4.0 with commercial licences (attribution "Data from OnCo (onco.cc)").

## Time estimate and how to go faster (written 10 September 2026)

What "finished" means here: every owner ask above shipped, and the completeness dashboard showing near 100% on the
defined lists (NCI cancer types, NCI-designated centres, FDA and EMA approved oncology drugs, top journals) with
people, approvals, schematics, summaries and plain-language text on every record.

Rough sizes, at the pace of the last two days (about 8 to 12 agents finishing per day, each landing 50 to 400 records
or one feature):
- Owner feature asks in flight (3D rendering, language, graph, MCP/CLI, complementary care, completeness, India, China): 1 to 2 days.
- Coverage to the defined denominators (cancer types, centres, tests, approvals, people per institution): 2 to 3 days.
- Quality gauges to zero (summaries, simple layer, translations, schematics, term Wikipedia, target prevalence): 2 to 4 days, in parallel.
- Google indexing: hours once the owner pastes the Search Console TXT token; IndexNow is live and retried each tick.

So the five-day window is enough for the asks and for the defined lists, if the machine stays under a load of about
15 and agents are told to commit early and run one test pass at the end.

Speed-ups that work:
1. Fan out by list, not by topic: give each agent a fixed list of ids to fill (for example 40 institutions) so none re-scan the corpus.
2. Merge every 30 minutes and run one build per merge round rather than one per agent; the build is the bottleneck (about 8 minutes).
3. Keep agents off shared files (schema.ts, nav.ts, EntityDetail.tsx); data-only agents almost never conflict.
4. Resume stalled agents with "commit what you have; single test pass at the end" instead of restarting.
5. Let the fetchers do the bulk work (EMA, PMDA, ClinicalTrials.gov, OpenAlex, Wikidata) and use agents for judgement, wording and sourcing.
6. The remaining owner-only items (Search Console token, Vercel stray project, Discussions category) each take under five minutes.

## The plan the owner endorsed on 10 September ("make sure we see this through")

Tier 1, features in flight: flags and icons in filters, submenu icons, breadcrumbs, target thumbnails, CI fix,
licence (done); graph explorer, homepage schematics, ball-and-stick molecules and protein ribbons (today to
tomorrow); whole-site language, MCP and CLI, complementary and hair-loss area, completeness dashboard (tomorrow);
India and China deep dives (1 to 2 days). Then a day of review and polish.

Tier 2, completeness against known lists: 72 NCI centres with directors; every FDA and EMA approved oncology drug
(merged 10 Sept: NCI list fully matched, 91 records added); every institution with at least one person; summaries, plain-language
sentences, glossary Wikipedia links and schematics to 100%; regional approvals for every approved drug across
US, EU, UK, Japan, China, India. Target: every defined list at 90%+ and most at 100% by 15 September.

Tier 3, open-ended: trial outcomes for every trial, portraits for every person, body-text translations, every paper
that matters; continues on weekly workflows and the 30-minute ticks. The completeness page shows where each stands.

Speed levers in use: bulk ingestion from open sources with schema mapping, enriched afterwards by summary agents;
merge rounds every 30 minutes with one build per round; agents kept off shared files. Waiting on the owner: Search
Console token, licensing contact email, stray Vercel project, Discussions category.

Caveats already stated to the owner: a launch review after this much parallel change will find things to fix (plan a
day); earlier CC BY 4.0 releases cannot be relicensed, CC BY-NC applies from this version onward.

## Snapshots refreshed 10 Sept
Logos 882 entries (166 new), trial snapshots for all 530 products (17 changes), paper snapshots for 1,140 entities. Weekly workflows keep these current.

## Graph health after 10 Sept linking pass
Orphans 84 (from 2,185), records without a source 415 (from 2,974), backlink gaps 355 (from 595). Remaining orphans are regional hospitals, news-outlet collections and five journals.

## Gauges after the 10 Sept evening round
- Plain-language sentences 5,519 of 6,303 (88%); translations gauge clear: every record has a TL;DR in all eight languages after seven waves; people with papers 946 of 1,152; institutions with at least one person 552 of 557 (the five left are documented as unsourceable); technology schematics 411 of 411 specific after eight waves; trial outcomes: 5 more filled, 33 left are genuinely unreported; glossary terms 80 without Wikipedia, 61 documented as having no certain source; molecules gauge clear (409 of 530 products have a structure, the rest are explained placeholders: cells, vaccines, tests, devices); roadmaps 29 (every front covered plus paediatric, global access, trial modernisation); MEDLINE oncology journals 223 of 223 and KEGG cancer maps 28 of 28 (completeness scopes at 100%); short summaries down from 1,589 to 475 (institutions, companies, trials and people all clear; terms, pairings, ideas, collections and a few journals remain, agent running); kind-size gauge 17 of 18, the last is fronts at 19, a deliberate taxonomy not to be padded; regional approvals gauge clear; NCI cancer types and NCI drug list 100% matched.
- Still open for the owner's return: reviewed pages 0 (needs named reviewers), Google Search Console token, npm publish of the CLI and MCP packages, deleting the stray Vercel project, Discussions category.

## Gauges at the close of 10 Sept (corpus 6,689 entities)
sources 6,297; backlinks 5,975 of 6,670; orphans 7 of 6,670 after the second linking pass (all seven are news-source collections nothing in the corpus cites); backlink gaps 539, mostly leaders whose only relation is their institution; summary gauge clear: every record has a summary of 300 characters or more; schematics gauge clear: 411 of 411 technologies have a specific animated schematic after eight waves; target prevalence 91 of 99 (the eight left carry notes explaining why no positivity rate exists); trial outcomes 418 of 451 (the 33 left are unreported); people with papers 1,045 of 1,309 (the 264 left are patients, advocates, donors, administrators and regulators, or names too common to match with certainty); term Wikipedia 525 of 605 (rest documented); translations complete (6,651 of 6,651); provenance 6,258 (weekly job); logos 882 of 1,347 (fetch rerunning); reviewed 0 (needs named humans); kind-size 17 of 18 (fronts kept at 19 on purpose).

## Round of 11 Sept (afternoon): research, coverage, quality, distribution
- [x] Glossary: /terms/ titled Glossary, clickable category cards with their animations, category schematic beside each term (chain running)
- [x] Institution research from OpenAlex: fetcher, Research output panel, /universities/ five-year works and citation columns, weekly workflow. Live with 163 institutions (29 on 11 Sept, 27 on 12 Sept, 23 on 13 Sept, 84 on 14 Sept); the free allowance varies by day (about 100 to 500 credits), so one `npm run fetch:research` a day after the UTC reset adds the next batch, or one run finishes the remaining 377 if the owner adds an OPENALEX_API_KEY repo secret
- [x] Structures for the pipeline wave: 74 PubChem and 1 PDB entries, modality strings made explicit on 75 records; molecules gauge 811 of 823, the 12 left have no stated form anywhere. Trial, paper, logo and provenance snapshots refreshed for the wave. Trial-outcomes gauge now counts only trials that have reported.
- [x] Onboarding of the pipeline wave: 1,308 relations (orphans 146 to 3), 624 plain-language sentences, eight-language TL;DRs for every record (translations gauge 100% at 7,275). Merged 11 Sept.
- [x] Coverage: 87 industry sponsors, 293 investigational products (192 phase 3) and 243 phase 3 trials from ClinicalTrials.gov, every fact re-verified against its evidence URL; sponsor completeness scope 208 to 290 of 936 (merged 11 Sept, deploying). Left out: 101 sponsors with no confirmable website or headquarters, 64 products already approved or non-oncology
- [x] Quality pass merged 11 Sept: 469 drugs and 423 trials fact-checked; 67 registry corrections (statuses, phases, enrolments), 3 wrong NCT ids fixed, drug approvals corrected (iberdomide, nintedanib, daraxonrasib, earlier US and EU years), tazemetostat and magrolimab withdrawals reflected, 16 duplicate molecule copies turned into supplements, about 240 link repairs (7 DOIs re-identified, 46 missing Wikipedia titles removed, 33 archived copies, 101 dead links removed where another source exists); audit, factcheck and links reports regenerated for /audit/. CORRECTIONS.md lists every change.
- [x] Two bot pull requests are open for your review, opened by the weekly workflows: #1 "Bot proposals: record patches drafted from the feeds" (the human gate for feed-drafted changes; read the diff before merging) and #2 "Weekly refresh: automated pulse, congress abstracts, key-paper citations" (snapshot refresh; low risk). The proposals PR's CI run needed maintainer approval and has been approved so its checks run. **Done:** `gh pr list --state open` is empty; both were applied and closed.
- [ ] Owner review from the quality pass (both values in public/factcheck-patches.json): trials recorded positive while the registry still says recruiting (ALKOVE-1, AUGMENT-101, FIREFLY-1, LINKER-MM1, MonumenTAL-1, NICHE-2, SOHO-01, HARMONi-3, HR-NBL1, TOWER); combined trial records where one NCT cannot speak for both (MOUNTAINEER, AlphaBreak/AcTION, CAMBRIA, KEYNOTE-024/189, SOFT/TEXT, HERA/B-31/N9831, PALLAS/PENELOPE-B, RADIANT, ROMANA, SANET, GOG-0218/ICON7, PREOPANC); 69 enrolments more than 10 percent from the registry; five approved products whose pivotal trial is not in the corpus; the dabrafenib plus trametinib EU combination year; eight institution websites unreachable by DNS
- [x] Distribution: docs/DISTRIBUTION.md (eight channels, ten organisations, 30-day calendar, metrics), docs/press-kit.md, docs/launch-copy.md, docs/dataset-card.md, CITATION.cff, .zenodo.json fixed to CC BY-NC, release-dataset.yml, public/api/v1/openapi.json generated in build:api, llms.txt and llms-full.txt, MCP registry manifest. Merged 11 Sept.
- [ ] Owner's first week from the plan: (1) Search Console DNS TXT and sitemap, Bing Webmaster import; (2) resolve the onco-mcp npm name clash then publish onco and onco-mcp and the MCP registry entry; (3) link the repo on Zenodo, tag v0.5.0, paste the DOI into CITATION.cff and README; (4) set the newsletter signup endpoint; (5) Show HN, LinkedIn, press kit to five reporters, first notes to Macmillan and Cancer Research UK
- [x] TL;DR quality: 512 TL;DRs and 239 summary openings rewritten with the concrete fact (live 11 Sept); the only remaining matches are proper nouns and official classifications

## Owner decisions on 11 Sept
- Ask OnCo is hidden from the top bar, command palette and mobile quick actions and its page is noindex; it stays reachable by direct link and behind the API, CLI and MCP `ask` tool until it answers better than a general AI assistant.
- Heroes: ordinary people first. Celebrities (Jolie, Boseman, Radner, Goody, Betty Ford, Couric, Armstrong, Hoy, Jobs, Valvano, Ted Williams, Winchell, Lansing) keep their person pages but are tagged public-figure, not hero. Order: patients and families, pioneers, advocates and builders, donors last. Sid Sijbrandij (GitLab, osteosarcoma) added as the model of the people the section is for.
- Section titles must be functional noun phrases: "Anatomy and lymph node drainage", "Cases by country", "At a glance", "Trials recruiting now", "Lab models that fail to predict what happens in patients". A site-wide title review agent is finishing the rest.
- Homepage no longer links "Whole corpus as JSON"; the API stays under Open data.
- Site-wide title review merged: 175 functional titles across pages, navigation and components; the organ section is "Anatomy and lymph node drainage".
- Licence wording set to the owner's phrasing: "free for individual and educational use with attribution; commercial use must contact us to pay for the data", with © 2026 OnCo and a commercial-licence link in the footer in nine languages, and the same in LICENSE-DATA, About, README, exports and the CLI.
- Footer credit "Made by Jude Gomila" linking to judegomila.com.
- SEO: every page now carries an explicit Open Graph and Twitter image; drug page titles say Treatment, not Product. Still owner-only: Google Search Console verification.
- Portraits: 180 people now have a Commons photo (from 77); 1,123 have no free image on Wikidata.
- Drug coverage: NCI A to Z list fully matched (the 60 dashboard misses are regimen acronyms and co-packs, deliberately not separate records). Startups: complete only for Y Combinator (62 of 105 hits included); the rest is a curated 187 with no public denominator.

## State at hand-back (11 Sept, early)
Corpus 6,651 entities. Health gauges: 16 of 25 met. Every record has a summary of 300+ characters, a TL;DR in eight languages, and (for technologies) its own animated schematic; every product has a structure or an explained placeholder; regional approvals, orphans and the NCI, MEDLINE and KEGG completeness lists are clear.
The nine unmet gauges and why each stops where it does:
- sources 6,275 of 6,651: the 376 left (ideas, pairings, some technologies and terms) have no website, Wikipedia or profile field and no certain primary link.
- backlinks 6,111 of 6,632: 521 weakly linked records, mostly institution leaders whose only relation is their institution; nothing in their own data names a trial or cancer to link.
- target prevalence 91 of 99: the eight left carry a note explaining why no positivity rate exists in the literature.
- trial outcomes 418 of 451: the 33 left are recruiting or unreported, checked against ClinicalTrials.gov and sponsor releases.
- people with papers 1,038 of 1,302: the rest are patients, advocates, donors, administrators, regulators, or names too common to match with certainty.
- term Wikipedia 514 of 594: the 80 left have no English article (checked title by title); 22 carry NCI Dictionary or defining-paper links instead.
- kind-size 17 of 18: fronts stay at 19 by design.
- logos 1,153 of 1,327: 174 have no Wikidata image or favicon.
- reviewed 0: needs named human reviewers.
Waiting on the owner: Google Search Console TXT token, npm publish of the CLI and MCP packages, the stray Vercel project, the Discussions category, reviewers, the `spikes/` directory name and `spike` tag, the corrections page link, the ALSF/St Baldrick's/MRA/PCF/BCRF/Macmillan collection-versus-institution pairs.

## State at hand-back (13 Sept)

Everything below shipped through the gated chain and is live; each item was verified on the live page after deploy.

- Gauges: sources 7,264 of 7,277 (met; the 13 left are concept pairings, two speculative roadmaps and abstract-only ideas), Wikipedia on glossary terms 566 of 594 (met), translations and plain text 100%, backlinks 6,740 of 7,258 (the rest are leaders with only an institution relation), logos 1,202 of 1,413 (honest figure after removing 24 wrong images), target prevalence 91 of 99 (the eight are enzymes and immune-cell antigens with no cancer prevalence to state).
- Corpus audit (`npm run audit`, live at /audit/): 828 findings, down from 977 in the morning. Numeric outcome rows without a source fell from 107 trials to 11 (every trial with a published primary paper now cites it, DOI checked against Crossref; the 11 left have only congress abstracts). EU approval rows mirrored into 48 drug records from the EPAR-checked regional table. Three China-approved drugs (camrelizumab plus rivoceranib, ivonescimab, sacituzumab tirumotecan) now carry status approved like the other 26 China-only approvals. Duplicate Kheiron company records merged with a redirect from the old page.
- New records: NETTER-1, LUMINOSITY and NAVIGATE added as the pivotal trials behind Lutathera, telisotuzumab vedotin and larotrectinib (registry plus primary publication, structured outcomes).
- Sources added by hand, each URL or DOI verified before insertion: 18 fronts (NCI and FDA pages), 11 roadmaps (landmark papers), about 120 technologies, 85 pairings, 96 ideas and 60 glossary terms (guidelines, landmark papers, FDA guidance, NCI dictionary).
- Logo incident: the Wikidata matcher took archived, SEC, Y Combinator and bioRxiv URLs as an organisation's own domain and shipped the wrong logo on 24 pages (Wayback Machine, SEC, YC and bioRxiv images). All removed; `scripts/fetch-logos.ts` now ignores those hosts (`NOT_OWN_HOST`), and every future asset fetch should be checksum-audited before shipping (see memory).
- Website field is optional for companies and institutions. Seven private biotechs no longer show an SEC filings page as their website (listed as a source instead); Wayback snapshots are labelled "Archived website" with the original address; Y Combinator profile pages are labelled as such. All labels in nine languages.
- Institution research: 365 institutions have OpenAlex snapshots. The free key now stops after roughly 100 credits a day, so one `npm run fetch:research` per day after the UTC reset adds about 20; an OPENALEX_API_KEY secret would finish the remaining 472 in one run.
- Vercel: the CLI reported "Not authorized" or a dropped API request on four deploys today after the build passed; each time a redeploy of the same tree aliased, or the first upload had in fact completed. Check the live page before assuming a failed deploy.

Owner decisions still open from today's audit: dordaviprone and sonrotoclax carry status approved with only confirmatory trials running (accelerated approvals; fine if intended); 117 drugs have an EU approval year and EPAR link in the regional table but no EU indication text, so they cannot be mirrored into the approvals panel until someone writes the indication; the glossary has both "Tumour marker" (basics) and "Tumour markers" (specific markers), kept as two pages; combined trial records (RADIANT-3/4, SARAH/SIRveNIB, HERA/B-31/N9831, SANET-ep/p) now cite per row and could be split into one record per trial.

## State at hand-back (14 Sept)

Everything below shipped through the gated chain in half-hourly ticks and was verified on the live page after each deploy.

- Backlinks gauge met: 525 records with fewer than three relations were linked from their own text (drugs and cancers named in company summaries, societies and sibling titles for journals, glossary terms and colleagues for leaders, technology classes for pipeline drugs). Every relation was taken from the record's own summary or an id check against the graph; nothing was inferred from outside knowledge.
- Top-cited papers: the OpenAlex top-100 completeness list went from 9 to 85 of 100 with 76 new key-paper records (GLOBOCAN 2002 to 2022, US Cancer statistics 2012 to 2024, CONCORD-3, GBD 2015, Slamon 1987/1989/2001, Hurwitz 2004, KEYNOTE-001/006/010/024, CheckMate 017/057, ToGA, FOLFIRINOX, MPACT, Burris 1997, RECIST, QLQ-C30, FACT-G, the checkpoint, inflammation, EMT, p53, RTK, JAK-STAT and cancer stem cell reviews, Galon 2006, Thorsson 2018, TIMER and TIMER2.0, organoids, Veber's rules). Each DOI, title, journal, year and author list was checked against Crossref before writing; survival figures sit in the findings lists, never in TL;DRs. The 15 left are book series, a manual whose DOI does not resolve on Crossref, and citation artefacts (a copper chemistry paper, a COVID-19 study).
- UK coverage: the four rows that said "TA number not verified" now carry appraisal numbers and dates read from the NICE guidance pages (tebentafusp TA1027, Pluvicto TA930, belantamab TA1149 and TA1133, vorasidenib TA1147); three old notes had the wrong year. Gliolan is covered by guideline NG99, not an appraisal.
- Copy: no en or em dashes remain in reader-facing prose (nine institutional names on people pages and the annual report list were rewritten); the ones left in data files are Wikipedia slugs, alias lists, comments and verbatim paper titles.
- Targets: sourced prevalence rows for RARA (PML::RARA in APL, de Thé 2010) and SLAMF7 (Hsi 2008). The 33 targets still without a row are enzymes, receptors and drug targets with no positivity rate; the gauge is at its ceiling.
- Logos: a full fetch run resolved one record (Roswell Park favicon). Wikidata holds no logo image for any of the 30 most-linked records still missing one (Tata Memorial, Hengrui, UCSF Helen Diller, NCC Japan, NRG, Innovent, ESTRO, JCOG and others); those need owner-supplied files or a licensed source.
- People with papers: 265 people still lack entries. OpenAlex author search is rate-limited on the free key (HTTP 429 after the daily research fetch) and Crossref author search is too noisy to trust; every author of the new key papers already had entries. This gauge needs an OPENALEX_API_KEY or hand curation.

### Later on 14 Sept (continuous run at the owner's request)

- Interface: colour-coded pills with glyphs on every index table (maturity, who acts, cost, company and institution type, target class, cancer group, paper type, stage); molecule gallery cards link to product pages; "See it in action" on every product with a structure (drug docking into its target from the solved complex, class schematic, numbered steps); chemistry panel on any wireframe click (formula, weight, atoms, rings, source); star badge links to the repository; schematic thumbnails no longer draw the cycling phase caption.
- Accounts: magic-link sign-in that syncs the watchlist across devices via Supabase REST, removed 21 Sept 2026 with the move to me.onco.cc.
- Data: OECI centres 113 to 165 of 193 and representatives 54 to 103 of 186 (names from the OECI list, titles not yet verified); phase 3 industry sponsors 338 to 376 of 936 (26 companies plus acquisition aliases); 15 classic regimens (CHOP, CVP, ICE, DA-EPOCH-R, hyper-CVAD, escalated BEACOPP, MOPP, FEC, CMF, TAC, VIP, VeIP, XELIRI, GEMOX, LV5FU2); targets ADA and PGR with cross-references; pentostatin.
- Tests: the wave 8 schematic test now has a 180 second budget after timing out at 60 seconds under load.
- Later still: umbrella cancer pages for non-Hodgkin lymphoma, skin cancer, brain and spinal cord tumours and childhood cancers (the NCI A to Z gaps; only "Metastatic cancer" and "Extragonadal germ cell tumour" remain), so a reader told only "lymphoma" or "skin cancer" lands on a map of the subtypes; industry sponsors 338 to 418 of 936 across five batches (every company record cites its official site and its ClinicalTrials.gov sponsor search; acquired sponsors became aliases on the acquirer); OECI centres now list their representatives and same-country peers, which restored the backlinks gauge after the new records dipped it.
- Navigation and cross-linking (owner asks, 14 Sept night): the pathway-to-drug matrix links every pathway, count, node, phase and legend chip to its page or to the treatments table filtered by target and status (the table reads ?targets=Name&status=phase-3 style deep links, any-of per key); the header search trigger is icon-only; 106 route glyphs in the shared monoline grammar now give every section an icon on landing cards and menus; a "More in this section" strip at the foot of every navigation page cross-links its siblings, so all 130-odd tool pages reach each other without hand-written lists. Entity pages keep their own related-pages blocks.
- 15 Sept, after midnight UTC: the first full-allowance OpenAlex run added 98 institution research panels (256 live; 30 mis-attributed matches removed and skipped, see the research-attribution memory pattern in the fetcher's SKIP set); eight more classic regimens (ADE, CAF, OFF, VAC, JEB, PAD, Stanford V, ABVE-PC) took the NCI drug list to 363 of 382; Partner Therapeutics and pharma& completed the FDA oncology applicants list (78 of 78); the NCI cancer types list is complete (128 of 128) with four umbrella pages and two explainer pages.
- Worth a look: the OECI representatives carry the role "Representative ... to the Organisation of European Cancer Institutes" taken from the OECI list; their actual titles (director, CEO, head of oncology) were not verified and several are well-known figures (for example the Christie's Rob Bristow) whose records deserve a proper biography.

### 15 Sept (day, 30-minute ticks)

- Regimens and drugs: eight more NCI-listed regimens (AC, BuMel, CEM, OEPA with OPPA, COPDAC with COPP, PCV, VAMP, CEV) each tied to a Crossref-verified primary trial, plus leucovorin, nogapendekin alfa inbakicept (Anktiva), capmatinib and tepotinib; NCI A to Z list 373 of 382, the rest supportive-care drugs and two combinations without a primary dose source.
- Targets: sourced alteration rates for XPO1 (Hodgkin lymphoma), MEK (Langerhans cell histiocytosis), TOP2A (HER2-positive breast), CSF3R (chronic neutrophilic leukaemia) and ERBB4 (melanoma); prevalence gauge 100 of 130, the rest enzymes and hormone receptors where a rate is not meaningful.
- NICE: every cancer technology appraisal from TA800 to TA1191 (2022 to September 2026) is now a row or a dated, verdict-bearing note in src/data/coverage-uk.ts, read from the guidance PDFs (the chapter pages are script-rendered; the PDF link on each overview page plus pdftotext works). Dostarlimab moved from the Cancer Drugs Fund to routine funding (TA1189); tarlatamab, cabozantinib for thyroid cancer, trastuzumab deruxtecan for HER2-low breast cancer and axicabtagene for follicular lymphoma carry their rejections; terminated appraisals are recorded as such. Notes render on the product page, not in the coverage table.
- Institutions: the 19 missing NHS England Cancer Alliances (list 20 of 20, each linked to the corpus hospitals in its footprint and to its neighbours); OECI members 165 to 188 of 193 with Wikidata or own-site sourcing (FICAN, Blokhin, Turkey's institute, the Croatian coalition and the Swedish network still lack a verifiable city); OECI representatives 103 to 165 of 186, every one linked both ways with its centre. The institution ranking no longer counts links from other institutions for networks and government bodies, after the OECI itself briefly outranked Memorial Sloan Kettering.
- Research panels: 266 institutions (ten added today after removing five charity and foundation matches); the free OpenAlex allowance was 100 credits, so about ten a day; 251 not yet attempted.
- Logos: 1315 of 1571 after two fetch rounds; generic NHS lozenges, platform default icons and anything under 24 pixels are rejected and listed in NO_LOGO_IDS, and the favicon path now refuses tiny PNGs.
- Deploy note: the Vercel CLI once printed "deploy_failed: Not authorized" mid-build while the remote build carried on and aliased six minutes later. Inspect the deployment URL from the log before redeploying.
- Evening of 15 Sept: OECI members 190 of 193 (the Croatian coalition KUZ, the Swedish Network Against Cancer and the Türkiye Cancer Institute remain: no source states a seat) and representatives 182 of 186, every one linked both ways; fifteen ChEMBL approved-drug targets with HGNC cross-references (145 of 181); phase 3 sponsors 443 of 936 with head offices verified on Wikidata or company sites; the NHS coverage table shows how many further appraisals each product carries; 38 under-linked sponsors point at the pivotal-trial term so the backlinks gauge holds. Four Madrid hospitals had been counted present through a shared regional web host; they now have real pages. Wikipedia REST summaries (native language) work as a location source where Wikidata search fails.
- Late 15 Sept: the owner asked for technology coverage against Prometheus (prometheus-umber.vercel.app, the owner's skill-tree site). Of its 423 oncology technology nodes, 46 areas were missing and now have records in src/data/technologies.ts (457 technologies): spatial biology platforms, AI pathology and screening, liquid-biopsy subtypes, TIGIT/LAG-3/TIM-3/CD47/CD40, NK engagers, trispecifics, dendritic and bacterial vaccines, gamma-delta and NK cell therapy, virus-specific T cells, Lu-177 and At-211 therapy, dosimetry, twelve targeted-drug classes and four model types. New technologies must be added to SCHEMATIC_ALIAS in src/data/schematics.ts (they borrow the closest animated drawing) or the wave 8 schematic test fails. Drugs: 437 approved products; a check of 72 headline approvals from 2023 to 2026 found only China-only olverembatinib missing.
- 16 Sept, after midnight UTC: the research fetch used its 900-credit cap and added 99 institution panels (365 live); 45 matches were removed and skipped (parents such as Copenhagen University Hospital for Herlev and Rigshospitalet, Mayo Clinic for its Arizona and Florida sites, Shanghai Jiao Tong for Renji and Ruijin; charities, societies, regulators; empty results). Europe PMC literature snapshots refreshed for all 1,539 records. People without papers: the institution-filtered OpenAlex author search works (three matched before the budget ran out) and is the safe route; see the memory note. 117 institutions remain unattempted for research.
- 16 Sept, small hours: Sponsor batches 11 to 13 took the phase 3 industry list to 469 of 936 (Active Biotech, Advenchen, Merrimack, Threshold, Peregrine/Avid, Sorrento, Dong-A ST, Harbour BioMed, Viatris with Mylan and Upjohn, Organon, CSL, Pharmacosmos, Kissei, Zeria, Rovi, Denovo, Cancer Prevention Pharmaceuticals), every head office verified on Wikidata or the company site; QED sits under BridgeBio. The remaining 467 names are mostly one-trial sponsors, defunct firms with no Wikidata entry, and companies outside oncology whose trials carry a cancer tag. Logos: the favicon service now returns a 16 px placeholder with a 404 for sites it lacks, so the 270-odd organisations still without a logo need files from the owner.
- 16 Sept, morning: NICE published TA1192 (mirdametinib for NF1 plexiform neurofibromas) and it is in the UK coverage file the same day. Sponsor batches 14 to 17 took the phase 3 list to 515 of 936 (photonamic, Oakwood, Daehwa, CellSeed; Arog, Cyclacel, Galera, Idera, Infinity, Halozyme, Bellicum, Can-Fite, Cartesian, Atossa; Argos, Ascletis, Delta-Fly, Diffusion, Galena, HiberCell, Isarna, Medigene, Mundipharma, Abbisko, Acacia; Ionis, Emergent, Grifols, Mabion, IMPACT, Blaze, JW) with acquired names as aliases (Cougar, MedImmune, ILEX, Facet, Molecular Insight, GW, McNeil). The one-trial tier is being worked through by recognisable oncology names; the rest are generics makers, non-oncology firms with a cancer-tagged trial, and defunct biotechs without a Wikidata entry.

## Search and agent surface (checked 14 Sept)

What was already in place: canonical URLs, Open Graph and Twitter cards, JSON-LD (Drug, MedicalCondition, MedicalTrial, Organization, Person, Periodical, MedicalScholarlyArticle, BreadcrumbList, WebSite with SearchAction), noindex on /embed/, a dated sitemap of every indexable page, robots.txt, IndexNow, llms.txt and llms-full.txt, per-record Markdown under /api/v1/context/, per-record JSON under /api/v1/entities/, OpenAPI 3.1, JSON Schema, RDF triples, Atom feeds, the CLI and MCP packages.

Added: every entity page now links its Markdown and JSON twins with rel="alternate" so agents and crawlers reach them from the HTML; every JSON-LD node carries dateModified, the CC BY-NC licence and isPartOf the dataset; a schema.org Dataset node on /api/ and /about/ lists every distribution with its licence and citation; indexable pages ask for full snippets and large image previews; robots.txt names the AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended and others) and lets them read the JSON API, while search engines still skip the raw JSON duplicates.

Still yours: Google Search Console verification (TXT token), Bing Webmaster Tools, submitting the Dataset to Google Dataset Search (it reads the JSON-LD once indexed), a Zenodo DOI to put in CITATION.cff and the Dataset node, and a decision on separate-language URLs (hreflang) if the eight interface languages should ever be indexed separately.

## Accounts for watchlist sync (built 14 Sept, removed 21 Sept)

Removed 21 Sept 2026: onco.cc keeps no accounts. Sign-in and personal data live at https://me.onco.cc/ (private repository onco-me); the top-bar button is a link to its bridge page.

## Review and polish phase (started 10 Sept, late)
- [x] UK coverage: all 56 "NICE position not yet researched" rows resolved from NICE guidance pages and the MHRA register on 10 Sept (29 funded, 2 Cancer Drugs Fund, 5 in appraisal with dates, 13 refused or terminated, 6 not UK-licensed, 1 never appraised); five earlier notes corrected. Not checked: the Scottish Medicines Consortium (client-rendered site); relacorilant and cetuximab sarotalocan confirmed on no UK or EU register.
- [x] Launch review agent: 13,976 pages crawled; 5 broken link targets fixed (new /coverage/ index); dashes, "as of" and "spike" removed from component copy; /hub/ canonical to /roadmap/; newsletter descriptions; 2 heading jumps; 9 tables wrapped for mobile. Merged 10 Sept.
- [x] Duplicate records merged 10 Sept: cstone, hengrui, pancan, 16 journals that also existed as src-* collections, seven reversed-name people, three "-term" twins and nine more the scan found; removed ids kept as aliases; vercel.json path redirects do not fire on this project, so scripts/build-redirect-stubs.ts writes static stub pages for each (live and resolving). Left for a human look: gap-fill collections versus institutions for ALSF, St Baldrick's, MRA and PCF, and bcrf/macmillan versus their src-* sources; dashes, "as of" and "spike" cleared from data text on 10 Sept (185 strings in 41 files) with a house-style test that exempts only companies, journals, people, terms and sources until the duplicate-merge agent lands; still yours: the hub idea titled "As of dates" (a feature name), the `spikes/` directory name and `spike` tag, the corrections page linking the repo root
- [x] Ask OnCo quality pass: 60 new natural questions score 100% (from 74%); new intents for evidence grade, regulator approvals, companies, investors, roadmaps and journals; survival figures kept out of every answer sentence; old floors kept. Merged 10 Sept.
- [ ] Owner's day of review on return: click through the eight-language switch and RTL, the 3D molecules on a phone, the graph explorer, the startups and completeness pages

## Deploy note (10 Sept, late)
One `vercel deploy` failed after upload with "Not authorized" (reason deploy_failed) while the token still worked; the next chain redeployed the same tree. If it recurs, check the Vercel dashboard for the inspect URL in /tmp/vercel-tick.log.

## Merge lessons (10 Sept)
- Agents working in parallel add the same drug or person; run a duplicate-id scan across src/data before validate and fold the poorer copy into the richer one.
- Every new nav item needs label and blurb in the eight nav dictionaries.
- Snapshot files under src/data/universe-lists can collide; keep the completeness envelope names and give other scripts their own file.

## Queued agent briefs (launch when a slot frees; 20-agent cap)
- [x] Plain-language sentences: every term, idea and person covered 10 Sept; gauge 5,519 of 6,303 (88%); remainder is trials and newer records (about 140 technologies, 28 targets, 45 bottlenecks, 146 papers, new tests and complementary records) into src/data/simple/part-e.ts; brief drafted 10 Sept, blocked on the 20-agent cap
- [x] Insurance rankings (/coverage/rankings/) and Getting costs down (/costs/, 29 ideas): merged 10 Sept (/costs/ with ideas wave-costs). Brief drafted 10 Sept; owner ask: "build a section for insurance rankings for oncology, coverage, costs ranges and add another section for getting costs down and ideas around that".
- [x] Startups, YC and VC map with investors: live 10 Sept (/startups/, /investors/; 62 YC, 187 startups, 69 investors)
- [x] Donors in the heroes section: merged 10 Sept (41 donors, 15 foundations)
- [x] Open Medical Registry links per section: merged 10 Sept (133 tools, /open-tools/)

## 16 Sept 2026: launch day

Shipped today, each behind the full gate: glossary rebuilt (twenty categories, regular grid, per-term pictures); models table overflow fixed and long tokens wrap in every table; initials placeholders for organisations and people without images; journal wordmarks; email signup box wired to `NEXT_PUBLIC_SIGNUP_ACTION`; 61 people given papers via Europe PMC; 17 ChEMBL targets; six NCI supportive-care drugs; six Cancer Statistics key papers; provenance tags hidden from readers; nine dead websites and four Wikipedia links repaired after a full link sweep; repository metadata brought to 1.0.0 (homepage onco.cc, citation date, changelog).

Owner-only, still open:
- Email list: create a Buttondown list (free tier, no card) and set `NEXT_PUBLIC_SIGNUP_ACTION` to `https://buttondown.com/api/emails/embed-subscribe/<username>` in Vercel, then redeploy; or give the agent an address to use as a mailto fallback.
- Google Search Console TXT token and Bing Webmaster import; confirm www.onco.cc is attached in Vercel.
- ~~Supabase keys for accounts (magic-link sign-in) if wanted at launch.~~ Superseded 21 Sept: onco.cc has no accounts; see "Accounts moved to me.onco.cc" below.
- npm publish of `onco` and the MCP server after the name clash is resolved; Zenodo DOI for the dataset release.
- Review the two bot pull requests and the factcheck patches listed above.

## To do: make OnCo agentically accessible and accessible by AI (owner request, 16 Sept 2026)

The site already ships a static JSON API with CORS, per-entity Markdown context files, `llms.txt` and `llms-full.txt`, an OpenAPI 3.1 document, Atom feeds, RDF triples and an MCP server plus CLI under `packages/`. The owner wants this pushed further so agents and AI systems can use OnCo directly. Concrete items, in priority order:
- Publish the MCP server and CLI to npm (name clash to resolve first) and register the MCP server in the public directories; add a one-line install to README and `/api/`.
- Every page links its own machine forms in `<head>` (`alternate` links to JSON, Markdown and the entity's OpenAPI path) and states them in a visible footer line, so an agent landing on any page can find the data.
- [x] Discovery under `/.well-known/`: `mcp.json` (the server, its tools and the HTTP entry points) and a copy of `llms.txt`, both generated from `MACHINE` by `scripts/build-context.ts` and held in step by `src/lib/agent-surface.test.ts`. The AI crawl policy in `src/app/robots.ts` was already in place. No `ai-plugin.json`: that format requires a contact email and the project does not publish one, so the repository's issues page is the contact in `mcp.json` instead.
- [x] Provenance on API responses: `X-OnCo-License` and `X-OnCo-Provenance` on `/api/v1/*` in `vercel.json`, so an agent that fetches a record without loading the page still gets the licence and the caveat.
- Schema.org JSON-LD on every entity page (MedicalEntity, Drug, MedicalCondition, ClinicalTrial, Organization, Person) generated from the graph.
- Bulk downloads: one compressed JSON and one Parquet or CSV per kind at `/api/v1/bulk/`, refreshed at build time, with the dataset licence attached.
- Task-shaped endpoints for agents: "what changed since <date>", "trials recruiting for <cancer> in <country>", "compare <drug A> and <drug B>", each with a documented example in the OpenAPI file.
- A tool-use evaluation set (questions with expected entity ids) so regressions in agent usefulness are caught in CI, building on `src/lib/ask.test.ts`.
- Rate and provenance headers on API responses (`X-OnCo-Provenance`, `Last-Modified`) so agents can cite and cache.

## Roadmap pointer (16 Sept 2026)

The owner's patient-first roadmap (a real-case "For me", persistent cancer choice, trial and cancer subscriptions, per-cancer "what changed", a first-60-days guide, when-to-call red cards, decision pages, outcome-based centre choice, appointment prep with answers) is recorded as batch K, items 101 to 109, in docs/IMPROVEMENTS-100.md.

- [ ] Add Enso Bioscience as a company (owner request, 16 Sept 2026): its site ensobioscience.com shows only "Launching Soon" with an email list, so there is nothing sourced to record yet; ask the owner what it does and where it is based, or revisit when the site publishes.

### Fix list (after the 16 Sept office-network check)

- [x] Issue 12 (odfalik, 16 Sept): breadcrumb links cannot be clicked because the strip's negative bottom margin lets the page header cover them. Fix: lift the breadcrumb above the header (relative, z-index) and confirm with elementFromPoint on /companies/noetik/. **Done:** issue 12 closed 16 Sept 2026; the breadcrumb nav carries `relative z-10`, which is the fix proposed here.
- [ ] Office network: TLS to onco.cc is reset by a server-name filter on the office side (plain HTTP and other names on the same edge address work; every outside vantage returns 200). Not a site fault and Cloudflare would not change it. Ask the office IT filter to allow onco.cc and www.onco.cc, or use a hotspot. Once the appliance vendor is known, submit the domain for categorisation.

### Roadmap additions (owner, 16 Sept)

- [ ] Parker Institute for Cancer Immunotherapy (parkerici.org): the institute is already a record; pull its useful entities the way the FCCT page was mined: member cancer centres and their leads, PICI investigators, PICI-backed companies and spin-outs, and the trials it sponsors, each linked back to the institute.
- [ ] Do the same for other institutions with public network or portfolio pages (Cancer Research UK institutes, Stand Up To Cancer dream teams, NCI-designated centre consortia, EMBL and Institut Curie partner lists), one institution a tick, so every institution page links out to people, companies and trials rather than standing alone.

### Registry waves 6 and 7 (16 Sept 2026, evening)

- Trials wave 6: 1,616 industry-sponsored phase 1/2 to 3 trials from the ClinicalTrials.gov cache that earlier waves left out (recruiting or active), taking trials from 1,701 to 3,317. Cancers come from the registry's condition terms matched against OnCo's cancer names and a keyword table; 528 basket studies map only to the advanced-solid-tumour page. Trials naming only non-cancer conditions (myasthenia gravis, HPV infection, neurofibromatosis) were left out.
- Products waves 6 and 7: 87 investigational agents that are interventions in recorded trials and were missing as products, each linked to its trials, cancers and sponsor; modality comes from the name stem or the registry's own description, and the record says so. Registry misspellings of recorded drugs (fuzzy match), formulations, combinations and immunology drugs used for side effects were filtered out. Generators live in /tmp/drafts on the owner's machine (gen-trials-wave6.ts, gen-wave6.ts) and should move into scripts/ as fetch-ctgov-waves.ts.
- Still open: 568 code-named agents whose registry text gives no modality (needs sponsor pages), and a weekly refetch so new registrations flow in.

### China deep dive, wave 1 (16 Sept 2026, evening)

- Eleven NMPA-approved cancer medicines that were missing joined china.ts's earlier set: benmelstobart, iruplinalkib, flumatinib, utidelone, inetetamab, linperlisib, surufatinib, Endostar, Oncorine (H101), QL1706 and mecapegfilgrastim, each with its China approval row, developer and cancer links; five developers added (Biostar, 3SBio, Juventas, Shanghai Yingli, Shanghai Sunway). China rows added for befotertinib, fluzoparib, pamiparib and dabrafenib.
- Left out on purpose because the approval facts were not certain enough: unecritinib, ripertamab, becotatug vedotin, satri-cel, vorolanib, socazolimab, plinabulin. Next: confirm those from NMPA notices, then the Chinese sponsors in the registry cache with no company record (Jacobio, ImmVira, Binhui, Beijing Mabworks, Chengdu Zenitar and about twenty more).
- Two Hansoh records exist (hansoh and hansoh-pharma); merge them. Gumarontinib turned out to be the INN of glumetinib (SCC244), so the duplicate was folded into the glumetinib record.

### Office access finding (16 Sept, evening)

- The owner's "You're offline" pages at UCSF are the service worker's fallback after the campus network resets TLS for the onco.cc name; the site loads in Panama and Los Angeles. Not caching. Ask UCSF IT to allow onco.cc and www.onco.cc, or submit the domain for categorisation with the filter vendor.
- The service worker now waits for the network after its short timeout when no cached copy exists, so slow connections no longer see the offline page; the offline page explains the filtered-network case.

### Polycythaemia vera page (16 Sept 2026, owner request)

- New cancer record /cancers/polycythaemia-vera/ with diagnosis, risk-adapted standard of care, state of the art, a history from Vaquez (1892) to rusfertide's approval (2026), open problems and a pipeline; seven pivotal trials (CYTO-PV, RESPONSE, RESPONSE-2, PROUD-PV with CONTINUATION-PV, Low-PV, MAJIC-PV, VERIFY) with primary endpoints; eight plain-English terms (JAK2 V617F, phlebotomy, haematocrit, erythrocytosis, hepcidin, aquagenic pruritus, erythromelalgia, post-PV myelofibrosis); two ideas (clone-directed therapy toward treatment-free remission; hepcidin control as first-line treatment in low-risk disease). The eight PV medicines now link to the page.
- Left for later: aspirin as a drug record (it is referenced in PV care and cancer prevention but has no entity), and an essential thrombocythaemia page built the same way.

### Essential thrombocythaemia page and aspirin record (16 Sept 2026, evening)

- New cancer record /cancers/essential-thrombocythaemia/ built like the polycythaemia vera page (IPSET risk groups, PT-1 and MAJIC-ET trials, CALR and MPL biomarkers, prefibrotic myelofibrosis look-alike), on the bone marrow drawing; hydroxyurea, anagrelide, bomedemstat and the interferons link to it.
- Aspirin now has a drug record covering clot prevention in PV and ET and the prevention evidence (CAPP2 in Lynch syndrome, ASPREE in the healthy elderly, Add-Aspirin ongoing); the PV page references it again.

### Radiation expansion, wave 1 (16 Sept 2026, owner request)

- 23 technologies the radiation section lacked: VMAT, radiosurgery, adaptive radiotherapy, surface guidance, motion management, hypofractionation, SABR for oligometastases, HDR and LDR brachytherapy, pencil-beam proton therapy, total body and total skin electron therapy, superficial X-rays, cobalt-60, the global access gap, radiosensitisers, radioprotectors, the linear-quadratic model, hypoxia modification, dose painting, knowledge-based planning, in vivo dosimetry, radiogenomics; 12 clinic terms (alpha/beta ratio, BED, target volumes, organs at risk, breath-hold, fiducials, hypoxia, oxygen enhancement ratio, dermatitis, pneumonitis, necrosis, second cancers). Each technology is aliased to an existing drawing.
- Next waves: the landmark fractionation and radiosurgery trials (START, FAST-Forward, CHHiP, PACE-B, HYPO-RT-PC, RTOG 0617, CALGB 9343, PRIME II, LUMINA, NRG CC001, N0574, DAHANCA 5, IMPORT LOW, NSABP B-39, CHISEL, CATNON, Stupp, QUARTZ, JCOG0403), radiosensitiser and radioprotector drug records (nimorazole, palifermin, NBTXR3), radiation side-effect management, and the mathematical models group if approved.

### Subtype pages and radiation wave 2 (16 Sept 2026, evening)

- Cancers now carry a `parent` field: pleural and peritoneal mesothelioma have pages of their own under mesothelioma, and 50-odd existing records (lymphoma, sarcoma, skin, brain, childhood, MPN subtypes, uveal melanoma, paediatric gliomas) are wired to their broader type. The parent page lists its subtypes in a strip at the top of the overview; the subtype page shows "Part of". Remaining: breast, lung, leukaemia and biliary subtypes have no parent cancer page (those are sections), and the plain-text `subtypes` lists on other cancers still need branching into pages, one family a tick.
- Radiation wave 2: 19 landmark trials (START-B, FAST-Forward, CHHiP, PACE-B, HYPO-RT-PC, RTOG 0617, CALGB 9343, PRIME II, LUMINA, IMPORT LOW, NSABP B-39, CHISEL, JCOG0403, N0574, NRG CC001, QUARTZ, the Stupp trial, CATNON, DAHANCA 5) with primary endpoints and publications.
- Roadmap row 112: rank startup requests by urgency and commerciality with the scoring dimensions.

### Link report, radiation wave 3 and the Chinese review (17 Sept 2026, early)

- Pull request 15 (benskamps) merged: the link checker now reports gone, unreachable and blocked separately; the audit page leads with links that are actually gone (about 1 percent) and shows refused ones as live to readers. The next weekly links run fills the new fields.
- Radiation wave 3: nimorazole, NBTXR3 (CE mark 2019), pilocarpine (FDA 1994), avasopasem (FDA complete response 2023) and evofosfamide (failed phase 3s), plus Nanobiotix; palifermin already existed.
- Chinese version: 5,404 TL;DRs are translated and read fluently on a 12-record sample; none is left in English. Coverage is the gap: cancers 100 of 110, drugs 823 of 1,013, technologies 411 of 480, targets 99 of 162, companies 764 of 995, trials 694 of 3,345 (registry ingests). One terminology slip fixed (mesothelioma now 胸膜间皮瘤). Next: translate the new cancer, radiation and China records first, then targets; keep drug names in Latin script as the file does now.

### Parent pages for breast, lung, leukaemia and biliary tract cancer (17 Sept 2026)

- Four overview cancer records so the subtype pages (HR-positive, HER2-positive, TNBC, DCIS, male breast; NSCLC, SCLC; ALL, AML, CLL, CML, hairy cell, CMML, BPDCN; cholangiocarcinoma, gallbladder, ampullary) show "Part of" and the parent lists them at the top. Each overview holds screening, staging and shared history and points to the subtype pages for treatment. Remaining text-only subtypes on other cancers still to branch.
- Chinese: 56 new TL;DRs for the polycythaemia vera, essential thrombocythaemia, mesothelioma subtype, China and radiation records.

### Radiation wave 4 and Chinese wave 2 (17 Sept 2026)

- Radiation wave 4: 21 chemoradiation, nodal, de-escalation and prophylactic irradiation trials (CROSS, INT-0116, German rectal CAO/ARO/AIO-94, RAPIDO, PRODIGE 23, ACT II, RTOG 91-11, Bonner cetuximab, RTOG 1016, De-ESCALaTE, RTOG 9601, HORRAD, POP-RT, Slotman and Takahashi PCI, EORTC 22922, MA.20, DBCG 82b/c, RTOG 9402, EORTC 26951, EORTC 22033). The wave 2 Stupp record was a duplicate of the existing EORTC 26981 page and was removed.
- Chinese waves 2 to 8: 537 TL;DRs covering every cancer page, target, technology, term, idea, institution and curated drug and company; what remains is registry-ingested trials and products and about 130 people.

### Subtype pages: thyroid and head and neck (17 Sept 2026)

- Thyroid: papillary, follicular, medullary and anaplastic thyroid cancer as pages under the thyroid record (surveillance of microcarcinomas, no radioactive iodine for low risk after ESTIMABL2 and IoN, selpercatinib for RET-mutant medullary disease, dabrafenib-trametinib for BRAF-mutant anaplastic disease).
- Head and neck: oropharyngeal (HPV), laryngeal and hypopharyngeal, and oral cavity cancer as pages under the head and neck record, linked to RTOG 91-11, RTOG 1016, De-ESCALaTE, the Bonner trial, KEYNOTE-048 and the Tata Memorial trials. All seven carry Chinese TL;DRs.
- Ovarian: high-grade serous, low-grade serous, clear cell, mucinous and adult granulosa cell tumour pages under the ovarian record, with Chinese TL;DRs.
- Kidney (clear cell, papillary, chromophobe), testicular (seminoma, non-seminoma) and oesophageal (squamous cell, adenocarcinoma) subtype pages added under their parents, with Chinese TL;DRs.
- Bladder: non-muscle-invasive and muscle-invasive urothelial cancer pages under the bladder record, with Chinese TL;DRs.
- Sarcoma and lymphoma: leiomyosarcoma, liposarcoma, synovial sarcoma, marginal zone lymphoma and cutaneous T-cell lymphoma pages under their parents, with Chinese TL;DRs. Cancer pages now number 140.
- Chinese: the last 131 people translated (OECI representatives from their fixed sentence, hand translations for the exceptions). Every kind is now fully translated except registry-ingested trials (694 of 3,365) and products (114).
- Next: prostate by risk group as a family of stage pages.

### Translations load on demand; registry records translated (17 Sept 2026)

- The TL;DR component and the browser tables imported all eight language dictionaries and the simplified-English table statically, so every page shipped about ten megabytes of translations in its JavaScript. They now load per language on demand through src/lib/tldr-tables.ts: English readers download none; a reader who picks Chinese downloads Chinese once. English shows without a mark until a table arrives.
- Chinese TL;DRs generated for 2,678 registry-ingested trials and products from their record fields (phase, status, sponsor, drugs, cancer ids, modality); 46 remain whose cancers or modality have no Chinese mapping yet.

### Corpus in client JavaScript (17 Sept 2026)

- After the translation tables moved to on-demand loading, one chunk of about 18 MB remained: the whole corpus, bundled because client components imported graph-backed libraries. The 20 guideline pages are fixed (src/lib/guidelines-shared.ts holds the client-safe helpers; the graph stays server-side). The four tool pages (tumor-board, navigator, interactions, explore) are fixed the same way: matchRows, powerRows and validateInteractions moved into server-only files (biomarker-match-rows.ts, relevance-rows.ts, interactions-validate.ts) and the client-safe helpers stay graph-free. Check the largest chunk after each build; no page should reference it.

### Owner requests 17 Sept 2026 (evening)

- Anocca (Södertälje, Sweden; TCR-T) added from its website. Ribodyne (San Diego) could not be added: no website resolves under ribodyne.com, .bio, .ai or .io and no public source was reachable, so it needs a description or link from the owner before a record is written.
- Biophysics dimension approved: build the "Mathematical and biophysical models" technology group (growth and kill kinetics, radiobiology models, PK/PD and systems pharmacology, evolutionary and adaptive-therapy dynamics, spatial and agent-based models, digital twins) with a third tab on /models/; BioModels, PhysiCell and CancerModels.Org added to the data-sources candidates.
- The site lists what it connects to at /data-sources/ (in use versus candidates, with licence, access and pipeline for each).

### Owner reports 17 Sept 2026 (night)

- Watch button: works in the built site (headless Chrome: the page hydrates, a click flips the button to Watching and the list is stored); no script errors. If it does nothing on a device, the page JavaScript is not loading there, which matches the UCSF network block, or storage is disabled in private browsing. A small confirmation after clicking would still help and is queued.
- Signup page: rewritten as account creation (magic-link sign-in, no password, watchlist and saved views synced) with the newsletter wording removed. Accounts switch on when NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in the Vercel project (a Supabase project with email auth enabled); until then the page says account creation is being switched on. (Removed 21 Sept 2026: accounts live at me.onco.cc.)
- Types strip on parent cancer pages restyled as proper pills (the icon sat above the label). Navigator rows carry a visual: technology schematic, molecule for the top drug rows, kind icon otherwise. Landscape grid: cancer, target and company headers link to their pages.
- Cross-link audit still to do: tables and facets across the site that show cancer, target or company names as plain text.

### Mathematical and biophysical models group (17 Sept 2026, night)

- 22 model technologies (Gompertzian growth, log-kill, Norton-Simon, Goldie-Coldman, resistance dynamics, adaptive therapy, evolutionary game theory, clonal evolution, reaction-diffusion glioma, agent-based simulations, tumour-immune dynamics, QSP, PK/PD, body-surface-area dosing, TCP and NTCP, the four Rs and repopulation, doubling time, angiogenesis and vascular normalisation, solid stress, metastatic seeding and dormancy, residual disease kinetics, patient digital twins), each with its originators, the trial or practice it shaped and the primary paper, aliased to existing drawings and listed on /models/ as the "Mathematical model" type with Chinese TL;DRs.
- Schematic aliases must point at a base drawing, not at another alias: the resolver does not chain (clonal-evolution-tracking resolves to wes-wgs, radiomics to radiology-ai-screening, oncology-pharmacogenomics to germline-testing).

**Changelog (17 Sept):** `scripts/changelog-sync.ts` rewrites the Unreleased section of CHANGELOG.md from the commit log; it runs inside `npm run build` and the ship chain passes the pending commit subject as its argument so the deploy that carries a change also lists it. Cutting a release means adding a `## [x.y.z] - date` heading with hand-written notes; the script then starts the Unreleased range after the commit whose subject names that version.

**Cloudflare caching (owner ask, 17 Sept):** roadmap row 113 in docs/IMPROVEMENTS-100.md has the steps. Agent side shipped: vercel.json now sends `Cache-Control: public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800` for the public JSON snapshots and images, so Vercel's edge (or Cloudflare's, once fronted) serves them for a day. Owner side: Cloudflare zone, nameservers, proxied CNAME to cname.vercel-dns.com, SSL Full (strict), one cache-everything rule; then tell the agent so the ship chain gains a purge call. Read Vercel's note on third-party CDNs before switching the proxy on.

**Accounts through WorkOS (17 Sept; removed 21 Sept):** superseded by me.onco.cc; see "Accounts moved to me.onco.cc" below.

**Accounts moved to me.onco.cc (owner decision, 21 Sept):** onco.cc is the public, signed-out site and stores nothing personal, neither in the browser nor in any cloud. The WorkOS PKCE flow, the Supabase account paths, the welcome step, the per-user account profile, the preference and cloud sync and the /welcome/ page were removed from this repository; the Supabase migration and README moved to the private me.onco.cc repository. The header's Sign in/up pill is now a plain link to `https://me.onco.cc/?back=<current onco.cc address, encoded>` (src/components/AccountMenu.tsx); the signed-in site brings the reader back to that address. /signup/ is the newsletter page only again (NEXT_PUBLIC_SIGNUP_ACTION and NEXT_PUBLIC_SIGNUP_LIST are the only variables it reads). Vercel side: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are no longer read by this site and can be deleted from the project; `NEXT_PUBLIC_WORKOS_CLIENT_ID` is not read either and can go too. The WorkOS redirect URI `https://onco.cc/signup/` can be removed from the dashboard once me.onco.cc has its own. The two paragraphs below describe the removed code and stay as history.

**Cloud profiles, stage one (21 Sept, removed the same day):** replaced by server-side storage on me.onco.cc.

## Loading experience and caching (24 Sept 2026)

Owner report: opening a record such as /cancers/tnbc/ showed nothing until the whole page arrived, with no browser spinner. What was measured first (live, 24 Sept): the TNBC HTML is 1.31 MB uncompressed but 155 KB on the wire (brotli); 59% of the file is the inline RSC payload, which React places after the visible content (first payload script at byte 535,564, after the last section), so the header, TL;DR and first section are already in the first bytes; the JavaScript is 1.1 MB compressed (2.6 MB on /drugs/pembrolizumab/, the molecule viewer) and is what makes the page interactive only after about 5 s at 1.6 Mbps. Every page was served `cache-control: public, max-age=0, must-revalidate`; `/_next/static/*` was already `immutable` from the platform and `/api/v1/*` already had `s-maxage=3600, stale-while-revalidate=86400`.

**What shows during navigation now.** The export is static, so a first visit gets finished HTML and nothing streams. A click on a link of this site starts a 3 px accent bar at the top of the viewport (src/components/NavProgress.tsx, no dependency; still rather than creeping under prefers-reduced-motion or `<html data-motion~="reduced">`); it completes when the route commits. The router keeps the header and footer and shows a skeleton of the destination (src/components/Skeletons.tsx via loading.tsx at the root, `[kind]`, `[kind]/[id]` and `cancers/[id]`) once the route tree is known: at once when the link's tree prefetch landed, otherwise as the first bytes of the payload arrive; the page replaces it when its payload has been read. The export writes per-segment prefetch files (`__next._tree.txt`, `__next.$d$kind.$d$id.__PAGE__.txt`), which is what lets the skeleton appear before the 700 KB page segment has downloaded. The skeletons are client components, so each page's payload carries one module reference rather than their markup. Verified in `next dev` with headless Chrome at 1.6 Mbps (bar running within the first sample after the click, skeleton drawn while the payload loaded, page committed and bar faded); the production build should be checked once by clicking a record link with the network throttled.

**Prefetch policy.** Dense record lists (chips, cards, quick links, the Related pages, pipeline trial lists, drug chips) use src/components/IntentLink.tsx: `prefetch={false}` until hover, focus or touch, then Next's default. Without it every link entering the viewport fetched its whole destination payload. The header, breadcrumbs and a page's few primary links keep the viewport prefetch.

**Caching (vercel.json).** Pages and their `.txt` payloads: `public, max-age=0, s-maxage=86400, stale-while-revalidate=604800` (edge keeps them a day, serves stale for a week while refetching; browsers revalidate each visit). The rule comes first so the snapshot and image rules after it override for their paths (later rule wins for the same header). `/_next/static/*`, `/api/v1/*` and `sw.js` are excluded and keep their existing headers. Test: src/lib/vercel-headers.test.ts. Pre-existing and left alone: `/trials/*` pages fall under the snapshot rule (`max-age=3600`) because `/trials/` is also a snapshot directory.

**Above the fold.** Geist Sans stays preloaded (display swap, the next/font defaults); Geist Mono is no longer preloaded (identifiers and years further down). Every `<img>` is lazy, async-decoded and carries width and height (RowAvatar, PulseBoard, the CI badge fixed). The organ and technology drawings are canvases drawn on the client from mesh props (no SVG markup in the HTML). Test: src/app/record-fold.test.ts (header, TL;DR and tab strip before the first section; no blocking script before it; image attributes; markup ceilings per sample record and the skeletons under 12 KB).

**Measuring.** `npm run perf:tti [base] [paths...]` (scripts/perf-tti.ts) prints HTML and script bytes, first and largest contentful paint and time to interactive at 1.6 Mbps for the sample pages; `--check` exits 1 over the ceilings written from the live numbers. Dev-server numbers only compare with each other.

**Section bytes of the TNBC page (visible markup 536 KB; recommendation to the information-architecture agent for what to move to sub-pages):** Related pages 171 KB (32%), In development 83 KB (15%), Overview 61 KB (11%), Expert centres 31 KB (6%), right-hand column 31 KB (6%), Trials 20 KB, Key papers 18 KB, Subtypes and biomarkers 15 KB, Standard of care 14 KB, History 13 KB, What changed 11 KB, Questions to ask 9 KB, Papers 3 KB; chrome before main 19 KB, head 7 KB, page header 5 KB, tab bar 2 KB, footer 24 KB. Deferring Related pages, In development and Expert centres would halve the markup and the payload with it.
