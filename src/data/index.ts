import { papers641 } from "./papers-oncology-641-2026-12-20";
import { papers593, trial593 } from "./papers-pool593";
import { papers578 } from "./papers-tnbc-pool578-2026-12";
import { papers600 } from "./papers-breast-pool600-2026-12-19";
import { papers608 } from "./papers-pool608-breast-2026-12-20";
import { papers572 } from "./papers-tnbc-pool572-2026-12-19";
import { papers597 } from "./papers-clinical-oa-pool597-2026-12-20";
import { papers639 } from "./papers-pool639-2026-12-20";
import { companiesElicitMap } from "./companies-elicit-map";
import { SubjectArticleSchema, type Paper, type SubjectArticle } from "@/lib/schema";
import subjectEvidence from "./article-subject-evidence.json";
import { articleReviewedFindings } from "./article-reviewed-findings";
import { paperResults } from "./paper-results";
import { applyProstateReading } from "./prostate-fulltext";
import { paperAnalysisTiming } from "./paper-analysis-timing";
import { paperReadings } from "./paper-readings";
import trialPublicationSources from "./trial-publication-sources.json";
import paperIndexSnapshot from "./paper-pubmed-index.json";
import { ucsfBreastTrials } from "./ucsf-breast-trials";
import { trop2PreclinicalWatch } from "./trop2-preclinical-watch";
import { trop2EmergingModalities } from "./trop2-emerging-modalities";
import { trop2TrialLandscape } from "./trop2-trial-landscape";
import { trop2DeeperRegistry } from "./trop2-deeper-registry";
import { parpSelectiveReview } from "./parp-selective-review";
import { cancers } from "./cancers";
import { canonicalTermCategory } from "./term-categories";
import { sections } from "./sections";
import { technologies } from "./technologies";
import { targets } from "./targets";
import { drugs } from "./drugs";
import { companies } from "./companies";
import { institutions } from "./institutions";
import { pathways } from "./pathways";
import { terms } from "./terms";
import { evidenceBridges } from "./evidence-bridges";
import { educationRound2 } from "./education-concepts-round2";
import { educationAccessEvidence } from "./education-access-evidence";
import { educationBiologyEvidence } from "./education-biology-evidence";
import { educationGeneticCode202611 } from "./education-genetic-code-2026-11";
import { educationVaccinePresentation202611 } from "./education-vaccine-presentation-guides-2026-11";
import { educationTherapeuticEvidence } from "./education-therapeutic-evidence";
import { educationParallelTcells, educationParallelTcellTargets } from "./education-parallel-tcells-2026-11";
import { educationAntigenAntibodiesTerms, educationAntigenProcessingTargets } from "./education-parallel-antigen-antibodies-2026-11";
import { educationParallelDeathMetabolism } from "./education-parallel-death-metabolism-2026-11";
import { rnaDeliveryTerms } from "./terms-rna-delivery-audit-2026-11";
import { educationParallelSpatialComputationalTerms } from "./education-parallel-spatial-computational-2026-11";
import { educationMeasurementTerms } from "./terms-education-measurement";
import { breastPathologyEducationTerms } from "./breast-pathology-education-2026-11";
import { educationParallelInnateImmuneTerms } from "./education-parallel-innate-immune-2026-11";
import { bindersCmcEducation2026 } from "./binders-cmc-education-2026-11";
import { educationEffectReasoningTerms } from "./education-effect-reasoning-2026-11";
import { functionalModelEducation } from "./education-functional-model-2026-11";
import { EDUCATION_BLOOD_IMMUNE_MEASUREMENT_TERMS } from "./education-blood-immune-measurement-2026-11";
import { educationTissuePathology } from "./education-tissue-pathology-2026-11";
import { educationCancerBiology } from "./education-cancer-biology-2026-11";
import { termsEducationTumorImmunology2026 } from "./education-tumor-immunology-2026-11"
import { educationStudyPrediction202611Terms } from "./education-study-prediction-2026-11";
import { termsEducationPharmacologyToxicity2026 } from "./education-pharmacology-toxicity-2026-11";
import { educationTherapyConjugates2026 } from "./education-therapy-conjugates-2026-11";
import { educationImagingFollowUp202611 } from "./education-imaging-follow-up-2026-11";
import { educationRepairResistance202611Terms } from "./education-repair-resistance-2026-11";
import { educationImmunotherapy202611Terms } from "./education-immunotherapy-2026-11";
import { educationSpatialMeasurement202611Terms } from "./education-spatial-measurement-2026-11";
import { educationTargetedSmallMolecules202611Terms } from "./education-targeted-small-molecules-2026-11";
import { educationEngineeredCellTherapy202611Targets } from "./education-engineered-cell-therapy-2026-11";
import { trials } from "./trials";
import { pairings } from "./pairings";
import { roadmaps } from "./roadmaps";
import { ideas } from "./ideas";
import { collections } from "./collections";
import type { DrugInput, EntityInput, TargetInput } from "@/lib/schema";
import { withDerivedCrossLinks } from "./cross-links-derived";
import { applySpikeSupplements, mergeSpikeInto, spikeEntities, unappliedSpikeSupplements, unpatchedSpikeCancers } from "./spikes";
import { applyMergeSupplements, unappliedMergeSupplements } from "./merged-records";
import { applyFulltextReview, unappliedFulltextReviews } from "./fulltext-reviews-lung";
import { failures } from "./failures";
import { pipelineTrials } from "./pipeline-trials";
import { groups } from "./groups";
import { frontier } from "./frontier";
import { people } from "./people";
import { peopleInvestigatorsWave } from "./people-investigators-wave";
import { cassianYeePeople, cassianYeeCompanies, cassianYeeInstitutions, cassianYeeTerms, cassianYeePapers, cassianYeeTrials } from "./people-cassian-yee-2026-11";
import { bottlenecks } from "./bottlenecks";
import { sources } from "./sources";
import { mechanisms } from "./mechanisms";
import { frontierRoadmaps } from "./frontier-roadmap";
import { supporting } from "./supporting";
import { gapFill } from "./gap-fill";
import { keyPapers } from "./key-papers";
import { papersSubtypesWave } from "./papers-subtypes-wave";
import { papersRareWave } from "./papers-rare-wave";
import { papersPancreaticWave } from "./papers-pancreatic-wave";
import { papersWatch202609 } from "./papers-watch-2026-09";
import { papersWatch202611, trialsWatch202611 } from "./papers-watch-2026-11";
import { wave11cPapers } from "./wave11c-papers";
import { papersLandmark202612 } from "./papers-landmark-2026-12";
import { papersWave75Pool434, trialWave75Pool434 } from "./papers-wave75-pool434";
import { papersIngestionPilot202612 } from "./papers-ingestion-pilot-2026-12";
import { papersWave75Pool433 } from "./papers-wave75-pool433";
import { papersWave76Pool436 } from "./papers-wave76-pool436";
import { papersWave76Pool438 } from "./papers-wave76-pool438";
import { papersWave77Pool439 } from "./papers-wave77-pool439";
import { papersWave77Pool440, trialsWave77Pool440 } from "./papers-wave77-pool440";
import { breast579 } from "./papers-pool579-breast-2026-12-19";
import { papersPool588 } from "./papers-pool588-breast-2026-12-20";
import { icon8, icon8AndIspyPapers } from "./papers-icon8-ispy2-2026-12";
import { papersWave78Pool443 } from "./papers-wave78-pool443";
import { papersWave77Pool441 } from "./papers-wave77-pool441";
import { papersWave78Pool442 } from "./papers-wave78-pool442";
import { papersWave78Pool444 } from "./papers-wave78-pool444";
import { papersWave79Pool446 } from "./papers-wave79-pool446";
import { papersWave79Pool447 } from "./papers-wave79-pool447";
import { papersWave79Pool445 } from "./papers-wave79-pool445";
import { papersWave80Pool450 } from "./papers-wave80-pool450-2026-12";
import { papersWave80Pool451 } from "./papers-wave80-pool451-2026-12";
import { papersWave82Pool456 } from "./papers-wave82-pool456-2026-12";
import { papersWave83Pool459 } from "./papers-wave83-pool459-2026-12";
import { papersWave83Pool460 } from "./papers-wave83-pool460-2026-12";
import { papersWave80Pool448 } from "./papers-wave80-pool448";
import { papersWave80Pool449 } from "./papers-wave80-pool449";
import { papersWave81Pool454 } from "./papers-wave81-pool454";
import { papers496, trials496 } from "./papers-trials-pool496-2026-12-18";
import { papers503, falconBreast } from "./papers-trials-pool503-2026-12-18";
import { papers575 } from "./papers-breast-2026-12-19-pool575";
import { papers605 } from "./papers-pool605-2026-12-20";
import { papers519, trials519 } from "./papers-calgb-40601-2026-12-18";
import { papers517, trials517 } from "./papers-trials-pool517-2026-12-18";
import { papers499, trials499 } from "./papers-trials-pool499-2026-12-18";
import { checkmate73l, phaseThreeReports493 } from "./papers-trials-pool493-2026-12-18";
import { papersPool488, trialsPool488 } from "./papers-trials-pool488-2026-12-18";
import { subgroupTrials, trialSubgroupPapers } from "./papers-trial-subgroups-2026-12-18";
import { papersPool492, trialsPool492 } from "./papers-trials-pool492-2026-12-18";
import { trialOutcomePapers, trialOutcomeStudies } from "./papers-morpho-combi-icwip-2026-12-18";
import { papersPool681, trialsPool681 } from "./papers-pool681-trials-2026-12-20";
import { papersPool683 } from "./papers-pool683-pdac-case-2026-12-20";
import { papersPool675, hd0801 } from "./papers-pool675-trials-2026-12-20";
import { papersPool678, piscesTrial } from "./papers-pool678-trials-2026-12-20";
import { papersPool679, trialsPool679 } from "./papers-pool679-trials-2026-12-20";
import { papersPool708, linksPool708 } from "./papers-pool708-breast-2026-12-20";
import { papersPool697, linksPool697 } from "./papers-pool697-breast-2026-12-20";
import { papersPool687, linksPool687 } from "./papers-pool687-biomarkers-2026-12-20";
import { papersPool680, trialsPool680 } from "./papers-pool680-trials-2026-12-20";
import { pool665Papers, hlx04Trial } from "./papers-pool665-2026-12-20";
import { pool627Papers, pool627Studies } from "./papers-pool627-2026-12-20";
import { phaseThreeFollowUpPapers, tasukiTrial } from "./papers-phase-three-follow-up-2026-12-18";
import { monaleesa3Trial, pool616Papers } from "./papers-phase3-rcts-pool616-2026-12-20";
import { papersPool495, trialsPool495 } from "./papers-trials-pool495-2026-12-18";
import { papersPool480, trialsPool480 } from "./papers-trials-pool480-2026-12-18";
import { papersPool485, trialsPool485 } from "./papers-trials-pool485-2026-12-18";
import { papersWave90Pool483, trialsWave90Pool483 } from "./papers-wave90-pool483-2026-12";
import { papersWave90Pool486, trialsWave90Pool486 } from "./papers-wave90-pool486-2026-12";
import { papersWave90Pool489, trialsWave90Pool489 } from "./papers-wave90-pool489-2026-12";
import { papersWave90Pool541, trialsWave90Pool541 } from "./papers-wave90-pool541-2026-12";
import { papersWave90Pool549, trialsWave90Pool549 } from "./papers-wave90-pool549-2026-12";
import { papersWave90Pool562, trialsWave90Pool562 } from "./papers-wave90-pool562-2026-12";
import { papersWave90Pool568, trialsWave90Pool568 } from "./papers-wave90-pool568-2026-12";
import { papersWave90Pool569, trialsWave90Pool569 } from "./papers-wave90-pool569-2026-12";
import { papersWave90Pool632, trialsWave90Pool632 } from "./papers-wave90-pool632-2026-12";
import { papersWave90Pool686 } from "./papers-wave90-pool686-2026-12-20";
import { papersWave90Pool688, trialsWave90Pool688 } from "./papers-wave90-pool688-2026-12";
import { papersWave90Pool689 } from "./papers-wave90-pool689-2026-12";
import { papersWave90Pool695 } from "./papers-wave90-pool695-2026-12-20";
import { papersWave90Pool696 } from "./papers-wave90-pool696-2026-12-20";
import { papersWave90Pool698 } from "./papers-wave90-pool698-2026-12-20";
import { papersWave90Pool701 } from "./papers-wave90-pool701-2026-12-20";
import { papersWave90Pool702 } from "./papers-wave90-pool702-2026-12-20";
import { papersWave90Pool704 } from "./papers-wave90-pool704-2026-12-20";
import { papersWave90Pool707 } from "./papers-wave90-pool707-2026-12-20";
import { papersWave90Pool709 } from "./papers-wave90-pool709-2026-12-20";
import { papersWave90Pool710 } from "./papers-wave90-pool710-2026-12-20";
import { papersWave90Pool713 } from "./papers-wave90-pool713-2026-12-20";
import { papersWave90Pool714 } from "./papers-wave90-pool714-2026-12-20";
import { papersWave90Pool720 } from "./papers-wave90-pool720-2026-12-20";
import { papersWave90Pool723 } from "./papers-wave90-pool723-2026-12-20";
import { papersWave90Pool724 } from "./papers-wave90-pool724-2026-12-20";
import { papersWave90Pool722 } from "./papers-wave90-pool722-2026-12-20";
import { papersWave90Pool725 } from "./papers-wave90-pool725-2026-12-20";
import { papersWave90Pool726 } from "./papers-wave90-pool726-2026-12-20";
import { papersWave90Pool729 } from "./papers-wave90-pool729-2026-12-20";
import { papersPembroVaccine202612, trialsPembroVaccine202612 } from "./papers-tnbc-pembro-vaccine-2026-12-19";
import { papersWave84Pool463 } from "./papers-wave84-pool463-2026-12";
import { papersPool502, trialsPool502 } from "./papers-pool502-trials-2026-12-18";
import { papersPool490, rezorTrial } from "./papers-pool490-trials-2026-12-18";
import { rialtoTrial, papersPool514 } from "./papers-pool514-trials-2026-12-18";
import { epaHeadNeckTrial, papersPool528 } from "./papers-trials-pool528-2026-12-18";
import { trialsPool479, papersPool479 } from "./papers-trial-outcomes-2026-12-18";
import { papersPool487, trialsPool487 } from "./papers-trials-pool487-2026-12-18";
import { papersWave90Pool482, trialsWave90Pool482 } from "./papers-wave90-pool482-2026-12";
import { papersPool498, trialsPool498 } from "./papers-trials-pool498-2026-12-18";
import { papersPool500, trialsPool500 } from "./papers-trials-pool500-2026-12-18";
import { papersPool501, trialsPool501 } from "./papers-trials-pool501-2026-12-18";
import { papersPool504, trialsPool504 } from "./papers-trials-pool504-2026-12-18";
import { papersPool505, trialsPool505 } from "./papers-trials-pool505-2026-12-18";
import { papersPool494, trialsPool494 } from "./papers-trials-pool494-2026-12-18";
import { papersPool507, trialsPool507 } from "./papers-pool507-trials-2026-12-18";
import { papersPool508 } from "./papers-pool508-trials-2026-12-18";
import { papersPool511, trialsPool511 } from "./papers-pool511-trials-2026-12-18";
import { papersPool481, trialsPool481 } from "./papers-pool481-trials-2026-12-18";
import { papersPool509, trialsPool509 } from "./papers-trials-pool509-2026-12-18";
import { papersPool510, trialsPool510 } from "./papers-trials-pool510-2026-12-18";
import { papersPool506, trialsPool506 } from "./papers-trials-pool506-2026-12-18";
import { papersPool512, trialsPool512 } from "./papers-trials-pool512-2026-12-18";
import { papersPool516, trialsPool516 } from "./papers-trials-pool516-2026-12-18";
import { integralTrial, papersPool586 } from "./papers-pool586-breast-2026-12";
import { papersPool580 } from "./papers-pool580-breast-2026-12";
import { papersPool513, trialsPool513 } from "./papers-trials-pool513-2026-12-18";
import { papersPool515, trialsPool515 } from "./papers-trials-pool515-2026-12-18";
import { papersPool521, trialsPool521 } from "./papers-trials-pool521-2026-12-18";
import { papersPool518, trialsPool518 } from "./papers-trials-pool518-2026-12-18";
import { papersPool520, trialsPool520 } from "./papers-trials-pool520-2026-12-18";
import { papersPool524, trialsPool524 } from "./papers-trials-pool524-2026-12-18";
import { papersPool523, trialsPool523 } from "./papers-trials-pool523-2026-12-18";
import { papersPool531, trialsPool531 } from "./papers-trials-pool531-2026-12-18";
import { papersPool526, trialsPool526 } from "./papers-trials-pool526-2026-12-18";
import { papersPool522 } from "./papers-checkmate-649-2026-12-18";
import { papersPool525, trialsPool525 } from "./papers-trials-pool525-2026-12-18";
import { papersPool527, trialsPool527 } from "./papers-trials-pool527-2026-12-18";
import { papersPool529, trialsPool529 } from "./papers-trials-pool529-2026-12-18";
import { papersPool530, trialsPool530 } from "./papers-trials-pool530-2026-12-18";
import { papersPool532, trialsPool532 } from "./papers-trials-pool532-2026-12-18";
import { papersPool534, trialsPool534 } from "./papers-trials-pool534-2026-12-18";
import { papersPool533, trialsPool533 } from "./papers-trials-pool533-2026-12-18";
import { papersPool536, trialsPool536 } from "./papers-trials-pool536-2026-12-18";
import { papersPool535, trialsPool535 } from "./papers-trials-pool535-2026-12-18";
import { papersPool539, trialsPool539 } from "./papers-trials-pool539-2026-12-19";
import { papersPool540, trialsPool540 } from "./papers-trials-pool540-2026-12-19";
import { papersPool537, trialsPool537 } from "./papers-trials-pool537-2026-12-19";
import { papersPool538, trialsPool538 } from "./papers-trials-pool538-2026-12-19";
import { papersPool542, trialsPool542 } from "./papers-trials-pool542-2026-12-19";
import { papersPool543, trialsPool543 } from "./papers-trials-pool543-2026-12-19";
import { papersPool545, trialsPool545 } from "./papers-trials-pool545-2026-12-19";
import { papersPool544, trialsPool544 } from "./papers-trials-pool544-2026-12-19";
import { papersPool546, trialsPool546 } from "./papers-trials-pool546-2026-12-19";
import { papersPool547, trialsPool547 } from "./papers-trials-pool547-2026-12-19";
import { papersPool548, trialsPool548 } from "./papers-trials-pool548-2026-12-19";
import { papersPool551, trialsPool551 } from "./papers-trials-pool551-2026-12-19";
import { papersPool550, trialsPool550 } from "./papers-trials-pool550-2026-12-19";
import { papersPool552, trialsPool552 } from "./papers-trials-pool552-2026-12-19";
import { papersPool554, trialsPool554 } from "./papers-trials-pool554-2026-12-19";
import { ctong1104, papersPool655 } from "./papers-pool655-2026-12-20";
import { papersPool553, trialsPool553 } from "./papers-trials-pool553-2026-12-19";
import { papersPool555, trialsPool555 } from "./papers-trials-pool555-2026-12-19";
import { papersPool556, trialsPool556 } from "./papers-trials-pool556-2026-12-19";
import { papersPool557, trialsPool557 } from "./papers-trials-pool557-2026-12-19";
import { papersPool559 } from "./papers-trials-pool559-2026-12-19";
import { papersPool558, trialsPool558 } from "./papers-trials-pool558-2026-12-19";
import { papersPool561, trialsPool561 } from "./papers-trials-pool561-2026-12-19";
import { papersPool560, trialsPool560 } from "./papers-trials-pool560-2026-12-19";
import { papersPool564, trialsPool564 } from "./papers-trials-pool564-2026-12-19";
import { papersPool563, trialsPool563 } from "./papers-trials-pool563-2026-12-19";
import { papersPool565, trialsPool565 } from "./papers-trials-pool565-2026-12-19";
import { papersPool573 } from "./papers-pool573-breast-2026-12-19";
import { papersPool617, trialsPool617 } from "./papers-pool617-trials-2026-12-20";
import { papersPool618, trialsPool618 } from "./papers-pool618-trials-2026-12-20";
import { papersPool609 } from "./papers-pool609-breast-2026-12-20";
import { papersPool621 } from "./papers-pool621-trials-2026-12-20";
import { papersPool635, trialsPool635 } from "./papers-pool635-trials-2026-12-20";
import { papersPool622, trialsPool622 } from "./papers-pool622-trials-2026-12-20";
import { papersPool623 } from "./papers-pool623-outcomes-2026-12-20";
import { papersPool630, trialsPool630 } from "./papers-pool630-trials-2026-12-20";
import { papersPool567, trialsPool567 } from "./papers-trials-pool567-2026-12-19";
import { papersPool620, trialsPool620 } from "./papers-trials-pool620-2026-12-20";
import { papersPool631, trialsPool631 } from "./papers-pool631-trials-2026-12-20";
import { papersPool633, trialsPool633 } from "./papers-trials-pool633-2026-12-20";
import { papersPool566, trialsPool566 } from "./papers-trials-pool566-2026-12-19";
import { papersPool613, trialsPool613 } from "./papers-trials-pool613";
import { papersPool570, trialsPool570 } from "./papers-trials-pool570-2026-12-19";
import { papersPool571, trialsPool571 } from "./papers-trials-pool571-2026-12-19";
import { papersPool576, trialsPool576 } from "./papers-trials-pool576-2026-12-19";
import { papersPool582 } from "./papers-cohorts-pool582-2026-12-19";
import { papersPool584, linksPool584 } from "./papers-cohorts-pool584-2026-12-19";
import { papersPool592 } from "./papers-pool592-breast-2026-12-19";
import { papersPool595, linksPool595 } from "./papers-biomarkers-pool595-2026-12-19";
import { papersPool606 } from "./papers-pool606-breast-2026-12-20";
import { papersPool585 } from "./papers-tnbc-subtypes-pool585-2026-12";
import { papersPool577 } from "./papers-cohorts-pool577-2026-12-19";
import { papersPool594, trialsPool594 } from "./papers-pool594-2026-12-19";
import { papersPool603 } from "./papers-pool603-2026-12-20";
import { papersPool604 } from "./papers-pool604";
import { papersPool581, trialsPool581 } from "./papers-ablation-pool581-2026-12-19";
import { trialsPool614, papersPool614 } from "./papers-pool614-trials-2026-12-20";
import { trialsPool599, papersPool599 } from "./papers-clinical-2026-12-19-pool599";
import { trialsPool587, papersPool587 } from "./papers-neovax-rcc-2026-12-19";
import { papersPool583, trialsPool583 } from "./papers-trials-pool583-2026-12-19";
import { papersPool589 } from "./papers-early-phase-pool589-2026-12";
import { papersPool590, trialsPool590 } from "./papers-pool590-2026-12-19";
import { papersPool591, linksPool591 } from "./papers-cell-therapy-fda-pool591-2026-12-19";
import { papersPool596 } from "./papers-pool596-2026-12-19";
import { papersPool598 } from "./papers-clinical-oa-pool598-2026-12-19";
import { papersPool602, trialsPool602 } from "./papers-pool602-clinical-2026-12";
import { papersPool607, linksPool607 } from "./papers-pool607-pneumonitis-2026-12-20";
import { papersPool612 } from "./papers-pool612-2026-12-20";
import { papersPool615, trialsPool615 } from "./papers-trials-pool615-2026-12-20";
import { papersPool619, trialsPool619 } from "./papers-trials-pool619-2026-12-20";
import { papersPool626, trialsPool626 } from "./papers-trials-pool626-2026-12-20";
import { papersPool628, trialsPool628 } from "./papers-trials-pool628-2026-12-20";
import { papersWave82Pool457 } from "./papers-wave82-pool457";
import { wave11BreastBackfillKeyPapers, wave11BreastBackfillPapers } from "./wave11-breast-backfill-papers";
import { shasqiTechnologies, shasqiDrugs, shasqiTrials, shasqiPapers } from "./shasqi-depth";
import { ivermectinDrugs, ivermectinTrials, ivermectinPapers } from "./ivermectin";
import { sclcPapers } from "./sclc-papers";
import { papersTrialsWave1 } from "./papers-trials-wave1";
import { trialKeyPapersWave1 } from "./trial-key-papers-wave1";
import { papersCitedWave7 } from "./papers-cited-wave7";
import { citedPaperLinksWave7 } from "./cited-paper-links-wave7";
import { TRIAL_REGISTRY_OUTCOMES } from "./trial-registry-outcomes";
import { TRIAL_REGISTRY_STATUS } from "./trial-registry-status";
import { TRIAL_REGISTRY_ARMS, withRegistryArms } from "./trial-registry-arms";
import { applyRegistryStatus } from "@/lib/registry-status";
import { papersPeopleWave6 } from "./papers-people-wave6";
import { personPapersWave6 } from "./person-papers-wave6";
import { trialsIdeasWave6 } from "./trials-ideas-wave6";
import { papersIdeasWave6 } from "./papers-ideas-wave6";
import { ideaLinksWave6 } from "./idea-links-wave6";
import { companyDrugsWave6, trialCompaniesWave6 } from "./company-drugs-wave6";
import { companyPipelineGapDrugs, companyPipelineGapTrials, companyPipelineGapCompanyDrugs } from "./company-pipeline-gap";
import { SUPPORTIVE_DRUGS } from "./supportive-drugs";
import { ACCELERATED_APPROVALS, ACCELERATED_READ_ON } from "./accelerated-approvals";
import { CDX_FDA_ROWS } from "./cdx-fda-rows";
import { FDA_OCE_EVENTS } from "./fda-oce-events";
import { mergeAcceleratedEvents } from "@/lib/accelerated";
import { TARGET_FIRST_DESCRIBED } from "./target-first-described";
import { firstDescribedSource } from "@/lib/first-described";
import { TRIAL_START_DATES } from "./trial-start-dates";
import { TRIAL_PARTICIPATION } from "./trial-participation";
import { TRIAL_ALTERNATE_PARTICIPATION } from "./trial-alternate-participation";
import { yearRecords } from "./years";
import { entityTrialLinksWave5, entityTrialsWave5, trialsEntitiesWave5 } from "./trials-entities-wave5";
import { issuesWaveAPapers, issuesWaveATrials } from "./issues-2026-09-wave-a";
import { nutrition } from "./nutrition";
import { adcChemistry } from "./adc-chemistry";
import { journals } from "./journals";
import { termsBasics } from "./terms-basics";
import { termsModalities } from "./terms-modalities";
import { trialDesignTerms } from "./trial-design-wave";
import { lawTerms } from "./law-wave";
import { termsJargon } from "./terms-jargon";
import { biomarkerTerms } from "./terms-biomarkers-wave";
import { institutionsUs } from "./institutions/us";
import { institutionsWorld } from "./institutions/world";
import { institutionsBodies } from "./institutions/bodies";
import { institutionsEurope } from "./institutions/europe";
import { russiaInstitutions, russiaPapers } from "./russia-entities";
import { canadaInstitutions, canadaPapers } from "./canada-entities";
import { koreaInstitutions, koreaPapers } from "./korea-entities";
import { netherlandsInstitutions, netherlandsPapers, netherlandsTrials } from "./netherlands-entities";
import { franceInstitutions, francePapers, franceTrials } from "./france-entities";
import { italyInstitutions, italyPapers, italyPeople } from "./italy-entities";
import { institutionsCentresWave3 } from "./institutions/centres-wave3";
import { institutionsDonorFoundations } from "./institutions/donor-foundations";
import { foundationModels } from "./foundation-models";
import { foundationRoadmaps } from "./foundation-roadmap";
import { ctdnaRoadmaps, ctdnaTrials, ctdnaTerms } from "./ctdna-roadmap";
import { ideaWaves } from "./ideas-waves";
import { mechanicsPathways } from "./mechanics-pathways";
import { complementary } from "./complementary";
import { hairEntities } from "./hair";
import { rejuvenationBody } from "./spikes/rejuvenation-body";
import { rejuvenationFrontier } from "./spikes/rejuvenation-frontier";
import { rejuvenationPaediatric } from "./spikes/rejuvenation-paediatric";
import { rejuvenationSecondCancers } from "./spikes/rejuvenation-second-cancers";
import { rejuvenationMind } from "./spikes/rejuvenation-mind";
import { rejuvenationTransplant } from "./spikes/rejuvenation-transplant";
import { rejuvenationRehab } from "./spikes/rejuvenation-rehab";
import { recoveryEntities } from "./recovery";
import { rejuvenationAgenda } from "./spikes/rejuvenation-agenda";
import { precisionMolecular } from "./spikes/precision-molecular";
import { precisionRadiation } from "./spikes/precision-radiation";
import { precisionSurgery } from "./spikes/precision-surgery";
import { precisionDosing } from "./spikes/precision-dosing";
import { precisionRoadmap } from "./spikes/precision-roadmap";
import { protocolUpgradesRtSurgery } from "./spikes/protocol-upgrades-rt-surgery";
import { protocolUpgradesCare } from "./spikes/protocol-upgrades-care";
import { protocolUpgradesAdministration } from "./spikes/protocol-upgrades-administration";
import { protocolUpgradesPharmacyAccess } from "./spikes/protocol-upgrades-pharmacy-access";
import { protocolUpgradesFillGi } from "./spikes/protocol-upgrades-fill-gi";
import { protocolUpgradesFillSkin } from "./spikes/protocol-upgrades-fill-skin";
import { protocolUpgradesFillBody } from "./spikes/protocol-upgrades-fill-body";
import { protocolUpgradesCensusB } from "./spikes/protocol-upgrades-census-b";
import { protocolUpgradesCensusD } from "./spikes/protocol-upgrades-census-d";
import { protocolUpgradesCensusE } from "./spikes/protocol-upgrades-census-e";
import { protocolUpgradesCensusG } from "./spikes/protocol-upgrades-census-g";
import { protocolUpgradesCensusH } from "./spikes/protocol-upgrades-census-h";
import { rejuvenationMeasurement } from "./spikes/rejuvenation-measurement";
import { tests } from "./tests";
import { testsCdxDevices } from "./tests-cdx-devices";
import { mcedPapers } from "./mced-census";
import { mcedTests, mcedCompanies } from "./mced-census-tests";
import { preventionScreeningGaps2026_11 } from "./prevention-screening-gaps-2026-11";
import { mcedTrials } from "./mced-census-trials";
import { nciCoverage } from "./nci-coverage";
import { institutionsIndia } from "./institutions/india";
import { institutionsUsCancerCharities } from "./institutions/us-cancer-charities";
import { institutionsNonprofitsFromCompanies } from "./institutions/nonprofits-from-companies";
import { institutionsPatientCoalitions, collectionsPatientCoalitions } from "./institutions/patient-coalitions-2026-11";
import { institutionsRareCancerFoundations, collectionsRareCancerFoundations } from "./institutions/rare-cancer-foundations-2026-11";
import { patientEducationLinks } from "./patient-education-links-2026-11";
import { institutionsUsCentresAaci } from "./institutions/us-cancer-centres-aaci";
import { companiesUkCancerCharities, institutionsUkCancerCharities } from "./institutions/uk-cancer-charities";
import { institutionsCogPaediatric } from "./institutions/cog-paediatric";
import { institutionsIndiaNcg } from "./institutions/india-ncg";
import { institutionsJapanMhlw } from "./institutions/japan-mhlw";
import { institutionsUiccSocieties } from "./institutions/uicc-societies";
import { institutionsGermany } from "./institutions/germany";
import { institutionsIsrael } from "./institutions/israel";
import { institutionsWaveInvestigators } from "./institutions-wave-investigators";
import { india } from "./india";
import { israel } from "./israel";
import { recordsAU } from "./country-records-au";
import { recordsES } from "./country-records-es";
import { recordsBR } from "./country-records-br";
import { recordsSE } from "./country-records-se";
import { recordsCH } from "./country-records-ch";
import { recordsID } from "./country-records-id";
import { recordsPK } from "./country-records-pk";
import { recordsTR } from "./country-records-tr";
import { recordsBD } from "./country-records-bd";
import { recordsIR } from "./country-records-ir";
import { recordsMX } from "./country-records-mx";
import { recordsEG } from "./country-records-eg";
import { recordsPL } from "./country-records-pl";
import { recordsNG } from "./country-records-ng";
import { recordsTH } from "./country-records-th";
import { recordsVN } from "./country-records-vn";
import { recordsPH } from "./country-records-ph";
import { recordsET } from "./country-records-et";
import { recordsZA } from "./country-records-za";
import { recordsCO } from "./country-records-co";
import { recordsAR } from "./country-records-ar";
import { recordsUA } from "./country-records-ua";
import { recordsRO } from "./country-records-ro";
import { recordsMY } from "./country-records-my";
import { recordsDZ } from "./country-records-dz";
import { recordsTW } from "./country-records-tw";
import { recordsBE } from "./country-records-be";
import { recordsMA } from "./country-records-ma";
import { recordsIQ } from "./country-records-iq";
import { recordsPE } from "./country-records-pe";
import { recordsMM } from "./country-records-mm";
import { recordsCL } from "./country-records-cl";
import { recordsPT } from "./country-records-pt";
import { recordsGR } from "./country-records-gr";
import { recordsKE } from "./country-records-ke";
import { recordsCZ } from "./country-records-cz";
import { recordsSD } from "./country-records-sd";
import { recordsCD } from "./country-records-cd";
import { recordsHU } from "./country-records-hu";
import { recordsAT } from "./country-records-at";
import { recordsTZ } from "./country-records-tz";
import { recordsUZ } from "./country-records-uz";
import { recordsSA } from "./country-records-sa";
import { recordsUG } from "./country-records-ug";
import { recordsVE } from "./country-records-ve";
import { recordsLK } from "./country-records-lk";
import { recordsGH } from "./country-records-gh";
import { recordsDK } from "./country-records-dk";
import { recordsNP } from "./country-records-np";
import { recordsKZ } from "./country-records-kz";
import { recordsEC } from "./country-records-ec";
import { recordsCU } from "./country-records-cu";
import { recordsYE } from "./country-records-ye";
import { recordsBY } from "./country-records-by";
import { recordsRS } from "./country-records-rs";
import { recordsSY } from "./country-records-sy";
import { recordsAF } from "./country-records-af";
import { recordsBG } from "./country-records-bg";
import { recordsNO } from "./country-records-no";
import { recordsFI } from "./country-records-fi";
import { recordsKP } from "./country-records-kp";
import { recordsKH } from "./country-records-kh";
import { recordsIE } from "./country-records-ie";
import { recordsZW } from "./country-records-zw";
import { recordsAO } from "./country-records-ao";
import { recordsTN } from "./country-records-tn";
import { recordsSK } from "./country-records-sk";
import { recordsNZ } from "./country-records-nz";
import { recordsHR } from "./country-records-hr";
import { recordsMZ } from "./country-records-mz";
import { recordsMW } from "./country-records-mw";
import { recordsMG } from "./country-records-mg";
import { recordsDO } from "./country-records-do";
import { recordsGT } from "./country-records-gt";
import { recordsCI } from "./country-records-ci";
import { recordsSG } from "./country-records-sg";
import { recordsTD } from "./country-records-td";
import { recordsLB } from "./country-records-lb";
import { recordsBO } from "./country-records-bo";
import { recordsZM } from "./country-records-zm";
import { recordsPR } from "./country-records-pr";
import { recordsUY } from "./country-records-uy";
import { recordsLT } from "./country-records-lt";
import { recordsNE } from "./country-records-ne";
import { recordsCM } from "./country-records-cm";
import { recordsGE } from "./country-records-ge";
import { recordsAZ } from "./country-records-az";
import { recordsBA } from "./country-records-ba";
import { recordsHT } from "./country-records-ht";
import { recordsSN } from "./country-records-sn";
import { recordsSI } from "./country-records-si";
import { recordsML } from "./country-records-ml";
import { recordsPG } from "./country-records-pg";
import { recordsBF } from "./country-records-bf";
import { recordsCR } from "./country-records-cr";
import { recordsPY } from "./country-records-py";
import { recordsRW } from "./country-records-rw"; // wave 12
import { recordsGN } from "./country-records-gn"; // wave 12
import { recordsMD } from "./country-records-md"; // wave 12
import { recordsLV } from "./country-records-lv"; // wave 12
import { recordsHN } from "./country-records-hn"; // wave 12
import { recordsAM } from "./country-records-am"; // wave 12
import { recordsSO } from "./country-records-so"; // wave 12
import { recordsJO } from "./country-records-jo"; // wave 12
import { recordsSV } from "./country-records-sv"; // wave 12
import { recordsJM } from "./country-records-jm"; // wave 16
import { recordsTT } from "./country-records-tt"; // wave 16
import { recordsBS } from "./country-records-bs"; // wave 16
import { recordsBB } from "./country-records-bb"; // wave 16
import { recordsBZ } from "./country-records-bz"; // wave 16
import { recordsGY } from "./country-records-gy"; // wave 16
import { recordsSR } from "./country-records-sr"; // wave 16
import { recordsLC } from "./country-records-lc"; // wave 16
import { recordsCW } from "./country-records-cw"; // wave 16
import { recordsFJ } from "./country-records-fj"; // wave 16
import { recordsWS } from "./country-records-ws"; // wave 16
import { recordsSB } from "./country-records-sb"; // wave 16
import { recordsVU } from "./country-records-vu"; // wave 16
import { recordsGU } from "./country-records-gu"; // wave 16
import { recordsPF } from "./country-records-pf"; // wave 16
import { recordsNC } from "./country-records-nc"; // wave 16
import { recordsPA } from "./country-records-pa"; // wave 12
import { recordsAE } from "./country-records-ae"; // wave 13
import { recordsKW } from "./country-records-kw"; // wave 13
import { recordsQA } from "./country-records-qa"; // wave 13
import { recordsOM } from "./country-records-om"; // wave 13
import { recordsBH } from "./country-records-bh"; // wave 13
import { recordsLY } from "./country-records-ly"; // wave 13
import { recordsPS } from "./country-records-ps"; // wave 13
import { recordsCY } from "./country-records-cy"; // wave 13
import { recordsMT } from "./country-records-mt"; // wave 13
import { recordsLU } from "./country-records-lu"; // wave 13
import { recordsIS } from "./country-records-is"; // wave 13
import { recordsEE } from "./country-records-ee"; // wave 13
import { recordsAL } from "./country-records-al"; // wave 13
import { recordsMK } from "./country-records-mk"; // wave 13
import { recordsME } from "./country-records-me"; // wave 13
import { recordsMN } from "./country-records-mn"; // wave 13
import { recordsSL } from "./country-records-sl"; // wave 14
import { recordsLR } from "./country-records-lr"; // wave 14
import { recordsTG } from "./country-records-tg"; // wave 14
import { recordsBJ } from "./country-records-bj"; // wave 14
import { recordsGM } from "./country-records-gm"; // wave 14
import { recordsGW } from "./country-records-gw"; // wave 14
import { recordsMR } from "./country-records-mr"; // wave 14
import { recordsCV } from "./country-records-cv"; // wave 14
import { recordsST } from "./country-records-st"; // wave 14
import { recordsGA } from "./country-records-ga"; // wave 14
import { recordsCG } from "./country-records-cg"; // wave 14
import { recordsCF } from "./country-records-cf"; // wave 14
import { recordsGQ } from "./country-records-gq"; // wave 14
import { recordsBI } from "./country-records-bi"; // wave 14
import { recordsSS } from "./country-records-ss"; // wave 14
import { recordsER } from "./country-records-er"; // wave 14
import { recordsNA } from "./country-records-na"; // wave 15
import { recordsBW } from "./country-records-bw"; // wave 15
import { recordsLS } from "./country-records-ls"; // wave 15
import { recordsSZ } from "./country-records-sz"; // wave 15
import { recordsMU } from "./country-records-mu"; // wave 15
import { recordsKM } from "./country-records-km"; // wave 15
import { recordsDJ } from "./country-records-dj"; // wave 15
import { recordsMV } from "./country-records-mv"; // wave 15
import { recordsBT } from "./country-records-bt"; // wave 15
import { recordsLA } from "./country-records-la"; // wave 15
import { recordsTL } from "./country-records-tl"; // wave 15
import { recordsBN } from "./country-records-bn"; // wave 15
import { recordsKG } from "./country-records-kg"; // wave 15
import { recordsTJ } from "./country-records-tj"; // wave 15
import { recordsTM } from "./country-records-tm"; // wave 15
import { recordsNI } from "./country-records-ni"; // wave 15
import { china } from "./china";
import { approvedWave1 } from "./drugs-approved-wave1";
import { targetsWave1 } from "./targets-wave1";
import { targetsBiomarkerWave } from "./targets-biomarker-wave";
import { biomarkerReadouts } from "./biomarker-readouts";
import { biomarkerReadouts2 } from "./biomarker-readouts-2";
import { biomarkerReadouts3 } from "./biomarker-readouts-3";
import { biomarkerReadouts4 } from "./biomarker-readouts-4";
import { companiesWave1 } from "./companies-wave1";
import { companiesYc } from "./companies-yc";
import { companiesStartups } from "./companies-startups";
import { companiesDealParties } from "./companies-deal-parties";
import { investors } from "./investors";
import { roadmapsWave2 } from "./roadmaps-wave2";
import { pathwaysKegg } from "./pathways-kegg";
import { journalsWave2 } from "./journals-wave2";
import { companiesSponsors } from "./companies-sponsors";
import { companiesSponsorsWave3 } from "./companies-sponsors-wave3";
import { companiesMakersWave4 } from "./companies-makers-wave4";
import { targetsWaveSoc } from "./targets-wave-soc";
import { repairEducationTargets } from "./targets-repair-education-2026-11";
import { targetsPipelineGap } from "./targets-pipeline-gap";
import { targetsGenesWave } from "./targets-genes-wave";
import { targetsImmuneMarkers } from "./targets-immune-markers";
import { targetSpecificity } from "./target-specificity";
import { targetsReaderEdits } from "./targets-reader-edits";
import { drugsEmaWave } from "./drugs-ema-wave";
import { drugsUniverseGaps } from "./drugs-universe-gaps";
import { companiesSponsorsWave } from "./companies-sponsors-wave";
import { companiesCooperativeGroups, cooperativeGroupTrialCompanies } from "./companies-cooperative-groups";
import { companiesCooperativeGroupsMigrated } from "./companies-cooperative-groups-migrated";
import { companiesNew2026Antibodies } from "./companies-new-2026-antibodies";
import { companiesNew2026Radiopharma } from "./companies-new-2026-radiopharma";
import { companiesNew2026CellGene } from "./companies-new-2026-cell-gene";
import { companiesNew2026SmallMolecule } from "./companies-new-2026-small-molecule";
import { companiesPortfolioMonitors } from "./companies-portfolio-monitors";
import { companiesInvictus, drugsInvictus } from "./companies-invictus";
import { portfolioMonitorDrugs, portfolioMonitorTrials } from "./products-portfolio-monitors";
import { companiesNew2026DxAi } from "./companies-new-2026-dx-ai";
import { companies202612, papers202612, tests202612 } from "./companies-2026-12";
import { companiesNew2026Sponsors } from "./companies-new-2026-sponsors";
import { monitorsEdgarA } from "./companies-monitors-2026-11-edgar-a";
import { monitorsEdgarB } from "./companies-monitors-2026-11-edgar-b";
import { monitorsOrphans } from "./companies-monitors-2026-11-orphans";
import { clovesPapers, clovesTerms, clovesTrials } from "./rare/cloves";
import { tscOrganPapers, tscOrganTerms } from "./rare/tsc-organs";
import { tscCoreTerms, tscPapers } from "./rare/tsc-core";
import { generatedTerms, rareHub } from "./rare/generated";
import { tscCareEntities } from "./rare/tsc-care";
import { hereditarySyndromesGaps2026, hereditaryTestCompaniesGaps2026, hereditaryTestsGaps2026 } from "./hereditary-gaps-2026-11";
import { monitorsSbirA } from "./companies-monitors-2026-11-sbir-a";
import { monitorsSbirB } from "./companies-monitors-2026-11-sbir-b";
import { monitorsSbirC } from "./companies-monitors-2026-11-sbir-c";
import { monitorsSbirD } from "./companies-monitors-2026-11-sbir-d";
import { prometheusGapTechnologies, prometheusGapDrugs } from "./prometheus-gaps-2026-11";
import { veterinaryGapDrugs, veterinaryGapInstitutions } from "./veterinary-gaps-2026-11";
import { institutionsPrizes202611 } from "./prizes-gaps-2026-11";
import { companiesPrometheusGapsA } from "./companies-prometheus-gaps-a";
import { companiesPrometheusGapsB } from "./companies-prometheus-gaps-b";
import { institutionsPrometheusGaps, collectionsPrometheusGaps, termsPrometheusGaps } from "./prometheus-gaps-institutions";
import { institutionsParticleTherapyGaps2026, particleTherapyHostBacklinks } from "./particle-therapy-gaps-2026-11";
import { institutionsDonorRegistryGaps2026, donorRegistryBacklinks } from "./donor-registries-gaps-2026-11";
import { institutionsBiobankGaps2026, collectionsBiobankGaps2026, biobankBacklinks } from "./biobanks-gaps-2026-11";
import { institutionsGrantGaps2026, collectionsGrantGaps2026, trialsGrantGaps2026, grantBacklinks } from "./funding-programmes-gaps-2026-11";
import { termsLawGaps2026, lawBacklinks } from "./laws-gaps-2026-11";
import { termsPayerGaps2026, institutionsPayerGaps2026, payerBacklinks } from "./payers-gaps-2026-11";
import { supportiveCareGapDrugs, supportiveCareGapDrugBacklinks } from "./supportive-care-gaps-2026-11";
import { supportiveCareGapTechnologies, supportiveCareGapTerms, supportiveCareGapTermBacklinks } from "./supportive-care-gaps-2026-11-terms";
// Institutions for the countries that held fewer than three (census of 11 November 2026, by region).
import { NEWSWEEK_ONCOLOGY_2026, newsweekOncology2026Ranks } from "./institutions/newsweek-oncology-2026";
import { institutionsNewsweek2026Europe } from "./institutions/newsweek-oncology-2026-records-europe";
import { institutionsNewsweek2026World } from "./institutions/newsweek-oncology-2026-records-world";
import { institutionsCountriesMena, countriesMenaBacklinks } from "./institutions/countries-2026-11-mena";
import { institutionsCountriesAsiaPacific, countriesAsiaPacificBacklinks } from "./institutions/countries-2026-11-asia-pacific";
import { institutionsCountriesAmericas, countriesAmericasBacklinks } from "./institutions/countries-2026-11-americas";
import { institutionsCountriesWestCentralAfrica, countriesWestCentralAfricaBacklinks } from "./institutions/countries-2026-11-west-central-africa";
import { institutionsCountriesEastSouthernAfrica, countriesEastSouthernAfricaBacklinks } from "./institutions/countries-2026-11-east-southern-africa";
import { institutionsCountriesEuropeOverseas, countriesEuropeOverseasBacklinks } from "./institutions/countries-2026-11-europe-overseas";
import { drugsPipelineWave1 } from "./drugs-pipeline-wave1";
import { trop2DualPayload } from "./trop2-dual-payload";
import { pipelineTrialsWave2 } from "./pipeline-trials-wave2";
import { drugsPipelineWave2 } from "./drugs-pipeline-wave2";
import { drugsPipelineWave6 } from "./drugs-pipeline-wave6";
import { drugsDealAssets } from "./drugs-deal-assets";
import { drugsPipelineWave7 } from "./drugs-pipeline-wave7";
import { drugsChinaWave1 } from "./drugs-china-wave1";
import { pvCancer, pvTrials, pvTerms, pvIdeas } from "./polycythaemia-vera";
import { etCancer, etTrials, aspirinDrug } from "./essential-thrombocythaemia";
import { radiationTechnologies, radiationTerms } from "./radiation-wave1";
import { radiationTrials } from "./radiation-wave2";
import { cancerSubtypes, cancerParents } from "./cancer-subtypes";
import { radiationDrugs, radiationCompanies } from "./radiation-wave3";
import { manufacturingTechnologies, manufacturingCompanies } from "./manufacturing-wave";
import { cancerParentsWave2, cancerParentsWave2Map } from "./cancer-parents-wave2";
import { radiationTrials4 } from "./radiation-wave4";
import { radiationPapersWave5, radiationTermsWave5, radiationTrialsWave5 } from "./radiation-wave5";
import { pdacDrugs, pdacTrials, pdacCompanies } from "./pdac-wave";
import { drugsSubtypesWave } from "./drugs-subtypes-wave";
import { diagnosticsTechnologies1, diagnosticsCompanies1 } from "./diagnostics-wave1";
import { diagnosticsTechnologies2, diagnosticsCompanies2 } from "./diagnostics-wave2";
import { freeCollections } from "./free-wave";
import { tumourTestCompanies } from "./tumour-tests";
import { ispyTrials, ispyCompanies } from "./ispy-wave";
import { platformTerms, platformTrials } from "./platform-trials-wave";
import { thyroidSubtypes } from "./thyroid-subtypes";
import { headNeckSubtypes } from "./head-neck-subtypes";
import { ovarianSubtypes } from "./ovarian-subtypes";
import { kidneySubtypes } from "./kidney-subtypes";
import { testisOesophagusSubtypes } from "./testis-oesophagus-subtypes";
import { bladderSubtypes } from "./bladder-subtypes";
import { prostateSubtypes } from "./prostate-subtypes";
import { cnsSubtypes } from "./cns-subtypes";
import { upperGiLiverSubtypes } from "./upper-gi-liver-subtypes";
import { bloodSubtypes } from "./blood-subtypes";
import { neuroendocrineSubtypes } from "./neuroendocrine-subtypes";
import { rareSubtypes } from "./rare-subtypes";
import { pancreaticSubtypes } from "./pancreatic-subtypes";
import { gynaecologicalSubtypes } from "./gynaecological-subtypes";
import { skinSubtypes, skinTrials } from "./skin-subtypes";
import { breastSubtypes, breastSubtypeTrials } from "./breast-subtypes";
import { paediatricSubtypes } from "./paediatric-subtypes";
import { sarcomaLymphomaSubtypes } from "./sarcoma-lymphoma-subtypes";
import { sarcomaBoneSubtypes, sarcomaBoneTrials } from "./sarcoma-bone-subtypes";
import { headNeckHpvSubtypes, headNeckHpvTrials } from "./head-neck-hpv-subtypes";
import { colorectalLymphomaSubtypes, colorectalLymphomaTrials } from "./colorectal-lymphoma-subtypes";
import { lungSubtypes, lungSubtypeTrials } from "./lung-subtypes";
import { trialsSubtypesWave } from "./trials-subtypes-wave";
import { cancersWave4Parents } from "./cancers-wave4-parents";
import { cancersWave4Lung } from "./cancers-wave4-lung";
import { cancersWave4Breast } from "./cancers-wave4-breast";
import { cancersWave4ColonKidneyTestis } from "./cancers-wave4-colon-kidney-testis";
import { cancersWave4Haematology } from "./cancers-wave4-haematology";
import { cancersWave4Rare } from "./cancers-wave4-rare";
import { cancersWave4EndocrineThoracicGynae } from "./cancers-wave4-endocrine-thoracic-gynae";
import { trialsSocWave } from "./trials-soc-wave";
import { breastPool601 } from "./papers-breast-pool601-2026-12-19";
import { papersPool610, trialsPool610 } from "./papers-trials-pool610-2026-12-20";
import { papersPool634 } from "./papers-trials-pool634-2026-12-20";
import { papersPool611, trialsPool611 } from "./papers-trials-pool611-2026-12-20";
import { papersPool624 } from "./papers-pool624-2026-12-20";
import { papersPool625, trialsPool625 } from "./papers-trials-pool625-2026-12-20";
import { papersPool637, trialsPool637 } from "./papers-pool637-2026-12-20";
import { papersPool629, trialsPool629 } from "./papers-pool629-2026-12-20";
import { papersPool650, trialsPool650 } from "./papers-pool650-oncology-2026-12-20";
import { papersPool636, trialsPool636 } from "./papers-pool636-2026-12-20";
import { papersPool638, trialsPool638 } from "./papers-pool638-2026-12-20";
import { papersPool640, trialsPool640 } from "./papers-pool640-2026-12-20";
import { papersPool642, trialsPool642 } from "./papers-pool642-2026-12-20";
import { papersPool643, trialsPool643 } from "./papers-pool643-2026-12-20";
import { papersPool644, trialsPool644 } from "./papers-pool644-trials-2026-12-20";
import { papersPool645 } from "./papers-pool645-2026-12-20";
import { papersPool646 } from "./papers-trials-pool646-2026-12-20";
import { papersPool647 } from "./papers-trials-pool647-2026-12-20";
import { papersPool668, trialsPool668 } from "./papers-pool668-trials-2026-12-20";
import { papersPool648, trialsPool648 } from "./papers-pool648-trials-2026-12-20";
import { papersPool649, trialsPool649 } from "./papers-pool649-2026-12-20";
import { papersPool652, trialsPool652 } from "./papers-pool652-2026-12-20";
import { papersPool653 } from "./papers-trials-pool653-2026-12-20";
import { papersPool654, trialsPool654 } from "./papers-trials-pool654-2026-12-20";
import { papersPool651, trialsPool651 } from "./papers-pool651-2026-12-20";
import { papersPool656 } from "./papers-trials-pool656-2026-12-20";
import { papersPool657, trialsPool657 } from "./papers-pool657-2026-12-20";
import { papersPool658 } from "./papers-pool658-2026-12-20";
import { papersPool661, trialsPool661 } from "./papers-pool661-trials-2026-12-20";
import { papersPool659 } from "./papers-trials-pool659-2026-12-20";
import { papersPool660 } from "./papers-trials-pool660-2026-12-20";
import { papersPool676, trialsPool676 } from "./papers-pool676-trials-2026-12-20";
import { papersPool662 } from "./papers-trials-pool662-2026-12-20";
import { papersPool663 } from "./papers-pool663-trials-2026-12-20";
import { papersPool664 } from "./papers-trials-pool664-2026-12-20";
import { papersPool666 } from "./papers-trials-pool666-2026-12-20";
import { papersPool667, trialsPool667 } from "./papers-trials-pool667-2026-12-20";
import { papersPool669, trialsPool669 } from "./papers-pool669-trials-2026-12-20";
import { papersPool670 } from "./papers-pool670-trials-2026-12-20";
import { papersPool671, trialsPool671 } from "./papers-pool671-trials-2026-12-20";
import { papersPool672 } from "./papers-pool672-trials-2026-12-20";
import { papersPool673 } from "./papers-pool673-trials-2026-12-20";
import { papersPool674 } from "./papers-trials-pool674-2026-12-20";
import { papersPool677, trialsPool677 } from "./papers-pool677-trials-2026-12-20";
import { papersPool682 } from "./papers-pool682-breast-mri-2026-12-20";
import { papersPool685 } from "./papers-pool685-neoantigens-2026-12-20";
import { papersMediolaBiopsies } from "./papers-mediola-2026-12-20";
import { papersPool691 } from "./papers-pool691-breast-2026-12-20";
import { papersPool692 } from "./papers-breast-pool692-2026-12-20";
import { recordsPool694 } from "./papers-pool694-melanoma-2026-12-20";
import { papersPool693 } from "./papers-pool693-breast-nsclc-2026-12-20";
import { papersPool700 } from "./papers-pool700-lung-2026-12-20";
import { papers705 } from "./papers-pool705-breast-2026-12-20";
import { papers712 } from "./papers-pool712-tnbc-2026-12-20";
import { papers717 } from "./papers-pool717-imaging-prognosis-2026-12-20";
import { papersPool718 } from "./papers-pool718-cryovate-2026-12-20";
import { papersSocWave } from "./papers-soc-wave";
import { modelTechnologies } from "./models-wave";
import { machineTechnologies, machineCompanies } from "./machines-wave";
import { machineTechnologies2, machineCompanies2 } from "./machines-wave2";
import { machineTechnologies3, machineCompanies3, machineTrials3, machineRoadmaps3, machineIdeas3 } from "./machines-wave3";
import { devicesGapsTechnologies, devicesGapsCompanies, devicesGapsTerms } from "./devices-gaps-2026-11";
import { devicesGapsDiagnosticTechnologies, devicesGapsDiagnosticCompanies } from "./devices-gaps-2026-11-diagnostic";
import { contrastAgentDrugs, contrastAgentTechnologies, contrastAgentCompanies } from "./contrast-agents-gaps-2026-11";
import { theoryHub, theoryTerms } from "./theories-wave";
import { networkInstitutions, networkPeople } from "./institution-networks-wave";
import { pipelineTrialsWave3 } from "./pipeline-trials-wave3";
import { pipelineTrialsWave4 } from "./pipeline-trials-wave4";
import { pipelineTrialsWave5 } from "./pipeline-trials-wave5";
import { pipelineTrialsWave6 } from "./pipeline-trials-wave6";
import { checkpointTargets, checkpointTerms, IMMUNE_CHECKPOINT_TARGET_IDS } from "./checkpoint-map";
import { cansimOncologyTerms } from "./terms-cansim-oncology";
import { cansimMethodsTerms } from "./terms-cansim-methods";
import { scoringSystemsGapTerms } from "./scoring-systems-gaps-2026-11";
import { cansimTargets } from "./targets-cansim";
import { issuesWaveB } from "./issues-2026-09-wave-b";
import { READOUT_TEST_RECORDS } from "./readout-test-records";
import { hospicesSupportGaps } from "./hospices-support-gaps-2026-11";
import { palliativeNavigationFertilityGaps } from "./palliative-navigation-fertility-gaps-2026-11";
import { psychosocialGeneticsGaps } from "./psychosocial-genetics-gaps-2026-11";
import { helplinesGaps } from "./helplines-gaps-2026-11";
import { protocols } from "./protocols";

