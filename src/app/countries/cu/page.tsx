import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const CU_DIVE = getCountryDive("cu");

export const metadata: Metadata = pageMeta({ title: CU_DIVE.title, description: CU_DIVE.description, path: "/countries/cu/" });

export default function CubaPage() {
  return <CountryDeepDive dive={CU_DIVE} />;
}
