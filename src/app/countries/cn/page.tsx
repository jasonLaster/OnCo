import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { graph } from "@/lib/graph";
import type { Entity } from "@/lib/schema";
import { ChipList, Container, EntityCard, EntityLink, GroupKicker, PageHeader, Section } from "@/components/ui";
import { CountryTrialsSection } from "@/components/TrialsHere";
import { countryExtras } from "@/data/country-extras";
import { GLOBOCAN } from "@/lib/globocan";
import { deals, DEAL_TYPE_LABEL } from "@/data/deals";
import { regionalApprovals } from "@/data/regional-approvals";
import data from "../../../../public/openalex/countries.json";
import { routeFor } from "@/lib/kinds";
import { StaticTable, type StaticColumn, type StaticRow } from "@/components/filters/StaticTable";
import { pageRows } from "@/lib/static-tables";
import { CHINA_TRIAL_COLUMNS, CHINA_TRIALS_TABLE, chinaCompanies, chinaTrialRows, chinaTrials } from "@/lib/tables/china";

export const metadata: Metadata = pageMeta({
  title: "Cancer in China",
  description: "China in oncology: the cancer burden and what is being done about it, the NMPA and CDE reforms, NRDL price negotiation, Healthy China 2030, hepatitis B vaccination, the domestic PD-1s, ADCs, bispecifics, CAR-Ts and KRAS inhibitors approved by the NMPA, the companies and out-licensing deals, the institutions and the people, every fact with a primary source.",
  path: "/countries/cn/",
});

type Raw = { years: number[]; countries: Record<string, { name: string; works: Record<string, number>; total: number; trials?: number }> };

const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });

/** Sourced facts used by the country page. Each carries the primary link it came from. */
const CHINA_FACTS = {
  cancerStats: {
    source: doi("Han B, Zheng R, Zeng H, et al. Cancer incidence and mortality in China, 2022. J Natl Cancer Cent 2024", "10.1016/j.jncc.2024.01.006"),
    newCases: "about 4.8 million new cancer cases in 2022",
    deaths: "about 2.6 million cancer deaths in 2022",
    asir: "age-standardised incidence 201.61 per 100,000",
    asmr: "age-standardised mortality 96.47 per 100,000",
    topFive: "lung, colorectal, thyroid, liver and stomach cancers made up 57.42% of new cases",
    trends: "from 2000 to 2018 incidence rose about 1.4% a year while mortality fell about 1.3% a year; oesophageal, stomach and liver cancer rates are falling, thyroid, prostate and cervical rates rising",
    registries: "estimates projected from 106 registries with continuous monitoring from 2010 to 2018, among the 700 registries that reported high-quality data in 2018",
  },
  survival: {
    source: doi("Cancer statistics in China: epidemiology, risk factors, and prevention. Chin J Cancer Res 2025", "10.21147/j.issn.1000-9604.2025.06.04"),
    text: "age-standardised five-year relative survival for all cancers improved from 30.9% in 2003 to 2005 to 43.7% in 2019 to 2021",
  },
  healthyChina2030: {
    source: { label: "Healthy China 2030 Planning Outline (State Council, October 2016)", url: "https://www.gov.cn/zhengce/2016-10/25/content_5124174.htm" },
    target: "raise the overall cancer five-year survival rate by 15% by 2030 and lift life expectancy to 79.0 years",
    secondary: doi("Investigation and analysis of the status of cancer health popularization in China, 2023. World J Clin Oncol 2024", "10.5306/wjco.v15.i10.1269"),
  },
  hbv: {
    source: doi("Qu C, Chen T, Fan C, et al. Efficacy of neonatal HBV vaccination on liver cancer and other liver diseases over 30-year follow-up of the Qidong Hepatitis B Intervention Study. PLoS Med 2014", "10.1371/journal.pmed.1001774"),
    text: "in Qidong, Jiangsu, 39,292 newborns assigned to vaccination between 1985 and 1990 (34,441 controls were not vaccinated at birth, though two thirds of them had catch-up vaccination at age 10 to 14) had 84% (95% CI 23 to 97%) protection against HBV-related primary liver cancer before age 30 and 72% lower HBsAg carriage by young adulthood",
  },
  nrdl: {
    source2017: doi("Zhang Y, et al. The impacts of government reimbursement negotiation on targeted anticancer medication price, volume and spending in China. BMJ Glob Health 2021", "10.1136/bmjgh-2021-006196"),
    text2017: "the 2017 negotiation listed 15 targeted anticancer medicines and left the cost per defined daily dose 48.9% below what the earlier trend predicted",
    source2018: doi("Cai L, et al. Impact of the national drug price negotiation policy on the utilization, cost, and accessibility of anticancer medicines in China. J Glob Health 2022", "10.7189/jogh.12.11016"),
    text2018: "the dedicated 2018 oncology round added 17 innovative anticancer medicines to the list",
    sourceTrend: doi("Price trend, clinical benefit and within-class competition of drugs for metastatic non-small cell lung cancer in China. Lancet Reg Health West Pac 2026", "10.1016/j.lanwpc.2026.101915"),
    textTrend: "for metastatic lung cancer drugs the largest price fall comes at NRDL negotiation (median 54.8% reduction)",
    sourceRenewal: doi("Factors associated with renewal outcomes for anti-cancer drugs in China's NRDL negotiation. Expert Rev Pharmacoecon Outcomes Res 2026", "10.1080/14737167.2026.2715984"),
    textRenewal: "of 104 anticancer drugs negotiated between 2017 and 2023, 68 were renewed",
    nhsa: { label: "National Healthcare Security Administration (NHSA)", url: "https://www.nhsa.gov.cn/" },
  },
  research: {
    source: { label: "OpenAlex works, primary topic subfield 2730 (Oncology), whole counting; ClinicalTrials.gov sites", url: "https://openalex.org" },
  },
  npc: {
    source: doi("Chan KCA, Woo JKS, King A, et al. Analysis of plasma Epstein-Barr virus DNA to screen for nasopharyngeal cancer. N Engl J Med 2017", "10.1056/NEJMoa1701717"),
    text: "plasma EBV DNA screening of 20,174 asymptomatic men in Hong Kong found 34 nasopharyngeal cancers, 71% at stage I or II versus 20% in an unscreened historical cohort",
  },
} as const;

