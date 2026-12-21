import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const CH_DIVE = getCountryDive("ch");

export const metadata: Metadata = pageMeta({ title: CH_DIVE.title, description: CH_DIVE.description, path: "/countries/ch/" });

export default function SwitzerlandPage() {
  return <CountryDeepDive dive={CH_DIVE} />;
}
