import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const CL_DIVE = getCountryDive("cl");

export const metadata: Metadata = pageMeta({ title: CL_DIVE.title, description: CL_DIVE.description, path: "/countries/cl/" });

export default function ChilePage() {
  return <CountryDeepDive dive={CL_DIVE} />;
}