const RAW_INPUTS: EntityInput[] = [
  ...ucsfBreastTrials,
  ...trop2PreclinicalWatch,
  ...trop2EmergingModalities,
  ...trop2TrialLandscape,
  ...trop2DeeperRegistry,
  ...parpSelectiveReview,
  ...cancers,
  ...spikeEntities,
  ...sections,
  ...technologies,
  ...targets,
  ...drugs,
  ...companies,
  ...institutions,
  ...pathways,
  ...terms,
  ...evidenceBridges,
  ...educationRound2,
  ...educationAccessEvidence,
  ...educationBiologyEvidence,
  ...educationGeneticCode202611,
  ...educationVaccinePresentation202611,
  ...educationTherapeuticEvidence,
  ...educationParallelTcells,
  ...educationParallelTcellTargets,
  ...educationAntigenAntibodiesTerms,
  ...educationAntigenProcessingTargets,
  ...educationParallelDeathMetabolism,
  ...rnaDeliveryTerms,
  ...educationParallelSpatialComputationalTerms,
  ...educationMeasurementTerms,
  ...breastPathologyEducationTerms,
  ...educationParallelInnateImmuneTerms,
  ...bindersCmcEducation2026,
  ...educationEffectReasoningTerms,
  ...functionalModelEducation,
  ...EDUCATION_BLOOD_IMMUNE_MEASUREMENT_TERMS,
  ...educationTissuePathology,
  ...educationCancerBiology,
  ...termsEducationTumorImmunology2026,
  ...educationStudyPrediction202611Terms,
  ...termsEducationPharmacologyToxicity2026,
  ...educationTherapyConjugates2026,
  ...educationImagingFollowUp202611,
  ...educationRepairResistance202611Terms,
  ...educationImmunotherapy202611Terms,
  ...educationSpatialMeasurement202611Terms,
  ...educationTargetedSmallMolecules202611Terms,
  ...educationEngineeredCellTherapy202611Targets,
  ...trials,
  ...pairings,
  ...roadmaps,
  ...ideas,
  ...collections,
  ...failures,
  ...pipelineTrials,
  ...groups,
  ...frontier,
  ...people, ...peopleInvestigatorsWave,
  ...cassianYeePeople, ...cassianYeeCompanies, ...cassianYeeInstitutions, ...cassianYeeTerms, ...cassianYeePapers, ...cassianYeeTrials,
  ...bottlenecks,
  ...ideaWaves,
  ...sources,
  ...mechanisms,
  ...frontierRoadmaps,
  ...supporting,
  ...gapFill,
  ...keyPapers,
  ...breastPool601,
  ...papersPool634,
  ...papersPool659,
  ...trialsPool611, ...papersPool611,
  ...papersPool624,
  ...trialsPool625, ...papersPool625,
  ...trialsPool637, ...papersPool637,
  ...papers641,
  ...trialsPool629, ...papersPool629,
  ...trialsPool650, ...papersPool650,
  ...trialsPool636, ...papersPool636,
  ...trialsPool638, ...papersPool638,
  ...trialsPool642, ...papersPool642,
  ...trialsPool643, ...papersPool643,
  ...trialsPool644, ...papersPool644,
  ...papersPool645,
  ...papersPool646,
  ...papersPool647,
  ...trialsPool648, ...papersPool648,
  ...trialsPool649, ...papersPool649,
  ...trialsPool668, ...papersPool668,
  ...trialsPool652, ...papersPool652,
  ...papersPool653,
  ...trialsPool654, ...papersPool654,
  ...trialsPool651, ...papersPool651,
  ...papersPool656,
  ...trialsPool657, ...papersPool657,
  ...papersPool658,
  ...papersPool660,
  ...papersPool662,
  ...papersPool663,
  ...papersPool664,
  ...papersPool666,
  ...trialsPool676, ...papersPool676,
  ...trialsPool667, ...papersPool667,
  ...papersPool673,
  ...papersPool674,
  ...papersPool691,
  ...trialsPool677, ...papersPool677,
  ...papersPool682,
  ...papersPool685,
  ...papersMediolaBiopsies,
  ...papersPool692,
  ...recordsPool694,
  ...papersPool693,
  ...papersPool700,
  ...papersPool718,
  ...papers705,
  ...papers712,
  ...papers717,
  ...papersSubtypesWave,
  ...radiationPapersWave5,
  ...papersRareWave,
  ...papersPancreaticWave,
  trialWave75Pool434, ...papersWave75Pool434, ...papersWave75Pool433, ...papersWave76Pool436, ...papersWave76Pool438,
  ...papersWave77Pool439, ...trialsWave77Pool440, ...papersWave77Pool440, ...papersWave77Pool441, ...papersWave78Pool442,
  icon8, ...icon8AndIspyPapers,
  ...breast579,
  ...papersPool588,
  ...papersWave78Pool443, ...papersWave78Pool444,
  ...papersWave79Pool445, ...papersWave79Pool446, ...papersWave79Pool447,
  ...papersWave80Pool450,
  ...papersWave80Pool451,
  ...papersWave82Pool456,
  ...papersWave83Pool459,
  ...papersWave83Pool460,
  ...papersWave80Pool448,
  ...papersWave80Pool449,
  ...papersWave81Pool454,
  ...papers496, ...trials496,
  ...phaseThreeReports493, checkmate73l,
  ...papersPool488, ...trialsPool488,
  ...subgroupTrials, ...trialSubgroupPapers,
  ...papers503, falconBreast,
  ...papers517, ...trials517,
  ...papers575,
  ...papers605,
  ...papers519, ...trials519,
  ...papers499, ...trials499,
  ...papersPool492, ...trialsPool492,
  ...trialOutcomePapers, ...trialOutcomeStudies,
  ...papersPool681, ...trialsPool681,
  ...papersPool683,
  ...papersPool675, hd0801,
  ...papersPool678, piscesTrial,
  ...trialsPool679, ...papersPool679,
  ...papersPool708,
  ...papersPool697,
  ...papersPool687,
  ...papersPool680, ...trialsPool680,
  ...pool665Papers, hlx04Trial,
  ...pool627Papers, ...pool627Studies,
  ...phaseThreeFollowUpPapers, tasukiTrial,
  ...pool616Papers, monaleesa3Trial,
  ...papersPool480, ...trialsPool480,
  ...trialsPool485, ...papersPool485,
  ...trialsWave90Pool483, ...papersWave90Pool483,
  ...trialsWave90Pool486, ...papersWave90Pool486,
  ...trialsWave90Pool489, ...papersWave90Pool489,
  ...trialsWave90Pool541, ...papersWave90Pool541,
  ...trialsWave90Pool549, ...papersWave90Pool549,
  ...trialsWave90Pool562, ...papersWave90Pool562,
  ...trialsWave90Pool568, ...papersWave90Pool568,
  ...trialsWave90Pool569, ...papersWave90Pool569,
  ...trialsWave90Pool632, ...papersWave90Pool632,
  ...papersWave90Pool686,
  ...trialsWave90Pool688, ...papersWave90Pool688,
  ...papersWave90Pool689,
  ...papersWave90Pool695,
  ...papersWave90Pool696,
  ...papersWave90Pool698,
  ...papersWave90Pool701,
  ...papersWave90Pool702,
  ...papersWave90Pool704,
  ...papersWave90Pool707,
  ...papersWave90Pool709,
  ...papersWave90Pool710,
  ...papersWave90Pool713,
  ...papersWave90Pool714,
  ...papersWave90Pool720,
  ...papersWave90Pool723,
  ...papersWave90Pool724,
  ...papersWave90Pool722,
  ...papersWave90Pool725,
  ...papersWave90Pool726,
  ...papersWave90Pool729,
  ...trialsPembroVaccine202612, ...papersPembroVaccine202612,
  ...papersWave84Pool463,
  ...papersPool495, ...trialsPool495,
  ...papersPool487, ...trialsPool487,
  ...papersWave90Pool482, ...trialsWave90Pool482,
  ...trialsPool498, ...papersPool498,
  ...trialsPool500, ...papersPool500,
  ...trialsPool501, ...papersPool501,
  ...trialsPool504, ...papersPool504,
  ...trialsPool505, ...papersPool505,
  ...trialsPool494, ...papersPool494,
  ...trialsPool507, ...papersPool507,
  ...papersPool508,
  ...trialsPool511, ...papersPool511,
  ...trialsPool481, ...papersPool481,
  ...trialsPool509, ...papersPool509,
  ...trialsPool510, ...papersPool510,
  ...trialsPool506, ...papersPool506,
  ...trialsPool512, ...papersPool512,
  ...trialsPool516, ...papersPool516,
  ...papers608,
  ...papers572,
  ...papers597,
  ...papers639,
  ...papers578,
  trial593, ...papers593,
  ...papers600,
  integralTrial, ...papersPool586,
  ...papersPool580,
  ...trialsPool513, ...papersPool513,
  ...trialsPool515, ...papersPool515,
  ...trialsPool521, ...papersPool521,
  ...trialsPool518, ...papersPool518,
  ...trialsPool520, ...papersPool520,
  ...trialsPool523, ...papersPool523,
  ...trialsPool531, ...papersPool531,
  ...trialsPool640, ...papersPool640,
  ...trialsPool661, ...papersPool661,
  ...trialsPool669, ...papersPool669,
  ...papersPool670,
  ...trialsPool671, ...papersPool671,
  ...papersPool672,
  ...trialsPool526, ...papersPool526,
  ...trialsPool535, ...papersPool535,
  ...papersPool522,
  ...trialsPool524, ...papersPool524,
  ...trialsPool525, ...papersPool525,
  ...trialsPool527, ...papersPool527,
  ...trialsPool529, ...papersPool529,
  ...trialsPool530, ...papersPool530,
  ...trialsPool532, ...papersPool532,
  ...trialsPool534, ...papersPool534,
  ...trialsPool533, ...papersPool533,
  ...trialsPool536, ...papersPool536,
  ...trialsPool539, ...papersPool539,
  ...trialsPool540, ...papersPool540,
  ...trialsPool537, ...papersPool537,
  ...trialsPool538, ...papersPool538,
  ...trialsPool542, ...papersPool542,
  ...trialsPool543, ...papersPool543,
  ...trialsPool545, ...papersPool545,
  ...trialsPool544, ...papersPool544,
  ...trialsPool546, ...papersPool546,
  ...trialsPool547, ...papersPool547,
  ...trialsPool548, ...papersPool548,
  ...trialsPool551, ...papersPool551,
  ...trialsPool550, ...papersPool550,
  ...trialsPool552, ...papersPool552,
  ...trialsPool554, ...papersPool554,
  ...trialsPool619, ...papersPool619,
  ctong1104, ...papersPool655,
  ...trialsPool553, ...papersPool553,
  ...trialsPool555, ...papersPool555,
  ...trialsPool556, ...papersPool556,
  ...trialsPool557, ...papersPool557,
  ...papersPool559,
  ...trialsPool558, ...papersPool558,
  ...trialsPool561, ...papersPool561,
  ...trialsPool560, ...papersPool560,
  ...trialsPool564, ...papersPool564,
  ...trialsPool563, ...papersPool563,
  ...trialsPool565, ...papersPool565,
  ...papersPool573,
  ...trialsPool618, ...papersPool618,
  ...papersPool609,
  ...papersPool617, ...trialsPool617,
  ...papersPool621,
  ...papersPool635, ...trialsPool635,
  ...papersPool622, ...trialsPool622,
  ...papersPool623,
  ...papersPool630, ...trialsPool630,
  ...papersPool631, ...trialsPool631,
  ...trialsPool567, ...papersPool567,
  ...trialsPool620, ...papersPool620,
  ...trialsPool633, ...papersPool633,
  ...trialsPool566, ...papersPool566,
  ...trialsPool613, ...papersPool613,
  ...trialsPool570, ...papersPool570,
  ...trialsPool571, ...papersPool571,
  ...trialsPool576, ...papersPool576,
  ...papersPool582,
  ...papersPool596,
  ...trialsPool610, ...papersPool610,
  ...papersPool584,
  ...papersPool592,
  ...papersPool606,
  ...papersPool585,
  ...papersPool595,
  ...papersPool577,
  ...papersPool594, ...trialsPool594,
  ...papersPool603,
  ...papersPool604,
  ...papersPool581, ...trialsPool581,
  ...trialsPool614, ...papersPool614,
  ...trialsPool599, ...papersPool599,
  ...trialsPool587, ...papersPool587,
  ...trialsPool583, ...papersPool583,
  ...papersPool589,
  ...trialsPool590, ...papersPool590,
  ...papersPool591,
  ...papersPool598,
  ...trialsPool602, ...papersPool602,
  ...papersPool607,
  ...papersPool612,
  ...trialsPool615, ...papersPool615,
  ...trialsPool626, ...papersPool626,
  ...trialsPool628, ...papersPool628,
  ...papersWave82Pool457,
  ...trialsPool502, ...papersPool502,
  rezorTrial, ...papersPool490,
  rialtoTrial, ...papersPool514,
  epaHeadNeckTrial, ...papersPool528,
  ...trialsPool479, ...papersPool479,
  ...papersWatch202609, ...papersWatch202611, ...trialsWatch202611, ...papersLandmark202612, ...wave11cPapers, ...papersIngestionPilot202612, ...wave11BreastBackfillPapers, ...shasqiTechnologies, ...shasqiDrugs, ...shasqiTrials, ...shasqiPapers, ...ivermectinDrugs, ...ivermectinTrials, ...ivermectinPapers,
  ...papersTrialsWave1,
  ...sclcPapers,
  ...papersCitedWave7,
  ...papersPeopleWave6,
  ...papersIdeasWave6,
  ...trialsIdeasWave6,
  ...trialsEntitiesWave5,
  ...issuesWaveATrials, ...issuesWaveAPapers,
  ...nutrition,
  ...adcChemistry,
  ...journals,
  ...termsBasics,
  ...termsModalities,
  ...trialDesignTerms,
  ...lawTerms,
  ...termsJargon,
  ...biomarkerTerms,
  ...institutionsUs,
  ...institutionsWorld,
  ...institutionsBodies,
  ...institutionsEurope,
  ...russiaInstitutions,
  ...russiaPapers,
  ...canadaInstitutions, ...canadaPapers,
  ...koreaInstitutions, ...koreaPapers,
  ...netherlandsInstitutions, ...netherlandsPapers, ...netherlandsTrials,
  ...franceInstitutions, ...francePapers, ...franceTrials,
  ...italyInstitutions, ...italyPeople, ...italyPapers,
  ...institutionsCentresWave3,
  ...institutionsDonorFoundations,
  ...foundationModels,
  ...foundationRoadmaps,
  ...ctdnaRoadmaps, ...ctdnaTrials, ...ctdnaTerms,
  ...mechanicsPathways,
  ...complementary,
  ...hairEntities,
  ...rejuvenationBody,
  ...rejuvenationFrontier,
  ...rejuvenationPaediatric,
  ...rejuvenationSecondCancers,
  ...rejuvenationMind,
  ...rejuvenationTransplant,
  ...rejuvenationRehab,
  ...recoveryEntities,
  ...rejuvenationAgenda,
  ...precisionMolecular,
  ...precisionRadiation,
  ...precisionSurgery,
  ...precisionDosing,
  ...precisionRoadmap,
  ...protocolUpgradesRtSurgery,
  ...protocolUpgradesCare,
  ...protocolUpgradesAdministration,
  ...protocolUpgradesPharmacyAccess,
  ...protocolUpgradesFillGi,
  ...protocolUpgradesFillSkin,
  ...protocolUpgradesFillBody,
  ...protocolUpgradesCensusB,
  ...protocolUpgradesCensusD,
  ...protocolUpgradesCensusE,
  ...protocolUpgradesCensusG,
  ...protocolUpgradesCensusH,
  ...rejuvenationMeasurement,
  ...tests,
  ...testsCdxDevices,
  ...mcedPapers, ...mcedTests, ...mcedCompanies, ...mcedTrials,
  ...preventionScreeningGaps2026_11,
  ...nciCoverage,
  ...networkInstitutions, ...networkPeople,
  ...institutionsIndia,
  ...institutionsUsCancerCharities,
  ...institutionsNonprofitsFromCompanies,
  ...institutionsPatientCoalitions, ...collectionsPatientCoalitions,
  ...institutionsRareCancerFoundations, ...collectionsRareCancerFoundations,
  ...institutionsUsCentresAaci,
  ...institutionsUkCancerCharities,
  ...institutionsCogPaediatric,
  ...institutionsIndiaNcg,
  ...institutionsJapanMhlw,
  ...institutionsUiccSocieties,
  ...institutionsGermany,
  ...institutionsIsrael,
  ...institutionsWaveInvestigators,
  ...india,
  ...israel,
  ...recordsAU, ...recordsES, ...recordsBR, ...recordsSE, ...recordsCH,
  ...recordsID, ...recordsPK, ...recordsTR, ...recordsBD, ...recordsIR, ...recordsMX, ...recordsEG, ...recordsPL, ...recordsNG, ...recordsTH,
  ...recordsVN, ...recordsPH, ...recordsET, ...recordsZA, ...recordsCO, ...recordsAR, ...recordsUA, ...recordsRO, ...recordsMY, ...recordsDZ, ...recordsTW,
  ...recordsBE, ...recordsMA, ...recordsIQ, ...recordsPE, ...recordsMM, ...recordsCL, ...recordsPT, ...recordsGR, ...recordsKE, ...recordsCZ,
  ...recordsSD, ...recordsCD, ...recordsHU, ...recordsAT, ...recordsTZ, ...recordsUZ, ...recordsSA, ...recordsUG, ...recordsVE, ...recordsLK,
  ...recordsGH, ...recordsDK, ...recordsNP, ...recordsKZ, ...recordsEC, ...recordsCU, ...recordsYE, ...recordsBY, ...recordsRS, ...recordsSY,
  ...recordsAF, ...recordsBG, ...recordsNO, ...recordsFI, ...recordsKP, ...recordsKH, ...recordsIE, ...recordsZW, ...recordsAO, ...recordsTN,
  ...recordsSK, ...recordsNZ, ...recordsHR, ...recordsMZ, ...recordsMW, ...recordsMG, ...recordsDO, ...recordsGT, ...recordsCI, ...recordsSG,
  ...recordsTD, ...recordsLB, ...recordsBO, ...recordsZM, ...recordsPR, ...recordsUY, ...recordsLT, ...recordsNE, ...recordsCM, ...recordsGE,
  ...recordsAZ, ...recordsBA, ...recordsHT, ...recordsSN, ...recordsSI, ...recordsML, ...recordsPG, ...recordsBF, ...recordsCR, ...recordsPY,
  ...recordsRW, ...recordsGN, ...recordsMD, ...recordsLV, ...recordsHN, ...recordsAM, ...recordsSO, ...recordsJO, ...recordsSV, ...recordsPA, // wave 12
  ...recordsJM, ...recordsTT, ...recordsBS, ...recordsBB, ...recordsBZ, ...recordsGY, ...recordsSR, ...recordsLC, ...recordsCW, ...recordsFJ, ...recordsWS, ...recordsSB, ...recordsVU, ...recordsGU, ...recordsPF, ...recordsNC, // wave 16
  ...recordsAE, ...recordsKW, ...recordsQA, ...recordsOM, ...recordsBH, ...recordsLY, ...recordsPS, ...recordsCY, ...recordsMT, ...recordsLU, ...recordsIS, ...recordsEE, ...recordsAL, ...recordsMK, ...recordsME, ...recordsMN, // wave 13
  ...recordsSL, ...recordsLR, ...recordsTG, ...recordsBJ, ...recordsGM, ...recordsGW, ...recordsMR, ...recordsCV, // wave 14
  ...recordsST, ...recordsGA, ...recordsCG, ...recordsCF, ...recordsGQ, ...recordsBI, ...recordsSS, ...recordsER, // wave 14
  ...recordsNA, ...recordsBW, ...recordsLS, ...recordsSZ, ...recordsMU, ...recordsKM, ...recordsDJ, ...recordsMV, ...recordsBT, ...recordsLA, ...recordsTL, ...recordsBN, ...recordsKG, ...recordsTJ, ...recordsTM, ...recordsNI, // wave 15
  ...china,
  ...approvedWave1,
  ...targetsWave1,
  ...targetsBiomarkerWave, ...biomarkerReadouts, ...biomarkerReadouts2, ...biomarkerReadouts3, ...biomarkerReadouts4,
  ...companiesWave1,
  ...companiesYc,
  ...companiesStartups,
  ...companiesElicitMap,
  ...companiesDealParties,
  ...investors,
  ...roadmapsWave2,
  ...pathwaysKegg,
  ...journalsWave2,
  ...companiesSponsors,
  ...companiesUkCancerCharities,
  ...companiesSponsorsWave3, ...companiesCooperativeGroups, ...companiesCooperativeGroupsMigrated,
  ...companiesMakersWave4,
  ...companiesNew2026Antibodies, ...companiesNew2026Radiopharma, ...companiesNew2026CellGene, ...companiesNew2026SmallMolecule, ...companiesNew2026DxAi, ...companiesNew2026Sponsors, ...companiesPortfolioMonitors, ...companiesInvictus,
  ...clovesTerms, ...clovesTrials, ...clovesPapers, ...tscOrganTerms, ...tscOrganPapers, ...tscCoreTerms, ...tscPapers, ...tscCareEntities, ...generatedTerms, rareHub,
  ...companies202612, ...tests202612, ...papers202612,
  ...hereditarySyndromesGaps2026, ...hereditaryTestCompaniesGaps2026, ...hereditaryTestsGaps2026,
  ...monitorsEdgarA, ...monitorsEdgarB, ...monitorsOrphans, ...monitorsSbirA, ...monitorsSbirB, ...monitorsSbirC, ...monitorsSbirD,
  ...prometheusGapTechnologies, ...prometheusGapDrugs, ...institutionsPrometheusGaps, ...collectionsPrometheusGaps, ...termsPrometheusGaps, ...companiesPrometheusGapsA, ...companiesPrometheusGapsB,
  ...veterinaryGapDrugs, ...veterinaryGapInstitutions,
  ...institutionsPrizes202611,
  ...institutionsParticleTherapyGaps2026, ...institutionsDonorRegistryGaps2026, ...institutionsBiobankGaps2026, ...collectionsBiobankGaps2026, ...institutionsGrantGaps2026, ...collectionsGrantGaps2026, ...trialsGrantGaps2026, ...termsLawGaps2026, ...termsPayerGaps2026, ...institutionsPayerGaps2026,
  ...supportiveCareGapDrugs, ...supportiveCareGapTechnologies, ...supportiveCareGapTerms,
  ...institutionsCountriesMena, ...institutionsCountriesAsiaPacific, ...institutionsCountriesAmericas, ...institutionsCountriesWestCentralAfrica, ...institutionsCountriesEastSouthernAfrica, ...institutionsCountriesEuropeOverseas,
  ...institutionsNewsweek2026Europe, ...institutionsNewsweek2026World,
  ...targetsWaveSoc, ...targetsPipelineGap, ...targetsReaderEdits, ...repairEducationTargets, ...targetsGenesWave, ...targetsImmuneMarkers, ...drugsEmaWave, ...drugsUniverseGaps, ...companiesSponsorsWave,
  ...drugsPipelineWave1,
  ...trop2DualPayload,
  ...pipelineTrialsWave2,
  ...drugsPipelineWave2, ...drugsPipelineWave6, ...drugsDealAssets, ...drugsPipelineWave7, ...drugsChinaWave1, pvCancer, ...pvTrials, ...pvTerms, ...pvIdeas, ...pdacDrugs, ...pdacTrials, ...pdacCompanies, ...drugsSubtypesWave, ...diagnosticsTechnologies1, ...diagnosticsCompanies1, ...diagnosticsTechnologies2, ...diagnosticsCompanies2, ...ispyTrials, ...ispyCompanies, etCancer, ...etTrials, aspirinDrug, ...radiationTechnologies, ...radiationTerms, ...radiationTrials, ...cancerSubtypes, ...radiationDrugs, ...radiationCompanies, ...cancerParentsWave2, ...radiationTrials4, ...radiationTermsWave5, ...radiationTrialsWave5, ...thyroidSubtypes, ...headNeckSubtypes, ...ovarianSubtypes, ...kidneySubtypes, ...testisOesophagusSubtypes, ...bladderSubtypes, ...sarcomaLymphomaSubtypes, ...modelTechnologies, ...machineTechnologies, ...machineCompanies, ...manufacturingTechnologies, ...manufacturingCompanies, theoryHub, ...theoryTerms, ...platformTerms, ...platformTrials, ...prostateSubtypes, ...cnsSubtypes, ...machineTechnologies2, ...machineCompanies2, ...machineTechnologies3, ...machineCompanies3, ...machineTrials3, ...machineRoadmaps3, ...machineIdeas3, ...devicesGapsTechnologies, ...devicesGapsCompanies, ...devicesGapsTerms, ...devicesGapsDiagnosticTechnologies, ...devicesGapsDiagnosticCompanies, ...contrastAgentDrugs, ...contrastAgentTechnologies, ...contrastAgentCompanies, ...colorectalLymphomaSubtypes, ...colorectalLymphomaTrials, ...upperGiLiverSubtypes, ...bloodSubtypes, ...gynaecologicalSubtypes, ...skinSubtypes, ...skinTrials, ...lungSubtypes, ...lungSubtypeTrials, ...breastSubtypes, ...breastSubtypeTrials, ...sarcomaBoneSubtypes, ...sarcomaBoneTrials, ...paediatricSubtypes, ...neuroendocrineSubtypes, ...rareSubtypes, ...pancreaticSubtypes, ...headNeckHpvSubtypes, ...headNeckHpvTrials, ...trialsSubtypesWave, ...cancersWave4Parents, ...cancersWave4Lung, ...cancersWave4Breast, ...cancersWave4ColonKidneyTestis, ...cancersWave4Haematology, ...cancersWave4Rare, ...cancersWave4EndocrineThoracicGynae, ...trialsSocWave, ...papersSocWave,
  ...pipelineTrialsWave3,
  ...pipelineTrialsWave4,
  ...pipelineTrialsWave5, ...pipelineTrialsWave6, ...companyPipelineGapDrugs, ...companyPipelineGapTrials, ...portfolioMonitorDrugs, ...portfolioMonitorTrials, ...drugsInvictus,
  ...issuesWaveB,
  ...freeCollections, ...tumourTestCompanies,
  ...checkpointTargets, ...checkpointTerms,
  ...cansimOncologyTerms, ...cansimMethodsTerms, ...cansimTargets,
  ...scoringSystemsGapTerms,
  ...hospicesSupportGaps, ...palliativeNavigationFertilityGaps, ...psychosocialGeneticsGaps, ...helplinesGaps,
  ...protocols,
];

