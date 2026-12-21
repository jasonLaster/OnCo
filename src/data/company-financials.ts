import { siteContentData } from "@/lib/convex-site";

/**
 * Financial snapshots for public companies in the corpus, one row per company and fiscal year.
 *
 * Rules: every figure is as reported in the company's own annual report, Form 10-K or Form 20-F for the
 * fiscal year shown, in the company's reporting currency, rounded to one decimal place in billions. Where a
 * company does not report an oncology aggregate the field is left empty rather than estimated. Product
 * sales are the company's recognised revenue for that product (for partnered products this is the
 * company's share or collaboration revenue, as noted). Sources point at the filing index or annual
 * report page; figures should be re-checked there before they are relied on.
 */
export type Currency = "USD" | "CHF" | "EUR" | "JPY" | "DKK";

export type ProductSales = { name: string; drugId?: string; sales: number; note?: string };

export type CompanyFinancials = {
  companyId: string;
  fiscalYear: string;
  currency: Currency;
  /** Oncology revenue as the company reports it, billions. Empty when no oncology aggregate is disclosed. */
  oncologyRevenue?: number;
  /** Total revenue, billions. */
  totalRevenue?: number;
  topProducts: ProductSales[];
  /** Research and development expense, billions (company total, all therapeutic areas). */
  rdSpend?: number;
  /** Cash, cash equivalents and marketable securities at year end, billions, as the company groups them. */
  cash?: number;
  source: { label: string; url: string };
  note?: string;
};

const _data = siteContentData<{
  companyFinancials: CompanyFinancials[];
  CURRENCY_SYMBOL: Record<Currency, string>;
}>("catalog/company-financials");

export const companyFinancials: CompanyFinancials[] = _data.companyFinancials;
export const CURRENCY_SYMBOL: Record<Currency, string> = _data.CURRENCY_SYMBOL;

export const financialsFor = (companyId: string) => companyFinancials.filter((f) => f.companyId === companyId);

export const fmtBn = (n: number | undefined, c: Currency) => (n === undefined ? "" : `${CURRENCY_SYMBOL[c]}${n.toFixed(1)}bn`);
