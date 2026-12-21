import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const GM_DIVE = getCountryDive("gm");

export const metadata: Metadata = pageMeta({ title: GM_DIVE.title, description: GM_DIVE.description, path: "/countries/gm/" });

export default function GambiaPage() {
  return <CountryDeepDive dive={GM_DIVE} />;
}