const articlesBySubject = new Map<string, SubjectArticle[]>();
for (const { subjects, ...citation } of subjectEvidence) {
  for (const { id, basis, term } of subjects) {
    const article = SubjectArticleSchema.parse({ ...citation, basis, term });
    const existing = articlesBySubject.get(id);
    if (existing) existing.push(article);
    else articlesBySubject.set(id, [article]);
  }
}
const publicationSources = new Map(Object.entries(trialPublicationSources));
const paperIndex = new Map<string, NonNullable<Paper["pubmedIndex"]>>(Object.entries(paperIndexSnapshot));

/** Readout ids by parent target id and by the drugs their current thresholds name (see the biomarker branch in ALL_INPUTS). */
const ALL_READOUTS = [...biomarkerReadouts, ...biomarkerReadouts2, ...biomarkerReadouts3, ...biomarkerReadouts4];
const READOUTS_BY_TARGET: Record<string, string[]> = {};
const READOUTS_BY_DRUG: Record<string, string[]> = {};
for (const bm of ALL_READOUTS) {
  if (bm.target) (READOUTS_BY_TARGET[bm.target] ??= []).push(bm.id);
  for (const t of bm.thresholds ?? []) if ((t.status ?? "current") === "current") { const list = (READOUTS_BY_DRUG[t.drugId] ??= []); if (!list.includes(bm.id)) list.push(bm.id); }
}
// A test or device names the readouts it measures in its own `related` (src/data/readout-test-records.ts), never the
// readout's `drugs`, which holds what a result selects.
for (const [bmId, ids] of Object.entries(READOUT_TEST_RECORDS)) for (const id of ids) { const list = (READOUTS_BY_DRUG[id] ??= []); if (!list.includes(bmId)) list.push(bmId); }

