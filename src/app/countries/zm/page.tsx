import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const ZM_DIVE = getCountryDive("zm");

export const metadata: Metadata = pageMeta({ title: ZM_DIVE.title, description: ZM_DIVE.description, path: "/countries/zm/" });

export default function ZambiaPage() {
  return <CountryDeepDive dive={ZM_DIVE} />;
}