const fmt = (n: number) => n.toLocaleString("en-GB");

const DEAL_COLUMNS: StaticColumn[] = [
  { key: "date", label: "Date", sortable: true, numeric: false, className: "whitespace-nowrap text-muted" },
  { key: "year", label: "Year", filterable: true, hide: "hidden xl:table-cell" },
  { key: "from", label: "From" },
  { key: "to", label: "To" },
  { key: "asset", label: "Asset", className: "max-w-sm" },
  { key: "upfront", label: "Upfront", className: "whitespace-nowrap" },
  { key: "total", label: "Total", className: "whitespace-nowrap" },
  { key: "type", label: "Type", filterable: true, className: "text-muted" },
];

function Src({ s }: { s: { label: string; url: string } }) {
  return <a href={s.url} rel="noopener" className="underline decoration-dotted text-muted hover:text-foreground">{s.label}</a>;
}

function Pair({ problem, doing, sources }: { problem: React.ReactNode; doing: React.ReactNode; sources: Array<{ label: string; url: string }> }) {
  return (
    <div className="card p-4 grid gap-3 md:grid-cols-2">
      <div><div className="kicker mb-1">The problem</div><p className="text-[15px] leading-relaxed">{problem}</p></div>
      <div><div className="kicker mb-1">What is being done</div><p className="text-[15px] leading-relaxed">{doing}</p></div>
      <div className="md:col-span-2 text-xs text-muted">Sources: {sources.map((s, i) => <span key={s.url}>{i > 0 ? "; " : ""}<Src s={s} /></span>)}</div>
    </div>
  );
}