/**
 * Care protocols (./protocols/) by each device, medicine and glossary term they name. The reverse link is written
 * here, as for readouts, so a protocol is reached from the pages it concerns and is not an orphan; those pages list
 * their protocols in their own section (src/lib/members.ts `protocolsFor`) and leave them out of Connected.
 */
const PROTOCOLS_BY_RECORD: Record<string, string[]> = {};
for (const pr of protocols) for (const id of new Set([...(pr.technologies ?? []), ...(pr.drugs ?? []), ...(pr.terms ?? [])])) (PROTOCOLS_BY_RECORD[id] ??= []).push(pr.id);

/** Every input, with glossary terms mapped to their canonical category (see ./term-categories.ts). */
/**
 * Generated gene records (scripts/fetch-cancer-genes.ts) yield to a hand-written target with the same id: the hand-written
 * record stays, and the generated role, evidence tier and sources are folded onto it where it has none. Any other duplicate
 * id is left in place for validate to report.
 */
const GENERATED_GENE_IDS = new Set(targetsGenesWave.map((t) => t.id));
const RAW_INPUTS_DEDUPED: EntityInput[] = (() => {
  const firstTarget = new Map<string, number>();
  const out: EntityInput[] = [];
  for (const e of RAW_INPUTS) {
    if (e.kind === "target") {
      const at = firstTarget.get(e.id);
      if (at !== undefined && GENERATED_GENE_IDS.has(e.id)) {
        const hand = out[at] as TargetInput;
        const gen = e as TargetInput;
        out[at] = { ...hand, role: hand.role?.length ? hand.role : gen.role, evidenceTier: hand.evidenceTier ?? gen.evidenceTier, sources: hand.sources?.length ? hand.sources : gen.sources } as EntityInput;
        continue;
      }
      if (at === undefined) firstTarget.set(e.id, out.length);
    }
    out.push(e);
  }
  return out;
})();

