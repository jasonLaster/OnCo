import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const LU_DIVE = getCountryDive("lu");

export const metadata: Metadata = pageMeta({ title: LU_DIVE.title, description: LU_DIVE.description, path: "/countries/lu/" });

export default function LuxembourgPage() {
  return <CountryDeepDive dive={LU_DIVE} />;
}
