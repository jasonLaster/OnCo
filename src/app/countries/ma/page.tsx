import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const MA_DIVE = getCountryDive("ma");

export const metadata: Metadata = pageMeta({ title: MA_DIVE.title, description: MA_DIVE.description, path: "/countries/ma/" });

export default function MoroccoPage() {
  return <CountryDeepDive dive={MA_DIVE} />;
}
