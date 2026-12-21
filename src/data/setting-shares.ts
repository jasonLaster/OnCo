import { siteContentData } from "@/lib/convex-site";

/**
 * Setting shares for the addressable population estimator (/market/).
 *
 * Two editorial ranges per cancer, each a deliberately wide [low, high] fraction with a source:
 *
 *  - `subtypeShare`: the fraction of the GLOBOCAN site total that this OnCo cancer represents, needed
 *    because GLOBOCAN reports by organ site (all breast cancer, all lung cancer, all leukaemia). Omitted
 *    when the OnCo cancer is the whole site.
 *  - `settings`: the fraction of newly diagnosed patients who reach a treatment setting in their disease
 *    course. "Advanced or metastatic" combines patients with distant disease at diagnosis (SEER stage
 *    distribution) with those who relapse after treatment for earlier-stage disease; the range brackets
 *    both. Haematological cancers have no stage and are treated systemically at diagnosis, so the
 *    "systemic therapy at diagnosis" setting is near 1.
 *
 * These are ranges, not point estimates, and they are US-derived (SEER) where a stage distribution is
 * cited; stage at diagnosis is later in most of the world, so the true share is higher outside high-income
 * countries. Anything more precise needs a registry study for the specific cancer and country.
 */
export type Setting = { id: string; label: string; share: [number, number]; source: { label: string; url: string }; note?: string };

export type SettingShares = { cancerId: string; subtypeShare?: { share: [number, number]; source: { label: string; url: string }; note?: string }; settings: Setting[] };

const _data = siteContentData<{
  settingShares: SettingShares[];
}>("matrix/setting-shares");

export const settingShares: SettingShares[] = _data.settingShares;

export const settingSharesFor = (cancerId: string) => settingShares.find((s) => s.cancerId === cancerId);
