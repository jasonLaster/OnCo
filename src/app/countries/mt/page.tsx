import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const MT_DIVE = getCountryDive("mt");

export const metadata: Metadata = pageMeta({ title: MT_DIVE.title, description: MT_DIVE.description, path: "/countries/mt/" });

export default function MaltaPage() {
  return <CountryDeepDive dive={MT_DIVE} />;
}
