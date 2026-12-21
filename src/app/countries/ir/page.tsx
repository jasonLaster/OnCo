import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CountryDeepDive } from "@/components/CountryDeepDive";
import { getCountryDive } from "@/data/country-dives";
const IR_DIVE = getCountryDive("ir");

export const metadata: Metadata = pageMeta({ title: IR_DIVE.title, description: IR_DIVE.description, path: "/countries/ir/" });

export default function IranPage() {
  return <CountryDeepDive dive={IR_DIVE} />;
}
