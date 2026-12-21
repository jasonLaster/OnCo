import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const ZW_DIVE = getCountryDive("zw");

export const metadata: Metadata = pageMeta({ title: ZW_DIVE.title, description: ZW_DIVE.description, path: "/countries/zw/" });

export default function ZimbabwePage() {
  return <CountryDeepDive dive={ZW_DIVE} />;
}
