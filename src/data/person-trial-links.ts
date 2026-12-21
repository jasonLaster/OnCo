import { siteContentData } from "@/lib/convex-site";
import type { AmbiguousAuthorship, PersonTrialLink } from "./person-trial-authorship";

export type PersonTrialLinksFile = {
  generatedAt: string;
  links: Record<string, PersonTrialLink[]>;
  ambiguousCount: number;
  ambiguous: AmbiguousAuthorship[];
};

const personTrialLinks: PersonTrialLinksFile = siteContentData<PersonTrialLinksFile>("catalog/person-trial-links");

export default personTrialLinks;
