import type { IngestionPool } from "./ingestion-pool";

/**
 * The full-text ingestion pools registered in one place (docs/INGESTION-WORKFLOW.md, stage 4). A new pool is one
 * line appended at the end of this file, and nowhere else.
 *
 * `paper-results.ts` merges each pool's results after every file it lists by hand, and `index.ts` appends each pool's
 * records to its slices after every pool it wires by hand, both in this order. Order can change what a slice holds,
 * so append; do not sort.
 *
 * `paper-results.ts` imports this file, so a pool listed here must not read the merged paper results when it is
 * imported. A pool written with `definePool` reads them only when `index.ts` first appends it.
 */
export const ingestionPools: IngestionPool[] = [];

import { pool168 } from "./ingestion-backfill-pool168-floor-2026-12"; ingestionPools.push(pool168);
import { pool169 } from "./ingestion-backfill-pool169-floor-2026-12"; ingestionPools.push(pool169);
import { pool188 } from "./ingestion-backfill-pool188-abstract-2026-12"; ingestionPools.push(pool188);
import { pool189 } from "./ingestion-backfill-pool189-rare-2026-12"; ingestionPools.push(pool189);
import { pool190 } from "./ingestion-backfill-pool190-heme-ks-2026-12"; ingestionPools.push(pool190);
import { pool191 } from "./ingestion-backfill-pool191-all-ks-2026-12"; ingestionPools.push(pool191);
import { pool192 } from "./ingestion-backfill-pool192-colorectal-2026-12"; ingestionPools.push(pool192);
import { pool193 } from "./ingestion-backfill-pool193-breast-2026-12"; ingestionPools.push(pool193);
import { pool194 } from "./ingestion-backfill-pool194-rcc-2026-12"; ingestionPools.push(pool194);
import { pool195 } from "./ingestion-backfill-pool195-nsclc-2026-12"; ingestionPools.push(pool195);
import { pool196 } from "./ingestion-backfill-pool196-cll-prostate-2026-12"; ingestionPools.push(pool196);
import { pool197 } from "./ingestion-backfill-pool197-mcrc-2026-12"; ingestionPools.push(pool197);
import { pool198 } from "./ingestion-backfill-pool198-lung-2026-12"; ingestionPools.push(pool198);
import { pool199 } from "./ingestion-backfill-pool199-prostate-2026-12"; ingestionPools.push(pool199);
import { pool200 } from "./ingestion-backfill-pool200-breast-2026-12"; ingestionPools.push(pool200);
import { pool201 } from "./ingestion-backfill-pool201-lung-2026-12"; ingestionPools.push(pool201);
import { pool202 } from "./ingestion-backfill-pool202-screening-2026-12"; ingestionPools.push(pool202);
import { pool203 } from "./ingestion-backfill-pool203-gap70-biliary-2026-12"; ingestionPools.push(pool203);
import { pool204 } from "./ingestion-backfill-pool204-lung-2026-12"; ingestionPools.push(pool204);
import { pool205 } from "./ingestion-backfill-pool205-prevention-2026-12"; ingestionPools.push(pool205);
import { pool206 } from "./ingestion-backfill-pool206-access-prostate-2026-12"; ingestionPools.push(pool206);
import { pool207 } from "./ingestion-backfill-pool207-reviews-2026-12"; ingestionPools.push(pool207);
import { pool208 } from "./ingestion-backfill-pool208-breast-2026-12"; ingestionPools.push(pool208);
import { pool209 } from "./ingestion-backfill-pool209-germline-2026-12"; ingestionPools.push(pool209);
import { pool210 } from "./ingestion-backfill-pool210-lung-2026-12"; ingestionPools.push(pool210);
import { pool211 } from "./ingestion-backfill-pool211-pancreatic-2026-12"; ingestionPools.push(pool211);
import { pool212 } from "./ingestion-backfill-pool212-oncology-approvals-2026-12"; ingestionPools.push(pool212);
import { pool213 } from "./ingestion-backfill-pool213-detection-2026-12"; ingestionPools.push(pool213);
import { pool214 } from "./ingestion-backfill-pool214-pancreas-prostate-2026-12"; ingestionPools.push(pool214);
import { pool215 } from "./ingestion-backfill-pool215-trial-research-2026-12"; ingestionPools.push(pool215);
import { pool216 } from "./ingestion-backfill-pool216-dipg-2026-12"; ingestionPools.push(pool216);
import { pool217 } from "./ingestion-backfill-pool217-nrg1-2026-12"; ingestionPools.push(pool217);
import { pool218 } from "./ingestion-backfill-pool218-prostate-2026-12"; ingestionPools.push(pool218);
import { pool219 } from "./ingestion-backfill-pool219-lung-2026-12"; ingestionPools.push(pool219);
import { pool220 } from "./ingestion-backfill-pool220-pancreatic-2026-12"; ingestionPools.push(pool220);
import { pool221 } from "./ingestion-backfill-pool221-biliary-2026-12"; ingestionPools.push(pool221);
import { pool222 } from "./ingestion-backfill-pool222-colorectal-2026-12"; ingestionPools.push(pool222);
import { pool223 } from "./ingestion-backfill-pool223-prostate-2026-12"; ingestionPools.push(pool223);
import { pool224 } from "./ingestion-backfill-pool224-detection-2026-12"; ingestionPools.push(pool224);
import { pool225 } from "./ingestion-backfill-pool225-pancreatic-2026-12"; ingestionPools.push(pool225);
import { pool226 } from "./ingestion-backfill-pool226-gi-2026-12"; ingestionPools.push(pool226);
import { pool227 } from "./ingestion-backfill-pool227-detection-2026-12"; ingestionPools.push(pool227);
import { pool228 } from "./ingestion-backfill-pool228-sarcoma-dipg-2026-12"; ingestionPools.push(pool228);
import { pool229 } from "./ingestion-backfill-pool229-risk-2026-12"; ingestionPools.push(pool229);
import { pool230 } from "./ingestion-backfill-pool230-biomarkers-2026-12"; ingestionPools.push(pool230);
import { pool231 } from "./ingestion-backfill-pool231-registry-care-2026-12"; ingestionPools.push(pool231);
import { pool232 } from "./ingestion-backfill-pool232-pancreatic-2026-12"; ingestionPools.push(pool232);
import { pool233 } from "./ingestion-backfill-pool233-dipg-2026-12"; ingestionPools.push(pool233);
import { pool234 } from "./ingestion-backfill-pool234-pet-ros1-2026-12"; ingestionPools.push(pool234);
import { pool235 } from "./ingestion-backfill-pool235-detection-2026-12"; ingestionPools.push(pool235);
import { pool236 } from "./ingestion-backfill-pool236-tsc-2026-12"; ingestionPools.push(pool236);
import { pool237 } from "./ingestion-backfill-pool237-registry-access-2026-12"; ingestionPools.push(pool237);
import { pool238 } from "./ingestion-backfill-pool238-lesotho-2026-12"; ingestionPools.push(pool238);
import { pool239 } from "./ingestion-backfill-pool239-namibia-2026-12"; ingestionPools.push(pool239);
import { pool240 } from "./ingestion-backfill-pool240-screening-registry-2026-12"; ingestionPools.push(pool240);
import { pool241 } from "./ingestion-backfill-pool241-tnbc-2026-12"; ingestionPools.push(pool241);
import { pool242 } from "./ingestion-backfill-pool242-lung-2026-12"; ingestionPools.push(pool242);
import { pool243 } from "./ingestion-backfill-pool243-ret-ros1-2026-12"; ingestionPools.push(pool243);
import { pool244 } from "./ingestion-backfill-pool244-molecular-2026-12"; ingestionPools.push(pool244);
import { pool245 } from "./ingestion-backfill-pool245-vhl-nmibc-2026-12"; ingestionPools.push(pool245);
import { pool246 } from "./ingestion-backfill-pool246-skin-2026-12"; ingestionPools.push(pool246);
import { pool247 } from "./ingestion-backfill-pool247-tsc-2026-12"; ingestionPools.push(pool247);
import { pool248 } from "./ingestion-backfill-pool248-saint-lucia-2026-12"; ingestionPools.push(pool248);
import { pool249 } from "./ingestion-backfill-pool249-cervical-2026-12"; ingestionPools.push(pool249);
import { pool250 } from "./ingestion-backfill-pool250-fight-pros-2026-12"; ingestionPools.push(pool250);
import { pool251 } from "./ingestion-backfill-pool251-detection-2026-12"; ingestionPools.push(pool251);
import { pool252 } from "./ingestion-backfill-pool252-childhood-2026-12"; ingestionPools.push(pool252);
import { pool253 } from "./ingestion-backfill-pool253-breast-2026-12"; ingestionPools.push(pool253);
import { pool254 } from "./ingestion-backfill-pool254-detection-2026-12"; ingestionPools.push(pool254);
import { pool255 } from "./ingestion-backfill-pool255-dipg-2026-12"; ingestionPools.push(pool255);
import { pool256 } from "./ingestion-backfill-pool256-registries-2026-12"; ingestionPools.push(pool256);
import { pool257 } from "./ingestion-backfill-pool257-liver-2026-12"; ingestionPools.push(pool257);
import { pool258 } from "./ingestion-backfill-pool258-prevention-2026-12"; ingestionPools.push(pool258);
import { pool259 } from "./ingestion-backfill-pool259-breast-2026-12"; ingestionPools.push(pool259);
import { pool260 } from "./ingestion-backfill-pool260-registries-2026-12"; ingestionPools.push(pool260);
import { pool261 } from "./ingestion-backfill-pool261-access-2026-12"; ingestionPools.push(pool261);
import { pool262 } from "./ingestion-backfill-pool262-ivermectin-2026-12"; ingestionPools.push(pool262);
import { pool263 } from "./ingestion-backfill-pool263-access-2026-12"; ingestionPools.push(pool263);
import { pool264 } from "./ingestion-backfill-pool264-breast-access-2026-12"; ingestionPools.push(pool264);
import { pool265 } from "./ingestion-backfill-pool265-detection-prevention-2026-12"; ingestionPools.push(pool265);
import { pool266 } from "./ingestion-backfill-pool266-detection-2026-12"; ingestionPools.push(pool266);
import { pool267 } from "./ingestion-backfill-pool267-lesotho-her2-2026-12"; ingestionPools.push(pool267);
import { pool268 } from "./ingestion-backfill-pool268-models-2026-12"; ingestionPools.push(pool268);
import { pool269 } from "./ingestion-backfill-pool269-pathology-registry-2026-12"; ingestionPools.push(pool269);
import { pool270 } from "./ingestion-backfill-pool270-detection-care-2026-12"; ingestionPools.push(pool270);
import { pool271 } from "./ingestion-backfill-pool271-access-2026-12"; ingestionPools.push(pool271);
import { pool272 } from "./ingestion-backfill-pool272-registries-screening-2026-12"; ingestionPools.push(pool272);
import { pool273 } from "./ingestion-backfill-pool273-registries-2026-12"; ingestionPools.push(pool273);
import { pool274 } from "./ingestion-backfill-pool274-observational-2026-12"; ingestionPools.push(pool274);
import { pool275 } from "./ingestion-backfill-pool275-costs-incidence-2026-12"; ingestionPools.push(pool275);
import { pool276 } from "./ingestion-backfill-pool276-quito-burosumab-2026-12"; ingestionPools.push(pool276);
import { pool277 } from "./ingestion-backfill-pool277-population-2026-12"; ingestionPools.push(pool277);
import { pool278 } from "./ingestion-backfill-pool278-beverages-sotorasib-2026-12"; ingestionPools.push(pool278);
import { pool279 } from "./ingestion-backfill-pool279-population-2026-12"; ingestionPools.push(pool279);
import { pool280 } from "./ingestion-backfill-pool280-ampect-explorer-2026-12"; ingestionPools.push(pool280);
import { pool281 } from "./ingestion-backfill-pool281-entrectinib-2026-12"; ingestionPools.push(pool281);
import { pool282 } from "./ingestion-backfill-pool282-golestan-2026-12"; ingestionPools.push(pool282);
import { pool283 } from "./ingestion-backfill-pool283-screening-lung-2026-12"; ingestionPools.push(pool283);
import { pool284 } from "./ingestion-backfill-pool284-uz-glioma-2026-12"; ingestionPools.push(pool284);
import { pool285 } from "./ingestion-backfill-pool285-precision-2026-12"; ingestionPools.push(pool285);
import { pool286 } from "./ingestion-backfill-pool286-screening-biomarkers-2026-12"; ingestionPools.push(pool286);
import { pool287 } from "./ingestion-backfill-pool287-lithuania-dmg-2026-12"; ingestionPools.push(pool287);
import { pool288 } from "./ingestion-backfill-pool288-santiago-posh-2026-12"; ingestionPools.push(pool288);
import { pool289 } from "./ingestion-backfill-pool289-genitourinary-2026-12"; ingestionPools.push(pool289);
import { pool290 } from "./ingestion-backfill-pool290-breast-genetics-2026-12"; ingestionPools.push(pool290);
import { pool291 } from "./ingestion-backfill-pool291-tosca-botswana-2026-12"; ingestionPools.push(pool291);
import { pool292 } from "./ingestion-backfill-pool292-esophagus-lymphoma-2026-12"; ingestionPools.push(pool292);
import { pool293 } from "./ingestion-backfill-pool293-genomic-profiling-2026-12"; ingestionPools.push(pool293);
import { pool294 } from "./ingestion-backfill-pool294-glioma-guam-2026-12"; ingestionPools.push(pool294);
import { pool295 } from "./ingestion-backfill-pool295-togo-merkel-2026-12"; ingestionPools.push(pool295);
import { pool296 } from "./ingestion-backfill-pool296-crc-nairobi-2026-12"; ingestionPools.push(pool296);
import { pool297 } from "./ingestion-backfill-pool297-apt-botswana-2026-12"; ingestionPools.push(pool297);
import { pool298 } from "./ingestion-backfill-pool298-action-california-2026-12"; ingestionPools.push(pool298);
import { pool299 } from "./ingestion-backfill-pool299-dipg-pmbcl-2026-12"; ingestionPools.push(pool299);
import { pool300 } from "./ingestion-backfill-pool300-bankruptcy-rabat-2026-12"; ingestionPools.push(pool300);
import { pool301 } from "./ingestion-backfill-pool301-gambia-dipg-2026-12"; ingestionPools.push(pool301);
import { pool302 } from "./ingestion-backfill-pool302-togo-malawi-2026-12"; ingestionPools.push(pool302);
import { pool303 } from "./ingestion-backfill-pool303-ang-pecoma-2026-12"; ingestionPools.push(pool303);
import { pool304 } from "./ingestion-backfill-pool304-brca-guyana-2026-12"; ingestionPools.push(pool304);
import { pool305 } from "./ingestion-backfill-pool305-bevacizumab-nf2-necrosis-2026-12"; ingestionPools.push(pool305);
import { pool306 } from "./ingestion-backfill-pool306-hpv-2026-12"; ingestionPools.push(pool306);
import { pool308 } from "./ingestion-backfill-pool308-addis-promise-2026-12"; ingestionPools.push(pool308);
import { pool309 } from "./ingestion-backfill-pool309-olomorasib-hpv-2026-12"; ingestionPools.push(pool309);
import { pool311 } from "./ingestion-backfill-pool311-baltic-hpv-2026-12"; ingestionPools.push(pool311);