/**
 * The company each test in src/data/readout-test-records.ts credits lists that test among its products,
 * so a test taken out of a readout's `drugs` keeps an inbound link from the company its own record names.
 */
const READOUT_TESTS_BY_COMPANY: Record<string, string[]> = (() => {
  const ids = new Set(Object.values(READOUT_TEST_RECORDS).flat());
  const out: Record<string, string[]> = {};
  for (const e of RAW_INPUTS_DEDUPED) if (e.kind === "drug" && ids.has(e.id)) for (const co of e.companies ?? []) { const list = (out[co] ??= []); if (!list.includes(e.id)) list.push(e.id); }
  return out;
})();

/**
 * Inbound links for the November 2026 census fill (particle therapy centres, donor registries, biobanks, funding
 * programmes, laws, payers, and the supportive care medicines, devices and terms the care protocols named): each fill file exports a map from an existing record to the new records it should list,
 * so the host hospital, funder, drug or technology page shows them without editing the file that owns it. The field is
 * chosen by the new record's kind, so a typed array only ever holds its own kind; collections go to `related`.
 */
const CENSUS_FILL_BACKLINKS: Map<string, Map<string, string[]>> = (() => {
  const kindOf = new Map<string, string>([
    ...institutionsParticleTherapyGaps2026, ...institutionsDonorRegistryGaps2026, ...institutionsBiobankGaps2026, ...collectionsBiobankGaps2026,
    ...institutionsGrantGaps2026, ...collectionsGrantGaps2026, ...trialsGrantGaps2026, ...termsLawGaps2026, ...termsPayerGaps2026, ...institutionsPayerGaps2026,
    ...supportiveCareGapDrugs, ...supportiveCareGapTechnologies, ...supportiveCareGapTerms,
    ...institutionsCountriesMena, ...institutionsCountriesAsiaPacific, ...institutionsCountriesAmericas, ...institutionsCountriesWestCentralAfrica, ...institutionsCountriesEastSouthernAfrica, ...institutionsCountriesEuropeOverseas,
  ].map((e) => [e.id, e.kind] as [string, string]));
  const fieldFor: Record<string, string> = { institution: "institutions", term: "terms", trial: "trials", collection: "related", drug: "drugs", technology: "technologies" };
  const out = new Map<string, Map<string, string[]>>();
  for (const map of [particleTherapyHostBacklinks, donorRegistryBacklinks, biobankBacklinks, grantBacklinks, lawBacklinks, payerBacklinks, supportiveCareGapDrugBacklinks, supportiveCareGapTermBacklinks, countriesMenaBacklinks, countriesAsiaPacificBacklinks, countriesAmericasBacklinks, countriesWestCentralAfricaBacklinks, countriesEastSouthernAfricaBacklinks, countriesEuropeOverseasBacklinks])
    for (const [from, ids] of Object.entries(map)) for (const id of ids) {
      const kind = kindOf.get(id);
      if (!kind) throw new Error(`Census fill backlink names a record not in the fill files: ${id}`);
      const byField = out.get(from) ?? new Map<string, string[]>(); out.set(from, byField);
      const list = byField.get(fieldFor[kind]) ?? []; byField.set(fieldFor[kind], list);
      if (!list.includes(id)) list.push(id);
    }
  return out;
})();
function withCensusFillBacklinks<T extends EntityInput>(e: T): T {
  const add = CENSUS_FILL_BACKLINKS.get(e.id);
  if (!add) return e;
  const out: Record<string, unknown> = { ...e };
  for (const [field, ids] of add) { const own = ((e as Record<string, unknown>)[field] as string[] | undefined) ?? []; out[field] = [...own, ...ids.filter((id) => id !== e.id && !own.includes(id))]; }
  return out as T;
}
{
  const ids = new Set(RAW_INPUTS_DEDUPED.map((e) => e.id));
  const missing = [...CENSUS_FILL_BACKLINKS.keys()].filter((id) => !ids.has(id));
  if (missing.length) throw new Error(`Census fill backlinks name records that do not exist: ${missing.join(", ")}`);
}

