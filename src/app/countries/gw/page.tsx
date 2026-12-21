import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const GW_DIVE = getCountryDive("gw");

export const metadata: Metadata = pageMeta({ title: GW_DIVE.title, description: GW_DIVE.description, path: "/countries/gw/" });

export default function GuineaBissauPage() {
  return <CountryDeepDive dive={GW_DIVE} />;
}
