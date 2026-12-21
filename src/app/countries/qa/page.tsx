import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const QA_DIVE = getCountryDive("qa");

export const metadata: Metadata = pageMeta({ title: QA_DIVE.title, description: QA_DIVE.description, path: "/countries/qa/" });

export default function QatarPage() {
  return <CountryDeepDive dive={QA_DIVE} />;
}