/**
 * Newsweek/Statista World's Best Specialized Hospitals 2026: Oncology, for records other files own
 * (src/data/institutions/newsweek-oncology-2026.ts): the rank goes on the record with the list in its links, and the
 * collection `newsweek-hospitals` lists every institution that carries a rank, in rank order. A rank given twice, or one
 * that contradicts a rank the owning file already states, stops the build rather than picking one.
 */
const NEWSWEEK_RANKED: string[] = (() => {
  const byRank = new Map<number, string>();
  for (const e of RAW_INPUTS_DEDUPED) {
    if (e.kind !== "institution") continue;
    const own = e.newsweekOncology2026, overlay = newsweekOncology2026Ranks[e.id]?.rank;
    if (own !== undefined && overlay !== undefined && own !== overlay) throw new Error(`Newsweek 2026 rank for ${e.id}: the record says ${own}, newsweek-oncology-2026.ts says ${overlay}`);
    const rank = overlay ?? own;
    if (rank === undefined) continue;
    const prior = byRank.get(rank);
    if (prior) throw new Error(`Newsweek 2026 oncology rank ${rank} is given to both ${prior} and ${e.id}`);
    byRank.set(rank, e.id);
  }
  const ids = new Set(RAW_INPUTS_DEDUPED.map((e) => e.id));
  const missing = Object.keys(newsweekOncology2026Ranks).filter((id) => !ids.has(id));
  if (missing.length) throw new Error(`newsweek-oncology-2026.ts names records that do not exist: ${missing.join(", ")}`);
  return [...byRank.entries()].sort((a, b) => a[0] - b[0]).map(([, id]) => id);
})();
function withNewsweekRank<T extends EntityInput>(e: T): T {
  if (e.id === "newsweek-hospitals") return { ...e, institutions: [...(e.institutions ?? []), ...NEWSWEEK_RANKED.filter((id) => !(e.institutions ?? []).includes(id))] };
  const r = newsweekOncology2026Ranks[e.id];
  if (!r || e.kind !== "institution") return e;
  const links = e.links ?? [];
  const link = { label: `Newsweek World's Best Specialized Hospitals 2026: Oncology, rank ${r.rank} (${r.listed}, ${r.city})`, url: NEWSWEEK_ONCOLOGY_2026 };
  return { ...e, newsweekOncology2026: r.rank, links: links.some((l) => l.url === link.url) ? links : [...links, link] };
}

