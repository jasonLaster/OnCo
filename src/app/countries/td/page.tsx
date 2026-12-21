import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const TD_DIVE = getCountryDive("td");

export const metadata: Metadata = pageMeta({ title: TD_DIVE.title, description: TD_DIVE.description, path: "/countries/td/" });

export default function ChadPage() {
  return <CountryDeepDive dive={TD_DIVE} />;
}
