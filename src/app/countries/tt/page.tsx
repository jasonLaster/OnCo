import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const TT_DIVE = getCountryDive("tt");

export const metadata: Metadata = pageMeta({ title: TT_DIVE.title, description: TT_DIVE.description, path: "/countries/tt/" });

export default function TrinidadAndTobagoPage() {
  return <CountryDeepDive dive={TT_DIVE} />;
}