// Some registry numbers describe more than one graph record. Only a unique match can
// identify a graph trial from a publication's ClinicalTrials.gov accession.
const trialByRegistration = new Map<string, string | null>();
for (const record of RAW_INPUTS_DEDUPED) {
  if (record.kind === "trial" && record.nct) {
    trialByRegistration.set(record.nct, trialByRegistration.has(record.nct) ? null : record.id);
  }
}

const RECORDS: EntityInput[] = RAW_INPUTS_DEDUPED.map((base) => {
  // Spike supplements (src/data/spikes/index.ts): partial records a cancer deep dive attaches to targets, readouts,
  // drugs and papers other files own; arrays append, scalars fill gaps. Applied before everything else.
  // Cancer deep-dive patches (mergeSpikeInto) reach every cancer record, whichever file holds it: cancers.ts, the NCI rare
  // and paediatric lists in src/data/spikes/, the subtype waves. Supplements (partial records onto targets, readouts,
  // drugs and papers other files own) come next; arrays append, scalars fill gaps.
  // Merge supplements (src/data/merged-records.ts): what a record retired as a duplicate carried and its survivor did
  // not. Applied on the same terms as a spike supplement, so retiring an id loses no relation.
  const withProstateReading = applyProstateReading(base.kind === "cancer" ? mergeSpikeInto(base) : base);
  const supplemented = applyMergeSupplements(applySpikeSupplements(withProstateReading));
  // A full-text review can correct claims inherited from a supplement.
  const raw = withNewsweekRank(withCensusFillBacklinks(applyFulltextReview(supplemented)));
  // Paper pages written for DOIs a record cites in its external links by scripts/fetch-cited-papers.ts (wave 7): the
  // citing record, whatever its kind, gains the paper in `keyPapers`. Applied first so the kind-specific steps below see it.
  const cited = [...(linksPool708[raw.id] ?? []), ...(linksPool697[raw.id] ?? []), ...(linksPool687[raw.id] ?? []), ...(linksPool595[raw.id] ?? []), ...(linksPool584[raw.id] ?? []), ...(linksPool591[raw.id] ?? []), ...(linksPool607[raw.id] ?? []), ...(citedPaperLinksWave7[raw.id] ?? []), ...(wave11BreastBackfillKeyPapers[raw.id] ?? [])];
  let e: EntityInput = cited.length ? { ...raw, keyPapers: [...(raw.keyPapers ?? []), ...cited.filter((id) => !(raw.keyPapers ?? []).includes(id))] } : raw;
  const subjectArticles = articlesBySubject.get(e.id);
  if (subjectArticles) e = { ...e, subjectArticles: [...(e.subjectArticles ?? []), ...subjectArticles] };
  const prs = PROTOCOLS_BY_RECORD[e.id];
  if (prs) e = { ...e, related: [...(e.related ?? []), ...prs.filter((id) => !(e.related ?? []).includes(id))] };
  // Patient education links (src/data/patient-education-links-2026-11.ts): NCCN Guidelines for Patients, NCI PDQ patient
  // summaries and ONS/NCODA patient education sheets, appended to the record's own links; an address it holds is not repeated.
  const edu = patientEducationLinks[e.id];
  if (edu) { const have = new Set((e.links ?? []).map((l) => l.url)); e = { ...e, links: [...(e.links ?? []), ...edu.filter((l) => !have.has(l.url))] }; }
  // Supportive care medicines (src/data/supportive-drugs.ts): the flag that keeps antiemetics, growth factors, bone agents,
  // antidotes and opioids out of treatment counts and rankings, and renders the "Supportive care" pill.
  if (e.kind === "drug" && SUPPORTIVE_DRUGS[e.id]) e = { ...e, supportive: true };
  // Accelerated approvals (scripts/fetch-accelerated.ts, src/data/accelerated-approvals.ts): every indication the FDA's
  // four tables give the product becomes typed regulatoryEvents, the grant and the conversion or withdrawal that closed
  // it, keyed to each other by the agency's indication text. A hand-written event on the same date and type wins.
  if (e.kind === "drug" && ACCELERATED_APPROVALS[e.id]) {
    e = { ...e, regulatoryEvents: mergeAcceleratedEvents(e.regulatoryEvents ?? [], ACCELERATED_APPROVALS[e.id], ACCELERATED_READ_ON) as DrugInput["regulatoryEvents"] };
  }
  // FDA oncology approval notifications since 2020 (scripts/build-fda-oce-events.ts, src/data/fda-oce-events.ts): each
  // becomes a dated United States event on the product it names, unless the record already dates that approval itself
  // (a United States approval, accelerated approval, conversion or label change within seven days; sixteen when the
  // record gives only a month). Hand-written and accelerated-table events win.
  if (e.kind === "drug" && FDA_OCE_EVENTS[e.id]) {
    const own = e.regulatoryEvents ?? [];
    const dated = (d: string) => Date.parse(/^\d{4}-\d{2}$/.test(d) ? `${d}-15` : d.slice(0, 10));
    const covered = (date: string) => own.some((ev) => /^(US|USA|United States|FDA)$/i.test(ev.region) && ["approval", "accelerated-approval", "conversion", "label-change"].includes(ev.type) && Math.abs(dated(ev.date) - dated(date)) <= (/^\d{4}-\d{2}$/.test(ev.date) ? 16 : 7) * 86_400_000);
    const add = FDA_OCE_EVENTS[e.id].filter((ev) => !covered(ev.date));
    if (add.length) e = { ...e, regulatoryEvents: [...own, ...add].sort((a, b) => a.date.localeCompare(b.date)) as DrugInput["regulatoryEvents"] };
  }
  // FDA companion diagnostic rows a readout did not carry (src/data/cdx-fda-rows.ts), appended after its own; a row it
  // already holds for the same device, PMA number and drugs is not repeated.
  if (e.kind === "biomarker" && CDX_FDA_ROWS[e.id]) {
    const own = e.companionDiagnostics ?? [];
    const key = (c: { device: string; pma?: string; drugs?: string[] }) => `${c.device.toLowerCase()}|${c.pma ?? ""}|${[...(c.drugs ?? [])].sort().join(",")}`;
    const have = new Set(own.map(key));
    e = { ...e, companionDiagnostics: [...own, ...CDX_FDA_ROWS[e.id].filter((c) => !have.has(key(c)))] };
  }
  // Immune members of the checkpoint map (src/data/checkpoint-map.ts) carry the immune-checkpoint role, whichever file owns the record.
  if (e.kind === "target" && IMMUNE_CHECKPOINT_TARGET_IDS.has(e.id) && !(e.role ?? []).includes("immune-checkpoint")) e = { ...e, role: [...(e.role ?? []), "immune-checkpoint"] };
  if (e.kind === "term") return { ...e, category: canonicalTermCategory(e.id, e.category) };
  // Biomarker readouts hang off a parent target and off the drugs whose current label thresholds name them; the
  // reverse links are written here so a target page lists its readouts and a drug page its required readouts in
  // `related`, and no readout is an orphan reachable only by search.
  if (e.kind === "target") {
    // Specificity and distribution (scripts/fetch-target-specificity.ts, src/data/target-specificity.ts): filled where the record carries none of its own.
    // First-description year (scripts/fetch-first-described.ts, src/data/target-first-described.ts): the earliest
    // sequence paper UniProt cites for the protein, never the earliest paper OnCo holds. A hand-written year wins.
    const fd = TARGET_FIRST_DESCRIBED[e.id];
    if (fd && e.firstDescribed === undefined) e = { ...e, firstDescribed: fd.year, firstDescribedBasis: "sequence", firstDescribedNote: fd.note, firstDescribedSource: firstDescribedSource(fd) };
    const sp = targetSpecificity[e.id];
    if (sp && !e.specificity && !e.distribution) e = { ...e, ...(sp.specificity ? { specificity: sp.specificity } : {}), distribution: sp.distribution, ...(sp.tumourAgnostic ? { tumourAgnostic: true } : {}), specificityNote: sp.specificityNote, specificitySources: sp.specificitySources };
    if (READOUTS_BY_TARGET[e.id]) return { ...e, related: [...(e.related ?? []), ...READOUTS_BY_TARGET[e.id].filter((id) => !(e.related ?? []).includes(id))] };
    return e;
  }
  if (e.kind === "drug" && READOUTS_BY_DRUG[e.id]) e = { ...e, related: [...(e.related ?? []), ...READOUTS_BY_DRUG[e.id].filter((id) => !(e.related ?? []).includes(id))] };
  if (e.kind === "cancer" && !e.parent && (cancerParents[e.id] ?? cancerParentsWave2Map[e.id])) return { ...e, parent: cancerParents[e.id] ?? cancerParentsWave2Map[e.id] };
  if (e.kind === "paper") {
    const indexed = paperIndex.get(e.id);
    const doi = e.doi?.trim().toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//, "");
    const sameIdentity = e.pmid ? e.pmid === indexed?.pmid : Boolean(doi && doi === indexed?.doi);
    const doiConflict = doi && indexed?.doi && doi !== indexed.doi;
    if (indexed && sameIdentity && !doiConflict) {
      const trials = new Set(e.trials);
      for (const registration of indexed.registrations) {
        const trial = trialByRegistration.get(registration);
        if (trial) trials.add(trial);
      }
      const reviewed = articleReviewedFindings[indexed.pmid];
      e = {
        ...e, trials: [...trials], pubmedIndex: indexed,
        paperType: reviewed?.paperType ?? e.paperType,
        analysisTiming: e.analysisTiming ?? paperAnalysisTiming[indexed.pmid],
        findings: [...new Set([...(e.findings ?? []), ...(reviewed?.findings ?? [])])],
        caveats: [...new Set([...(e.caveats ?? []), ...(reviewed?.caveats ?? [])])],
      };
    }
    // A curated PubMed id, or one the index verified above, keys the article's reviewed results.
    const resultsPmid = e.pmid ?? e.pubmedIndex?.pmid;
    if (resultsPmid && paperResults[resultsPmid] && !e.reportedResults) e = { ...e, reportedResults: paperResults[resultsPmid] };
    // Which version of the text was read, where the record itself does not say.
    if (resultsPmid && !e.reading && paperReadings[resultsPmid]) e = { ...e, reading: paperReadings[resultsPmid] };
  }
  if (e.kind === "trial") {
    let t = e;
    // A curated report identifies both the trial and its registration (I-SPY 2 and 2.2 share an NCT).
    const publications = publicationSources.get(t.id);
    if (publications && publications.nct === t.nct) {
      const links = [...(t.links ?? [])];
      for (const report of publications.reports) {
        const url = `https://pubmed.ncbi.nlm.nih.gov/${report.pmid}/`;
        if (!links.some(link => link.url.replace(/\/$/, "") === url.slice(0, -1)
          || (report.doi && link.url.toLowerCase().endsWith(report.doi.toLowerCase())))) {
          links.push({ label: report.title, url });
        }
      }
      t = { ...t, links };
    }
    // Arms read from the registry for trials whose record held none a paper's groups could name (./trial-registry-arms.ts).
    if (TRIAL_REGISTRY_ARMS[t.id]) t = { ...t, arms: withRegistryArms(t.id, t.arms) };
    // Key papers found for trials by scripts/fetch-trial-papers.ts (wave 1), kept in one file rather than edited into every trial file.
    if (["aphinity", "ascent", "echelon-2"].includes(t.id)) {
      t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...papersPool637.filter(p => p.trials?.includes(t.id)).map(p => p.id)] };
    }
    if (t.id === "idea-collaboration") t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...wave11cPapers.filter(p => p.trials?.includes(t.id)).map(p => p.id)] };
    if (t.id === "penelope-b" || t.id === "nct05079230") {
      t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...papersPool513.filter(p => p.trials?.includes(t.id)).map(p => p.id)] };
    }
    const linked681 = papersPool681.filter(p => p.trials?.includes(t.id) && !t.keyPapers?.includes(p.id));
    if (linked681.length) t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...linked681.map(p => p.id)] };
    const linked675 = papersPool675.filter(p => p.trials?.includes(t.id) && !t.keyPapers?.includes(p.id));
    if (linked675.length) t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...linked675.map(p => p.id)] };
    const linked678 = papersPool678.filter(p => p.trials?.includes(t.id) && !t.keyPapers?.includes(p.id));
    if (linked678.length) t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...linked678.map(p => p.id)] };
    const linked679 = papersPool679.filter(p => p.trials?.includes(t.id) && !t.keyPapers?.includes(p.id));
    if (linked679.length) t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...linked679.map(p => p.id)] };
    const linked680 = papersPool680.filter(p => p.trials?.includes(t.id) && !t.keyPapers?.includes(p.id));
    if (linked680.length) t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...linked680.map(p => p.id)] };
    const linked693 = papersPool693.filter(p => p.trials?.includes(t.id) && !t.keyPapers?.includes(p.id));
    if (linked693.length) t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...linked693.map(p => p.id)] };
    if (trialKeyPapersWave1[t.id]) t = { ...t, keyPapers: [...(t.keyPapers ?? []), ...trialKeyPapersWave1[t.id].filter((id) => !(t.keyPapers ?? []).includes(id))] };
    // Sponsors verified through the ClinicalTrials.gov lead-sponsor field by scripts/fetch-company-drugs.ts (wave 6).
    if (trialCompaniesWave6[t.id]) t = { ...t, companies: [...(t.companies ?? []), ...trialCompaniesWave6[t.id].filter((id) => !(t.companies ?? []).includes(id))] };
    // Cooperative groups and public trial sponsors (src/data/companies-cooperative-groups.ts): the group record that lists the trial.
    if (cooperativeGroupTrialCompanies[t.id]) t = { ...t, companies: [...(t.companies ?? []), ...cooperativeGroupTrialCompanies[t.id].filter((id) => !(t.companies ?? []).includes(id))] };
    // Drugs and technologies the registry's intervention list names, found by scripts/fetch-entity-trials.ts (wave 5) for
    // records that had no trial; the trial record itself stays as written.
    const ent = entityTrialLinksWave5[t.id];
    if (ent) t = { ...t, drugs: [...(t.drugs ?? []), ...(ent.drugs ?? []).filter((id) => !(t.drugs ?? []).includes(id))], technologies: [...(t.technologies ?? []), ...(ent.technologies ?? []).filter((id) => !(t.technologies ?? []).includes(id))] };
    // Outcomes copied from the ClinicalTrials.gov results section by scripts/fetch-registry-outcomes.ts (wave 7), for
    // trials that carry none of their own; the ingested summary's "no results" sentence is replaced. On a hand-written
    // trial the editor's enrolment, year reported and asOf stand; only the outcomes (and any of those fields it lacks) are added.
    const reg = TRIAL_REGISTRY_OUTCOMES[t.id];
    if (reg && !(t.outcomes?.length)) {
      const posted = reg.yearReported ? ` in ${reg.yearReported}` : "";
      const ingested = t.tags?.includes("ctgov-ingest");
      const merged = ingested ? { ...t, ...reg } : { ...reg, ...t, outcomes: reg.outcomes, asOf: t.asOf > (reg.asOf ?? "") ? t.asOf : reg.asOf ?? t.asOf };
      t = { ...merged, summary: t.summary.replace(/No results (?:have been posted on ClinicalTrials\.gov|are recorded here; the registry entry is the source)\./, `Results were posted on ClinicalTrials.gov${posted}; the figures recorded here are the registry's, not a publication's.`) };
    }
    // Status read from the registry by scripts/fetch-registry-status.ts (wave 7a follow-up): applied only while the trial
    // still carries the status the script saw, with a dated note and, on ingested trials, the matching TL;DR and summary phrase.
    const st = TRIAL_REGISTRY_STATUS[t.id];
    if (st) t = applyRegistryStatus(t, st);
    // Start date from the registry's startDateStruct (scripts/fetch-trial-starts.ts, src/data/trial-start-dates.ts),
    // with the registry's own ACTUAL or ESTIMATED beside it. A date written on the record wins.
    const start = TRIAL_START_DATES[t.id];
    if (start && !t.started) t = { ...t, started: start.started, ...(start.type ? { startedType: start.type } : {}) };
    // What the registry says about joining: dated, hashed, and small enough to render without fetching anything.
    const participation = TRIAL_PARTICIPATION[t.id];
    if (participation?.length) t = { ...t, participation };
    const alternateParticipation = TRIAL_ALTERNATE_PARTICIPATION[t.id];
    if (alternateParticipation?.length) t = { ...t, alternateParticipation };
    return t;
  }
  // Trials found for drugs and technologies that had none by scripts/fetch-entity-trials.ts (wave 5): the record's own `trials` array.
  if ((e.kind === "drug" || e.kind === "technology") && entityTrialsWave5[e.id]) return { ...e, trials: [...(e.trials ?? []), ...entityTrialsWave5[e.id].filter((id) => !(e.trials ?? []).includes(id))] };
  // Each test in src/data/readout-test-records.ts, listed by the company its own record credits (READOUT_TESTS_BY_COMPANY).
  if (e.kind === "company" && READOUT_TESTS_BY_COMPANY[e.id]) e = { ...e, drugs: [...(e.drugs ?? []), ...READOUT_TESTS_BY_COMPANY[e.id].filter((id) => !(e.drugs ?? []).includes(id))] };
  // Drugs found for companies through the ClinicalTrials.gov lead-sponsor field by scripts/fetch-company-drugs.ts (wave 6).
  // and the pipeline products added for companies whose pages showed none (gap audit class 5, src/data/company-pipeline-gap.ts).
  if (e.kind === "company" && (companyDrugsWave6[e.id] || companyPipelineGapCompanyDrugs[e.id])) {
    const extra = [...(companyDrugsWave6[e.id] ?? []), ...(companyPipelineGapCompanyDrugs[e.id] ?? [])];
    return { ...e, drugs: [...(e.drugs ?? []), ...extra.filter((id, i) => !(e.drugs ?? []).includes(id) && extra.indexOf(id) === i)] };
  }
  // Trials and key papers found for ideas by scripts/fetch-idea-evidence.ts (wave 6).
  if (e.kind === "idea" && ideaLinksWave6[e.id]) {
    const w = ideaLinksWave6[e.id];
    return { ...e, trials: [...(e.trials ?? []), ...w.trials.filter((id) => !(e.trials ?? []).includes(id))], keyPapers: [...(e.keyPapers ?? []), ...w.keyPapers.filter((id) => !(e.keyPapers ?? []).includes(id))] };
  }
  // Papers found for people by scripts/fetch-people-papers.ts (wave 6): the person's own `papers` rows and the paper records behind them.
  if (e.kind === "person" && personPapersWave6[e.id]) {
    const w = personPapersWave6[e.id];
    const have = new Set((e.papers ?? []).map((x) => x.title.toLowerCase()));
    return { ...e, papers: [...(e.papers ?? []), ...w.papers.filter((x) => !have.has(x.title.toLowerCase()))], keyPapers: [...(e.keyPapers ?? []), ...w.keyPapers.filter((id) => !(e.keyPapers ?? []).includes(id))] };
  }
  return e;
});

