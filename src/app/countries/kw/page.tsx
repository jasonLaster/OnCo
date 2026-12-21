import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const KW_DIVE = getCountryDive("kw");

export const metadata: Metadata = pageMeta({ title: KW_DIVE.title, description: KW_DIVE.description, path: "/countries/kw/" });

export default function KuwaitPage() {
  return <CountryDeepDive dive={KW_DIVE} />;
}