export default function ChinaPage() {
  const g = graph();
  const raw = data as Raw;
  const cn = raw.countries.CN;
  const y0 = raw.years[0], y1 = raw.years[raw.years.length - 1];
  const extra = countryExtras.CN;
  const F = CHINA_FACTS;

  const institutions = g.kind("institution").filter((e) => e.country === "CN");
  const institutionIds = new Set(institutions.map((e) => e.id));
  const companies = chinaCompanies();
  const companyIds = new Set(companies.map((e) => e.id));
  const people = g.kind("person").filter((e) => (e.institutionId && institutionIds.has(e.institutionId)) || e.tags.includes("china") || e.companies.some((c) => companyIds.has(c)));
  const drugs = g.kind("drug").filter((e) => e.approvals.some((a) => /^(China|CN)$/i.test(a.region)) || (e.companies.some((c) => companyIds.has(c)) && e.tags.includes("china")));
  const trials = chinaTrials(companyIds);
  const regulators = ["nmpa-cde", "nhsa", "ncc-china", "csco", "caca", "ctong"].map((id) => g.get(id)).filter((e): e is Entity => !!e);
  const cnApprovals = Object.entries(regionalApprovals).filter(([, row]) => row.CN?.status === "approved" || row.CN?.status === "conditional");
  const chinaDeals = deals.filter((d) => d.from.country === "CN" || (d.from.id && companyIds.has(d.from.id)) || (d.to.id && companyIds.has(d.to.id))).sort((a, b) => b.date.localeCompare(a.date));

  const byModality = (re: RegExp) => drugs.filter((d) => re.test(d.modality)).sort((a, b) => a.name.localeCompare(b.name));
  const groups: Array<[string, Entity[]]> = [
    ["PD-1 and PD-L1 antibodies", byModality(/PD-1|PD-L1/i).filter((d) => !/bispecific/i.test(d.modality))],
    ["Bispecific antibodies", byModality(/bispecific/i).filter((d) => !/ADC/i.test(d.modality))],
    ["Antibody-drug conjugates", byModality(/ADC/i)],
    ["Cell therapies", byModality(/cell therapy|CAR-T/i)],
    ["Kinase inhibitors and other small molecules", byModality(/small.molecule|TKI|kinase|inhibitor/i).filter((d) => !/ADC|antibody/i.test(d.modality))],
  ];
  const grouped = new Set(groups.flatMap(([, list]) => list.map((d) => d.id)));
  groups.push(["Other products approved in China", drugs.filter((d) => !grouped.has(d.id)).sort((a, b) => a.name.localeCompare(b.name))]);

  // The page carries the first trial rows; the rest is /api/v1/tables/china-trials.json, fetched on demand.
  const trialTable = pageRows(CHINA_TRIALS_TABLE, chinaTrialRows(trials));
  const dealRows: StaticRow[] = chinaDeals.map((d) => {
    const from = d.from.id ? g.get(d.from.id) : undefined, to = d.to.id ? g.get(d.to.id) : undefined;
    return {
      id: d.id,
      date: d.date,
      year: d.date.slice(0, 4),
      from: from ? { text: from.name, href: routeFor(from) } : d.from.name,
      to: to ? { text: to.name, href: routeFor(to) } : d.to.name,
      asset: { text: d.assetText, href: d.source, ext: true, sub: d.status === "terminated" ? "terminated" : undefined },
      upfront: d.upfront,
      total: d.total,
      type: DEAL_TYPE_LABEL[d.type],
    };
  });

  const growth = cn.works[String(y0)] ? Math.round(((cn.works[String(y1)] - cn.works[String(y0)]) / cn.works[String(y0)]) * 100) : undefined;

  return (
    <>
      <PageHeader kicker={<GroupKicker id="who"><span className="text-muted"> · </span><Link href="/countries/" className="kicker hover:text-foreground">Countries</Link></GroupKicker>}
        title="Cancer in China"
        lede={`About ${F.cancerStats.newCases.replace("about ", "")} and ${F.cancerStats.deaths.replace("about ", "")}; ${fmt(cn.works[String(y1)])} oncology papers in ${y1} (up ${growth ?? "n/a"}% since ${y0}) and ${fmt(cn.trials ?? 0)} registered clinical trials of all kinds, not only cancer, with a Chinese site. Since its first home-grown targeted cancer drug, icotinib, was approved in 2011, China has approved its own PD-1 antibodies, ADCs, bispecifics, CAR-Ts and KRAS inhibitors and licensed them to Western pharma. This page pairs each problem with what is being done about it, and links every number to its source.`} />
      <Container className="pb-16">
        {/* ---------- Numbers ---------- */}
        <Section title="Key figures" aside={<span className="text-xs text-muted">National Cancer Center report on 2022; OpenAlex and ClinicalTrials.gov via the countries table</span>}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["New cases, 2022", F.cancerStats.newCases.replace("about ", "≈ ").replace(" new cancer cases in 2022", ""), F.cancerStats.source],
              ["Deaths, 2022", F.cancerStats.deaths.replace("about ", "≈ ").replace(" cancer deaths in 2022", ""), F.cancerStats.source],
              ["Age-standardised incidence", "201.61 per 100,000", F.cancerStats.source],
              ["Age-standardised mortality", "96.47 per 100,000", F.cancerStats.source],
              [`Oncology papers, ${y1}`, fmt(cn.works[String(y1)]), F.research.source],
              [`Growth ${y0} to ${y1}`, growth === undefined ? "n/a" : `+${growth}%`, F.research.source],
              ["Registered trials of all kinds with a site in China", fmt(cn.trials ?? 0), F.research.source],
              ["Population", `${extra.population} million`, { label: "World Bank", url: "https://data.worldbank.org/indicator/SP.POP.TOTL" }],
            ].map(([label, value, src]) => (
              <div key={label as string} className="card p-4">
                <div className="text-xs text-muted">{label as string}</div>
                <div className="text-2xl font-semibold tabular-nums mt-1">{value as string}</div>
                <div className="text-[11px] mt-1"><Src s={src as { label: string; url: string }} /></div>
              </div>
            ))}
          </div>
          <p className="text-sm text-muted mt-3 max-w-4xl">The National Cancer Center&apos;s 2024 report: {F.cancerStats.topFive}; {F.cancerStats.trends}. Figures are {F.cancerStats.registries}. GLOBOCAN {GLOBOCAN.year} gives an age-standardised incidence of {extra.incidence} and mortality of {extra.mortality} per 100,000 for China in {GLOBOCAN.year}: a later year and a separate estimate, on the same world standard population (<a className="underline" href={extra.gcoUrl} rel="noopener">IARC fact sheet</a>).</p>
        </Section>

        {/* ---------- Problems paired with responses ---------- */}
        <Section title="Problems and what is being done">
          <div className="grid gap-4">
            <Pair
              problem={<>Digestive cancers dominate. Stomach, liver and oesophageal cancer sit in the top five by deaths. The National Cancer Center report credits part of the fall in upper gastrointestinal cancers to control of risk factors: Helicobacter pylori, hepatitis B and C, tobacco, alcohol, food contaminated with aflatoxin and pickled vegetables. Qidong in Jiangsu is a rural area with a high incidence of liver cancer related to hepatitis B.</>}
              doing={<>Newborn hepatitis B vaccination prevents liver cancer: the Qidong cluster-randomised trial showed {F.hbv.text}. The National Cancer Center report says China has promoted screening for upper gastrointestinal cancer since 2005 and that two million people had standardised endoscopic screening by 2019. PD-1 antibody combinations, with chemotherapy or in CARES-310 with rivoceranib, from five trials run by Chinese companies (<EntityLink e={g.get("jupiter-06")!} />, <EntityLink e={g.get("escort-1st")!} />, <EntityLink e={g.get("rationale-306")!} />, <EntityLink e={g.get("orient-16")!} />, <EntityLink e={g.get("cares-310")!} />) are now first-line standards in oesophageal, gastric and liver cancer, and the first Claudin 18.2 CAR-T (<EntityLink e={g.get("satricabtagene-autoleucel")!} />) was approved in China for gastric cancer in June 2026.</>}
              sources={[F.hbv.source, F.cancerStats.source, { label: "National Cancer Center", url: "https://www.chinancpcn.org.cn/" }]} />
            <Pair
              problem={<>Fewer than half of patients survive five years. Age-standardised five-year relative survival for all cancers was {F.survival.text.split(" improved from ")[1]?.split(" to 43.7%")[0] ?? "30.9% in 2003 to 2005"} and 43.7% in 2019 to 2021, the latest figure in the source.</>}
              doing={<>The Healthy China 2030 outline (2016) set a national target to {F.healthyChina2030.target}; the Healthy China Action (2019) made cancer one of fifteen special actions with screening, early diagnosis and standardised treatment goals. Survival has {F.survival.text.split("survival for all cancers ")[1]}. National quality-control centres, tumour boards and CSCO and CACA guidelines aim to standardise treatment across provinces.</>}
              sources={[F.healthyChina2030.source, F.survival.source, F.healthyChina2030.secondary]} />
            <Pair
              problem={<>Paying for innovation. Before 2017 most insured patients paid for expensive targeted cancer drugs entirely out of pocket, except in a few provinces and cities; the cost of cancer treatment was often catastrophic for families, and a listed drug could still be unavailable because public hospitals had little incentive to stock it under drug-cost ratios, global budgets and zero mark-up rules.</>}
              doing={<>The National Healthcare Security Administration (<EntityLink e={g.get("nhsa")!} />) now negotiates the National Reimbursement Drug List every year: {F.nrdl.text2017}; {F.nrdl.text2018}; and {F.nrdl.textTrend}. Listed drugs come up for renewal ({F.nrdl.textRenewal}), and a dual-channel policy (2021) lets designated pharmacies dispense negotiated drugs alongside hospitals. CAR-T cell therapies were priced at about CN¥ 1 million or more in 2024, according to the trade report linked from the JW Therapeutics record.</>}
              sources={[F.nrdl.source2017, F.nrdl.source2018, F.nrdl.sourceTrend, F.nrdl.sourceRenewal, F.nrdl.nhsa]} />
            <Pair
              problem={<>China-only evidence travels badly. Registration trials run entirely in China with chemotherapy comparators (sintilimab&apos;s ORIENT-11) were rejected by the FDA in 2022, and camrelizumab plus rivoceranib has drawn three complete response letters over manufacturing and inspection findings, so Chinese PD-1s reached Western patients years late or not at all.</>}
              doing={<>The NMPA and CDE reforms since 2015 (backlog cleared, ICH membership 2017, acceptance of overseas data, breakthrough and conditional pathways) made Chinese trials faster; companies now run multiregional confirmatory studies (<EntityLink e={g.get("rationale-302")!} /> for tislelizumab, <EntityLink e={g.get("harmoni-3")!} /> for ivonescimab, ASTRIDE for serplulimab, FRESCO-2 for fruquintinib) and license Western rights to partners who run them. Tislelizumab, toripalimab, penpulimab, fruquintinib, zanubrutinib, ensartinib and ciltacabtagene autoleucel now hold FDA approvals.</>}
              sources={[{ label: "FDA ODAC, 10 February 2022 (sintilimab)", url: "https://www.fda.gov/advisory-committees/advisory-committee-calendar/february-10-2022-meeting-oncologic-drugs-advisory-committee-meeting-announcement-02102022" }, { label: "CDE", url: "https://www.cde.org.cn" }, { label: "NMPA", url: "https://www.nmpa.gov.cn" }]} />
            <Pair
              problem={<>Quantity over differentiation. More than a dozen PD-1 and PD-L1 antibodies are approved in China, many for the same indications, and kinase inhibitors crowd the EGFR and ALK classes: the 2026 lung cancer price study cited in the card on paying for innovation counted 16 EGFR and 8 ALK inhibitors approved in China for metastatic disease.</>}
              doing={<>The next wave is differentiated: PD-1 x VEGF and PD-1 x CTLA-4 bispecifics (<EntityLink e={g.get("ivonescimab")!} />, <EntityLink e={g.get("cadonilimab")!} />), topoisomerase-payload ADCs (<EntityLink e={g.get("sacituzumab-tirumotecan")!} />, <EntityLink e={g.get("trastuzumab-rezetecan")!} />, <EntityLink e={g.get("izalontamab-brengitecan")!} />), fully human BCMA CAR-Ts and solid-tumour CAR-Ts, and BTK degraders. Western pharma is buying it: the deals below total tens of billions of dollars in headline value, most signed since 2023.</>}
              sources={[{ label: "Deals table below, each with the announcing company's newsroom", url: "#deals" }]} />
            <Pair
              problem={<>Nasopharyngeal carcinoma is endemic in Guangdong, Guangxi and Hong Kong, tied to Epstein-Barr virus, and until 2021 had no approved immunotherapy.</>}
              doing={<>Sun Yat-sen University Cancer Center trials under Jun Ma and colleagues set induction chemotherapy and EBV DNA-guided treatment; <EntityLink e={g.get("jupiter-02")!} /> made toripalimab the first PD-1 antibody approved for nasopharyngeal cancer in China (2021) and the US (2023), with penpulimab following in the US in 2025. {F.npc.text.charAt(0).toUpperCase() + F.npc.text.slice(1)}, pointing to a screening route for endemic regions.</>}
              sources={[F.npc.source, { label: "JUPITER-02 (Nature Medicine 2021)", url: "https://doi.org/10.1038/s41591-021-01444-0" }]} />
          </div>
        </Section>

        {/* ---------- Regulators, payers, societies ---------- */}
        <Section title="Regulator, payer and guideline bodies">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{regulators.map((e) => <EntityCard key={e.id} e={e} />)}</div>
        </Section>

        {/* ---------- Approved products ---------- */}
        <Section title={`NMPA-approved products (${drugs.length})`} aside={<Link href="/regulatory/regions/" className="text-sm underline">All regions</Link>}>
          <p className="text-sm text-muted mb-3 max-w-4xl">Domestic innovative products and the imports China approved, grouped by modality. Each product page lists the indication and year; the regional approvals table has {cnApprovals.length} products with an NMPA approval or conditional approval on record.</p>
          <div className="grid gap-4 lg:grid-cols-2">
            {groups.filter(([, list]) => list.length).map(([label, list]) => (
              <div key={label} className="card p-4">
                <div className="font-medium mb-2">{label} <span className="text-muted text-sm">({list.length})</span></div>
                <ChipList items={list} />
              </div>
            ))}
          </div>
        </Section>

        {/* ---------- Trials ---------- */}
        <Section title={`Key trials (${trials.length})`}>
          <p className="text-sm text-muted mb-3 max-w-4xl">Registration trials of Chinese drugs, newest first. The ORIENT, RATIONALE, CameL, JUPITER, CAPSTONE and GEMSTONE programmes tested Chinese PD-(L)1 antibodies, mostly in trials run only in China; HARMONi is the programme for the PD-1 x VEGF bispecific ivonescimab; LEGEND-2 is where Carvykti began; FURLONG and AENEAS are the head-to-head EGFR trials.</p>
          <StaticTable rows={trialTable.rows} more={trialTable.more} columns={CHINA_TRIAL_COLUMNS} noun="trials" url defaultSort={{ key: "year", dir: -1 }} />
        </Section>

        {/* ---------- Companies and deals ---------- */}
        <Section title={`Companies (${companies.length})`} aside={<Link href="/companies/" className="text-sm underline">All companies</Link>}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{companies.sort((a, b) => a.name.localeCompare(b.name)).map((e) => <EntityCard key={e.id} e={e} compact />)}</div>
        </Section>

        <Section id="deals" title={`Out-licensing and acquisitions (${chinaDeals.length})`} aside={<Link href="/deals/" className="text-sm underline">Deal map</Link>}>
          <p className="text-sm text-muted mb-3 max-w-4xl">Terms as announced by the parties: upfront is cash at signing, total is the headline figure including milestones. Where a number is not public the cell is empty.</p>
          <StaticTable rows={dealRows} columns={DEAL_COLUMNS} noun="deals" defaultSort={{ key: "date", dir: -1 }} />
        </Section>

        {/* ---------- Institutions and people ---------- */}
        <CountryTrialsSection iso2="CN" />

        <Section title={`Institutions (${institutions.length})`} aside={<Link href="/institutions/" className="text-sm underline">Map and ranking</Link>}>
          <ChipList items={institutions.sort((a, b) => a.name.localeCompare(b.name))} />
        </Section>
        <Section title={`People (${people.length})`} aside={<Link href="/people/" className="text-sm underline">All people</Link>}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{people.sort((a, b) => a.name.localeCompare(b.name)).map((e) => <EntityCard key={e.id} e={e} compact />)}</div>
        </Section>

        {/* ---------- Sources ---------- */}
        <Section title="Sources and caveats">
          <ul className="list-disc pl-5 space-y-1 text-sm text-muted max-w-4xl">
            <li><Src s={F.cancerStats.source} />: the National Cancer Center&apos;s official estimate for 2022; numbers are model projections from registry data, not counts.</li>
            <li><Src s={F.survival.source} />; <Src s={F.healthyChina2030.source} /> (Chinese); <Src s={F.healthyChina2030.secondary} />.</li>
            <li><Src s={F.hbv.source} />: cluster-randomised, Qidong, 1985 to 1990 birth cohorts, followed to 2013.</li>
            <li>NRDL: <Src s={F.nrdl.source2017} />; <Src s={F.nrdl.source2018} />; <Src s={F.nrdl.sourceTrend} />; <Src s={F.nrdl.sourceRenewal} />; <Src s={F.nrdl.nhsa} /> (official notices in Chinese).</li>
            <li><Src s={F.npc.source} />.</li>
            <li>Approvals: <a className="underline" href="https://www.nmpa.gov.cn" rel="noopener">NMPA</a> and <a className="underline" href="https://www.cde.org.cn" rel="noopener">CDE</a> notices (Chinese), with the company announcement and primary publication linked on each product and trial page. Research output: OpenAlex whole counting, which under-represents Chinese-language journals; trials: every ClinicalTrials.gov study with a site in China, for any condition and not only cancer, which misses studies registered only on ChiCTR.</li>
            <li>Deal terms are as announced by the parties and link to the announcing company&apos;s newsroom; Chinese company names follow their English filings.</li>
          </ul>
        </Section>
      </Container>
    </>
  );
}
