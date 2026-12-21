import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const BI_DIVE = getCountryDive("bi");

export const metadata: Metadata = pageMeta({ title: BI_DIVE.title, description: BI_DIVE.description, path: "/countries/bi/" });

export default function BurundiPage() {
  return <CountryDeepDive dive={BI_DIVE} />;
}