{
  const missing = unappliedSpikeSupplements();
  if (missing.length) throw new Error(`Spike supplements name records that do not exist: ${missing.join(", ")}`);
  const unpatched = unpatchedSpikeCancers();
  if (unpatched.length) throw new Error(`Spike patches name cancers that do not exist: ${unpatched.join(", ")}`);
  const orphanedMerges = unappliedMergeSupplements();
  if (orphanedMerges.length) throw new Error(`Merge supplements name records that do not exist: ${orphanedMerges.join(", ")}`);
  const orphanedReviews = unappliedFulltextReviews();
  if (orphanedReviews.length) throw new Error(`Full-text reviews name records that do not exist: ${orphanedReviews.join(", ")}`);
  const ids = new Set(RECORDS.map((r) => r.id));
  const strayEdu = Object.keys(patientEducationLinks).filter((id) => !ids.has(id));
  if (strayEdu.length) throw new Error(`Patient education links name records that do not exist: ${strayEdu.join(", ")}`);
}

/**
 * One record per year, generated from everything above it (./years.ts). Last, because it reads every other record;
 * the years themselves carry no relation arrays beyond the previous and next year, so they add nothing to anyone
 * else's backlinks.
 */
/** The reverse of the links records already state, written last so it sees every record (./cross-links-derived.ts). */
const LINKED: EntityInput[] = withDerivedCrossLinks(RECORDS);
export const ALL_INPUTS: EntityInput[] = [...LINKED, ...yearRecords(LINKED)];
