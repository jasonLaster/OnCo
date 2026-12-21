import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const TJ_DIVE = getCountryDive("tj");

export const metadata: Metadata = pageMeta({ title: TJ_DIVE.title, description: TJ_DIVE.description, path: "/countries/tj/" });

export default function TajikistanPage() {
  return <CountryDeepDive dive={TJ_DIVE} />;
}
