import type { ProtocolInput } from "@/lib/schema";
import { acuteOncologyTelephoneTriage } from "./acute-oncology-telephone-triage";
import { advanceCarePlanningForAdultsWithCancer } from "./advance-care-planning-for-adults-with-cancer";
import { alloHctGvhdProphylaxis } from "./allo-hct-gvhd-prophylaxis";
import { ambulatoryChemotherapyPumpsAtHome } from "./ambulatory-chemotherapy-pumps-at-home";
import { antiVegfDrugsAroundSurgery } from "./anti-vegf-drugs-around-surgery";
import { antibacterialProphylaxisInNeutropenia } from "./antibacterial-prophylaxis-in-neutropenia";
import { anticancerDrugInteractionReview } from "./anticancer-drug-interaction-review";
import { anticipatoryNauseaAndVomiting } from "./anticipatory-nausea-and-vomiting";
import { anticoagulantsAndAntiplateletsBeforeEndoscopy } from "./anticoagulants-and-antiplatelets-before-endoscopy";
import { antiemeticProphylaxisByEmeticRisk } from "./antiemetic-prophylaxis-by-emetic-risk";
import { antifungalProphylaxisInHaematology } from "./antifungal-prophylaxis-in-haematology";
import { antithromboticInterruptionAroundSurgery } from "./antithrombotic-interruption-around-surgery";
import { asepticCompoundingOfHazardousAnticancerDrugs } from "./aseptic-compounding-of-hazardous-anticancer-drugs";
import { atrialFibrillationAndBleedingOnBtkInhibitors } from "./atrial-fibrillation-and-bleeding-on-btk-inhibitors";
import { bispecificStepUpDosing } from "./bispecific-step-up-dosing";
import { bladderSymptomsAndInfectionAfterIntravesicalTherapy } from "./bladder-symptoms-and-infection-after-intravesical-therapy";
import { bleedingPrecautionsWhenPlateletsAreLow } from "./bleeding-precautions-when-platelets-are-low";
import { bloodCountAndKidneyMonitoringDuringRadioligandTherapy } from "./blood-count-and-kidney-monitoring-during-radioligand-therapy";
import { bloodSamplingFromACentralLine } from "./blood-sampling-from-a-central-line";
import { bodySizeBasedDoseCalculation } from "./body-size-based-dose-calculation";
import { boneHealthOnHormoneTherapy } from "./bone-health-on-hormone-therapy";
import { boneMarrowAspirateAndTrephineBiopsy } from "./bone-marrow-aspirate-and-trephine-biopsy";
import { bowelPreparationForColonoscopy } from "./bowel-preparation-for-colonoscopy";
import { breastCancerFollowUpAfterTreatment } from "./breast-cancer-follow-up-after-treatment";
import { breastRadiotherapyPositioningAndSetup } from "./breast-radiotherapy-positioning-and-setup";
import { breastScreeningAfterChestRadiotherapyAtAYoungAge } from "./breast-screening-after-chest-radiotherapy-at-a-young-age";
import { breathHoldLeftBreastRadiotherapy } from "./breath-hold-left-breast-radiotherapy";
import { breathlessnessAndCoughDuringAnticancerTreatment } from "./breathlessness-and-cough-during-anticancer-treatment";
import { cancerAssociatedVteTreatment } from "./cancer-associated-vte-treatment";
import { cancerRelatedFatigueScreeningAndManagement } from "./cancer-related-fatigue-screening-and-management";
import { capillaryLeakSyndromeOnAnticancerDrugs } from "./capillary-leak-syndrome-on-anticancer-drugs";
import { carTApheresis } from "./car-t-apheresis";
import { carTBridging } from "./car-t-bridging";
import { carTInfectionPrevention } from "./car-t-infection-prevention";
import { carTLymphodepletion } from "./car-t-lymphodepletion";
import { carTReferralAndEligibility } from "./car-t-referral-and-eligibility";
import { carboplatinDoseCalculation } from "./carboplatin-dose-calculation";
import { cardioOncologyRiskAssessmentAndCardiacSurveillance } from "./cardio-oncology-risk-assessment-and-cardiac-surveillance";
import { cardiomyopathySurveillanceAfterChildhoodCancer } from "./cardiomyopathy-surveillance-after-childhood-cancer";
import { careInTheLastDaysOfLife } from "./care-in-the-last-days-of-life";
import { catheterRelatedThrombosisInCancer } from "./catheter-related-thrombosis-in-cancer";
import { centralLineInsertionBundle } from "./central-line-insertion-bundle";
import { centralLineMaintenanceBundle } from "./central-line-maintenance-bundle";
import { centralLineOcclusionManagement } from "./central-line-occlusion-management";
import { centralLineRemoval } from "./central-line-removal";
import { centralVenousCatheterInsertionForAnticancerTherapy } from "./central-venous-catheter-insertion-for-anticancer-therapy";
import { checkpointInhibitorBaselineAndMonitoring } from "./checkpoint-inhibitor-baseline-and-monitoring";
import { chemotherapyExtravasationManagement } from "./chemotherapy-extravasation-management";
import { chemotherapyInducedAnaemiaEsaAndIron } from "./chemotherapy-induced-anaemia-esa-and-iron";
import { chemotherapyInducedPeripheralNeuropathyAssessmentAndPrevention } from "./chemotherapy-induced-peripheral-neuropathy-assessment-and-prevention";
import { chronicPainInCancerSurvivors } from "./chronic-pain-in-cancer-survivors";
import { cognitiveAndMoodEffectsOnLorlatinibAndAvapritinib } from "./cognitive-and-mood-effects-on-lorlatinib-and-avapritinib";
import { colorectalCancerFollowUpAfterCurativeTreatment } from "./colorectal-cancer-follow-up-after-curative-treatment";
import { communityCareOfVascularAccessDevices } from "./community-care-of-vascular-access-devices";
import { consentAndEducationBeforeAnticancerTreatment } from "./consent-and-education-before-anticancer-treatment";
import { constipationInAdultsWithCancer } from "./constipation-in-adults-with-cancer";
import { contrastReactionHistoryAndPremedication } from "./contrast-reaction-history-and-premedication";
import { crsGradingAndManagement } from "./crs-grading-and-management";
import { dentalAssessmentBeforeBoneModifyingAgents } from "./dental-assessment-before-bone-modifying-agents";
import { diagnosticBronchoscopyAndEbusPreparation } from "./diagnostic-bronchoscopy-and-ebus-preparation";
import { dietAlcoholAndWeightDuringCancerTreatment } from "./diet-alcohol-and-weight-during-cancer-treatment";
import { differentiationSyndromeRecognitionAndTreatment } from "./differentiation-syndrome-recognition-and-treatment";
import { dipgRadiotherapyAndReIrradiation } from "./dipg-radiotherapy-and-re-irradiation";
import { distressScreeningAndReferral } from "./distress-screening-and-referral";
import { doseBandingOfAnticancerDrugs } from "./dose-banding-of-anticancer-drugs";
import { dpydTestingBeforeFluoropyrimidines } from "./dpyd-testing-before-fluoropyrimidines";
import { drivingFlyingAndTravelDuringCancerTreatment } from "./driving-flying-and-travel-during-cancer-treatment";
import { drugDesensitisationAfterAnticancerHypersensitivity } from "./drug-desensitisation-after-anticancer-hypersensitivity";
import { dryMouthFromCancerDrugsAndRadionuclideTherapy } from "./dry-mouth-from-cancer-drugs-and-radionuclide-therapy";
import { earlyPalliativeCareReferral } from "./early-palliative-care-referral";
import { egfrInhibitorRashProphylaxis } from "./egfr-inhibitor-rash-prophylaxis";
import { enhancedRecoveryAfterBreastReconstruction } from "./enhanced-recovery-after-breast-reconstruction";
import { enhancedRecoveryAfterColorectalSurgery } from "./enhanced-recovery-after-colorectal-surgery";
import { enhancedRecoveryAfterCytoreductiveSurgeryAndHipec } from "./enhanced-recovery-after-cytoreductive-surgery-and-hipec";
import { enhancedRecoveryAfterGastrectomy } from "./enhanced-recovery-after-gastrectomy";
import { enhancedRecoveryAfterGynaecologicalCancerSurgery } from "./enhanced-recovery-after-gynaecological-cancer-surgery";
import { enhancedRecoveryAfterHeadAndNeckFreeFlapSurgery } from "./enhanced-recovery-after-head-and-neck-free-flap-surgery";
import { enhancedRecoveryAfterLiverSurgery } from "./enhanced-recovery-after-liver-surgery";
import { enhancedRecoveryAfterLungSurgery } from "./enhanced-recovery-after-lung-surgery";
import { enhancedRecoveryAfterOesophagectomy } from "./enhanced-recovery-after-oesophagectomy";
import { enhancedRecoveryAfterPancreatoduodenectomy } from "./enhanced-recovery-after-pancreatoduodenectomy";
import { enhancedRecoveryAfterRadicalCystectomy } from "./enhanced-recovery-after-radical-cystectomy";
import { exerciseDuringAndAfterCancerTreatment } from "./exercise-during-and-after-cancer-treatment";
import { eyeCareWithOcularToxicAntibodyDrugConjugates } from "./eye-care-with-ocular-toxic-antibody-drug-conjugates";
import { factJacieCellularTherapyAccreditationStandards } from "./fact-jacie-cellular-therapy-accreditation-standards";
import { fdgPetCtPreparation } from "./fdg-pet-ct-preparation";
import { febrileNeutropeniaFirstHour } from "./febrile-neutropenia-first-hour";
import { fertilityPreservationBeforeCancerTreatment } from "./fertility-preservation-before-cancer-treatment";
import { fertilityProtectionBeforePelvicRadiotherapy } from "./fertility-protection-before-pelvic-radiotherapy";
import { financialToxicityScreeningAndSupport } from "./financial-toxicity-screening-and-support";
import { fluidRetentionAndEffusionsOnKinaseInhibitors } from "./fluid-retention-and-effusions-on-kinase-inhibitors";
import { foodSafetyAndNeutropenicDiet } from "./food-safety-and-neutropenic-diet";
import { gCsfProphylaxisByFebrileNeutropeniaRisk } from "./g-csf-prophylaxis-by-febrile-neutropenia-risk";
import { gadoliniumContrastKidneyImpairment } from "./gadolinium-contrast-kidney-impairment";
import { geriatricAssessmentBeforeSystemicCancerTherapy } from "./geriatric-assessment-before-systemic-cancer-therapy";
import { handFootSyndromePreventionAndDoseModification } from "./hand-foot-syndrome-prevention-and-dose-modification";
import { handHygieneInCancerCare } from "./hand-hygiene-in-cancer-care";
import { hazardousDrugHandlingInClinicalAreas } from "./hazardous-drug-handling-in-clinical-areas";
import { hctConditioningAndEngraftmentCare } from "./hct-conditioning-and-engraftment-care";
import { hdrBrachytherapyRoomSafetyAndStuckSourceEmergency } from "./hdr-brachytherapy-room-safety-and-stuck-source-emergency";
import { headAndNeckRadiotherapyDentalAssessmentOsteoradionecrosis } from "./head-and-neck-radiotherapy-dental-assessment-osteoradionecrosis";
import { headAndNeckRadiotherapyImmobilisationMask } from "./head-and-neck-radiotherapy-immobilisation-mask";
import { headAndNeckRadiotherapyOralMucositis } from "./head-and-neck-radiotherapy-oral-mucositis";
import { headacheOnAnticancerDrugs } from "./headache-on-anticancer-drugs";
import { hepaticDoseAdjustmentOfAnticancerDrugs } from "./hepatic-dose-adjustment-of-anticancer-drugs";
import { hepaticVenoOcclusiveDiseaseAfterTransplant } from "./hepatic-veno-occlusive-disease-after-transplant";
import { hepatitisBScreeningAndReactivationProphylaxis } from "./hepatitis-b-screening-and-reactivation-prophylaxis";
import { herpesSimplexAndZosterAntiviralProphylaxis } from "./herpes-simplex-and-zoster-antiviral-prophylaxis";
import { hotFlushesOnEndocrineTherapyNonHormonalOptions } from "./hot-flushes-on-endocrine-therapy-non-hormonal-options";
import { hypercalcaemiaOfMalignancy } from "./hypercalcaemia-of-malignancy";
import { hyperglycaemiaOnPi3kAktMtorInhibitors } from "./hyperglycaemia-on-pi3k-akt-mtor-inhibitors";
import { hyperleukocytosisLeukostasis } from "./hyperleukocytosis-leukostasis";
import { hyperphosphataemiaOnFgfrInhibitors } from "./hyperphosphataemia-on-fgfr-inhibitors";
import { hypertensionAndProteinuriaOnVegfPathwayInhibitors } from "./hypertension-and-proteinuria-on-vegf-pathway-inhibitors";
import { hyperviscositySyndromePlasmaExchange } from "./hyperviscosity-syndrome-plasma-exchange";
import { hypomagnesaemiaOnEgfrAntibodies } from "./hypomagnesaemia-on-egfr-antibodies";
import { hyponatraemiaSiadh } from "./hyponatraemia-siadh";
import { hypothyroidismOnTyrosineKinaseInhibitors } from "./hypothyroidism-on-tyrosine-kinase-inhibitors";
import { icahtProlongedCytopenia } from "./icaht-prolonged-cytopenia";
import { icansGradingAndManagement } from "./icans-grading-and-management";
import { iecHsManagement } from "./iec-hs-management";
import { ifosfamideBladderProtectionAndEncephalopathy } from "./ifosfamide-bladder-protection-and-encephalopathy";
import { imageGuidedCoreBiopsyPreparationAndAftercare } from "./image-guided-core-biopsy-preparation-and-aftercare";
import { imageGuidedLungBiopsyPreparationAndAftercare } from "./image-guided-lung-biopsy-preparation-and-aftercare";
import { imageGuidedRadiotherapyDailySetupVerification } from "./image-guided-radiotherapy-daily-setup-verification";
import { implantedPortAccessAndCare } from "./implanted-port-access-and-care";
import { indwellingPleuralCatheterDrainageAtHome } from "./indwelling-pleural-catheter-drainage-at-home";
import { influenzaAntiviralProphylaxisAndEarlyTreatment } from "./influenza-antiviral-prophylaxis-and-early-treatment";
import { infusionReactionManagement } from "./infusion-reaction-management";
import { insomniaInAdultsWithCancer } from "./insomnia-in-adults-with-cancer";
import { interstitialLungDiseaseOnAntibodyDrugConjugatesAndTargetedDrugs } from "./interstitial-lung-disease-on-antibody-drug-conjugates-and-targeted-drugs";
import { intrathecalChemotherapyAndVincaAlkaloidSafety } from "./intrathecal-chemotherapy-and-vinca-alkaloid-safety";
import { iodinatedContrastKidneyAndMetformin } from "./iodinated-contrast-kidney-and-metformin";
import { iraeColitis } from "./irae-colitis";
import { iraeDiabetes } from "./irae-diabetes";
import { iraeHaematological } from "./irae-haematological";
import { iraeHepatitis } from "./irae-hepatitis";
import { iraeHypophysitisAdrenal } from "./irae-hypophysitis-adrenal";
import { iraeMyocarditis } from "./irae-myocarditis";
import { iraeNephritis } from "./irae-nephritis";
import { iraeNeurological } from "./irae-neurological";
import { iraeOcular } from "./irae-ocular";
import { iraePneumonitis } from "./irae-pneumonitis";
import { iraeRechallenge } from "./irae-rechallenge";
import { iraeRheumatological } from "./irae-rheumatological";
import { iraeSkin } from "./irae-skin";
import { iraeSteroidTaperAndPjp } from "./irae-steroid-taper-and-pjp";
import { iraeThyroid } from "./irae-thyroid";
import { irinotecanEarlyCholinergicSyndromeAndLateDiarrhoea } from "./irinotecan-early-cholinergic-syndrome-and-late-diarrhoea";
import { jointAndMusclePainOnAnticancerDrugs } from "./joint-and-muscle-pain-on-anticancer-drugs";
import { leftVentricularDysfunctionOnHer2TargetedDrugs } from "./left-ventricular-dysfunction-on-her2-targeted-drugs";
import { linearAcceleratorQualityAssurance } from "./linear-accelerator-quality-assurance";
import { longTermFollowUpAfterChildhoodCancer } from "./long-term-follow-up-after-childhood-cancer";
import { lowPotassiumAndLowPhosphateOnAnticancerDrugs } from "./low-potassium-and-low-phosphate-on-anticancer-drugs";
import { lutetium177TherapyHomeRadiationSafety } from "./lutetium-177-therapy-home-radiation-safety";
import { lymphoedemaRiskReductionSurveillanceAndTreatment } from "./lymphoedema-risk-reduction-surveillance-and-treatment";
import { malignantAscitesDrainage } from "./malignant-ascites-drainage";
import { malignantBowelObstruction } from "./malignant-bowel-obstruction";
import { malignantPericardialEffusion } from "./malignant-pericardial-effusion";
import { medicinesReconciliationInCancerCare } from "./medicines-reconciliation-in-cancer-care";
import { metastaticSpinalCordCompression } from "./metastatic-spinal-cord-compression";
import { midlineCathetersForAnticancerTherapy } from "./midline-catheters-for-anticancer-therapy";
import { mriSafetyScreeningImplants } from "./mri-safety-screening-implants";
import { nauseaAndVomitingInAdvancedCancer } from "./nausea-and-vomiting-in-advanced-cancer";
import { neratinibDiarrhoeaProphylaxisAndDoseEscalation } from "./neratinib-diarrhoea-prophylaxis-and-dose-escalation";
import { neutropenicEnterocolitis } from "./neutropenic-enterocolitis";
import { neutropenicPrecautionsAndDailyLife } from "./neutropenic-precautions-and-daily-life";
import { nutritionScreeningAndSupportDuringCancerTreatment } from "./nutrition-screening-and-support-during-cancer-treatment";
import { opioidSwitchingAndConversion } from "./opioid-switching-and-conversion";
import { oralAnticancerMedicinesAtHome } from "./oral-anticancer-medicines-at-home";
import { oralMucositisPreventionAndOralCare } from "./oral-mucositis-prevention-and-oral-care";
import { paediatricCentralLineCare } from "./paediatric-central-line-care";
import { paediatricChemotherapyNauseaVomitingPrevention } from "./paediatric-chemotherapy-nausea-vomiting-prevention";
import { paediatricCisplatinHearingProtection } from "./paediatric-cisplatin-hearing-protection";
import { paediatricClostridioidesDifficile } from "./paediatric-clostridioides-difficile";
import { paediatricEndOfLifeCare } from "./paediatric-end-of-life-care";
import { paediatricFertilityPreservation } from "./paediatric-fertility-preservation";
import { paediatricFeverAndNeutropenia } from "./paediatric-fever-and-neutropenia";
import { paediatricIntrathecalChemotherapy } from "./paediatric-intrathecal-chemotherapy";
import { paediatricOralMucositisPrevention } from "./paediatric-oral-mucositis-prevention";
import { paediatricPlateletTransfusionThresholds } from "./paediatric-platelet-transfusion-thresholds";
import { paediatricProceduralPainAndSedation } from "./paediatric-procedural-pain-and-sedation";
import { palliativeSedation } from "./palliative-sedation-for-refractory-suffering";
import { pancreatitisAndRaisedPancreaticEnzymesOnTargetedDrugs } from "./pancreatitis-and-raised-pancreatic-enzymes-on-targeted-drugs";
import { pelvicRadiationDiseaseBowelSymptoms } from "./pelvic-radiation-disease-bowel-symptoms";
import { peripheralCannulaForAnticancerTherapy } from "./peripheral-cannula-for-anticancer-therapy";
import { permanentProstateSeedBrachytherapyHomeRadiationSafety } from "./permanent-prostate-seed-brachytherapy-home-radiation-safety";
import { piccAndTunnelledLineCare } from "./picc-and-tunnelled-line-care";
import { pneumocystisPneumoniaProphylaxis } from "./pneumocystis-pneumonia-prophylaxis";
import { premedicationBeforeReactionProneAnticancerDrugs } from "./premedication-before-reaction-prone-anticancer-drugs";
import { prostateBiopsyRouteAndAntibioticProphylaxis } from "./prostate-biopsy-route-and-antibiotic-prophylaxis";
import { prostateRadiotherapyBladderAndRectalPreparation } from "./prostate-radiotherapy-bladder-and-rectal-preparation";
import { qtProlongationMonitoringOnAnticancerDrugs } from "./qt-prolongation-monitoring-on-anticancer-drugs";
import { questionPromptListsAndConsultationRecordings } from "./question-prompt-lists-and-consultation-recordings";
import { radiationDermatitisSkinCare } from "./radiation-dermatitis-skin-care";
import { radioiodineTherapyHomeRadiationSafety } from "./radioiodine-therapy-home-radiation-safety";
import { radionuclideTherapyPatientReleaseCriteria } from "./radionuclide-therapy-patient-release-criteria";
import { radiotherapyConsent } from "./radiotherapy-consent";
import { radiotherapyDoseFractionationReference } from "./radiotherapy-dose-fractionation-reference";
import { radiotherapyPatientIdentificationAndTimeOut } from "./radiotherapy-patient-identification-and-time-out";
import { radiotherapyPlanningCtSimulation } from "./radiotherapy-planning-ct-simulation";
import { radiotherapyPregnancyAndBreastfeedingEnquiry } from "./radiotherapy-pregnancy-and-breastfeeding-enquiry";
import { radiotherapyRiskAnalysisFmea } from "./radiotherapy-risk-analysis-fmea";
import { radiotherapyWithPacemakerOrDefibrillator } from "./radiotherapy-with-pacemaker-or-defibrillator";
import { raisedIntracranialPressure } from "./raised-intracranial-pressure";
import { raisedLipidsAndWeightGainOnLorlatinibBexaroteneAndElacestrant } from "./raised-lipids-and-weight-gain-on-lorlatinib-bexarotene-and-elacestrant";
import { raisedLiverEnzymesOnTargetedAnticancerDrugs } from "./raised-liver-enzymes-on-targeted-anticancer-drugs";
import { redCellAndPlateletTransfusionThresholds } from "./red-cell-and-platelet-transfusion-thresholds";
import { renalDoseAdjustmentOfAnticancerDrugs } from "./renal-dose-adjustment-of-anticancer-drugs";
import { respectAndDnacprDecisions } from "./respect-and-dnacpr-decisions";
import { respiratoryMotionManagement4dCtAndGating } from "./respiratory-motion-management-4d-ct-and-gating";
import { retinalAndEyeEffectsOnFgfrMekAndAlkInhibitors } from "./retinal-and-eye-effects-on-fgfr-mek-and-alk-inhibitors";
import { routinePreoperativeTests } from "./routine-preoperative-tests";
import { sactAdministrationChecksAtTheChair } from "./sact-administration-checks-at-the-chair";
import { sactPrescribingAndPharmacyVerification } from "./sact-prescribing-and-pharmacy-verification";
import { scalpCoolingDuringChemotherapy } from "./scalp-cooling-during-chemotherapy";
import { secondCancersAfterAnticancerDrugTreatment } from "./second-cancers-after-anticancer-drug-treatment";
import { sentinelNodeTracersAndBlueDyeSafety } from "./sentinel-node-tracers-and-blue-dye-safety";
import { sexAndContraceptionDuringChemotherapy } from "./sex-and-contraception-during-chemotherapy";
import { sexualHealthAssessmentAndInterventions } from "./sexual-health-assessment-and-interventions";
import { skinAndNailCareDuringCancerDrugTreatment } from "./skin-and-nail-care-during-cancer-drug-treatment";
import { smokingCessationAfterACancerDiagnosis } from "./smoking-cessation-after-a-cancer-diagnosis";
import { stemCellMobilisationAndCollection } from "./stem-cell-mobilisation-and-collection";
import { stereotacticRadiosurgeryAndSbrtDeliverySafeguards } from "./stereotactic-radiosurgery-and-sbrt-delivery-safeguards";
import { stomaCareAfterCancerSurgery } from "./stoma-care-after-cancer-surgery";
import { strongOpioidsForCancerPain } from "./strong-opioids-for-cancer-pain";
import { sunProtectionDuringAndAfterCancerTreatment } from "./sun-protection-during-and-after-cancer-treatment";
import { superiorVenaCavaObstruction } from "./superior-vena-cava-obstruction";
import { surgicalDrainCareAtHomeAfterCancerSurgery } from "./surgical-drain-care-at-home-after-cancer-surgery";
import { surgicalSiteInfectionPrevention } from "./surgical-site-infection-prevention";
import { survivorshipCarePlanAndTreatmentSummary } from "./survivorship-care-plan-and-treatment-summary";
import { suspectedCancerUrgentReferralAndFasterDiagnosis } from "./suspected-cancer-urgent-referral-and-faster-diagnosis";
import { suspectedCentralLineInfection } from "./suspected-central-line-infection";
import { syringeDriverContinuousSubcutaneousInfusion } from "./syringe-driver-continuous-subcutaneous-infusion";
import { tasteChangesDuringCancerTreatment } from "./taste-changes-during-cancer-treatment";
import { treatmentInducedDiarrhoeaGradingAndManagement } from "./treatment-induced-diarrhoea-grading-and-management";
import { tumourFlareOnBispecificAntibodiesAndImmunomodulatoryDrugs } from "./tumour-flare-on-bispecific-antibodies-and-immunomodulatory-drugs";
import { tumourLysisSyndrome } from "./tumour-lysis-syndrome";
import { vaccinationAroundCancerTreatment } from "./vaccination-around-cancer-treatment";
import { venoOcclusiveDiseaseOnInotuzumabAndGemtuzumabOzogamicin } from "./veno-occlusive-disease-on-inotuzumab-and-gemtuzumab-ozogamicin";
import { venousAccessDeviceSelectionForAnticancerTherapy } from "./venous-access-device-selection-for-anticancer-therapy";
import { vteProphylaxisAfterCancerSurgery } from "./vte-prophylaxis-after-cancer-surgery";
import { vteRiskAssessmentAndThromboprophylaxisAmbulatory } from "./vte-risk-assessment-and-thromboprophylaxis-ambulatory";

/**
 * Every care protocol, one import per file. Fill agents add their file here; the list is a plain union, so a parallel
 * round resolves by keeping both sides. Rules in docs/PROTOCOLS.md.
 */
export const protocols: ProtocolInput[] = [
  acuteOncologyTelephoneTriage,
  advanceCarePlanningForAdultsWithCancer,
  alloHctGvhdProphylaxis,
  ambulatoryChemotherapyPumpsAtHome,
  antiVegfDrugsAroundSurgery,
  antibacterialProphylaxisInNeutropenia,
  anticancerDrugInteractionReview,
  anticipatoryNauseaAndVomiting,
  anticoagulantsAndAntiplateletsBeforeEndoscopy,
  antiemeticProphylaxisByEmeticRisk,
  antifungalProphylaxisInHaematology,
  antithromboticInterruptionAroundSurgery,
  asepticCompoundingOfHazardousAnticancerDrugs,
  atrialFibrillationAndBleedingOnBtkInhibitors,
  bispecificStepUpDosing,
  bladderSymptomsAndInfectionAfterIntravesicalTherapy,
  bleedingPrecautionsWhenPlateletsAreLow,
  bloodCountAndKidneyMonitoringDuringRadioligandTherapy,
  bloodSamplingFromACentralLine,
  bodySizeBasedDoseCalculation,
  boneHealthOnHormoneTherapy,
  boneMarrowAspirateAndTrephineBiopsy,
  bowelPreparationForColonoscopy,
  breastCancerFollowUpAfterTreatment,
  breastRadiotherapyPositioningAndSetup,
  breastScreeningAfterChestRadiotherapyAtAYoungAge,
  breathHoldLeftBreastRadiotherapy,
  breathlessnessAndCoughDuringAnticancerTreatment,
  cancerAssociatedVteTreatment,
  cancerRelatedFatigueScreeningAndManagement,
  capillaryLeakSyndromeOnAnticancerDrugs,
  carTApheresis,
  carTBridging,
  carTInfectionPrevention,
  carTLymphodepletion,
  carTReferralAndEligibility,
  carboplatinDoseCalculation,
  cardioOncologyRiskAssessmentAndCardiacSurveillance,
  cardiomyopathySurveillanceAfterChildhoodCancer,
  careInTheLastDaysOfLife,
  catheterRelatedThrombosisInCancer,
  centralLineInsertionBundle,
  centralLineMaintenanceBundle,
  centralLineOcclusionManagement,
  centralLineRemoval,
  centralVenousCatheterInsertionForAnticancerTherapy,
  checkpointInhibitorBaselineAndMonitoring,
  chemotherapyExtravasationManagement,
  chemotherapyInducedAnaemiaEsaAndIron,
  chemotherapyInducedPeripheralNeuropathyAssessmentAndPrevention,
  chronicPainInCancerSurvivors,
  cognitiveAndMoodEffectsOnLorlatinibAndAvapritinib,
  colorectalCancerFollowUpAfterCurativeTreatment,
  communityCareOfVascularAccessDevices,
  consentAndEducationBeforeAnticancerTreatment,
  constipationInAdultsWithCancer,
  contrastReactionHistoryAndPremedication,
  crsGradingAndManagement,
  dentalAssessmentBeforeBoneModifyingAgents,
  diagnosticBronchoscopyAndEbusPreparation,
  dietAlcoholAndWeightDuringCancerTreatment,
  differentiationSyndromeRecognitionAndTreatment,
  dipgRadiotherapyAndReIrradiation,
  distressScreeningAndReferral,
  doseBandingOfAnticancerDrugs,
  dpydTestingBeforeFluoropyrimidines,
  drivingFlyingAndTravelDuringCancerTreatment,
  drugDesensitisationAfterAnticancerHypersensitivity,
  dryMouthFromCancerDrugsAndRadionuclideTherapy,
  earlyPalliativeCareReferral,
  egfrInhibitorRashProphylaxis,
  enhancedRecoveryAfterBreastReconstruction,
  enhancedRecoveryAfterColorectalSurgery,
  enhancedRecoveryAfterCytoreductiveSurgeryAndHipec,
  enhancedRecoveryAfterGastrectomy,
  enhancedRecoveryAfterGynaecologicalCancerSurgery,
  enhancedRecoveryAfterHeadAndNeckFreeFlapSurgery,
  enhancedRecoveryAfterLiverSurgery,
  enhancedRecoveryAfterLungSurgery,
  enhancedRecoveryAfterOesophagectomy,
  enhancedRecoveryAfterPancreatoduodenectomy,
  enhancedRecoveryAfterRadicalCystectomy,
  exerciseDuringAndAfterCancerTreatment,
  eyeCareWithOcularToxicAntibodyDrugConjugates,
  factJacieCellularTherapyAccreditationStandards,
  fdgPetCtPreparation,
  febrileNeutropeniaFirstHour,
  fertilityPreservationBeforeCancerTreatment,
  fertilityProtectionBeforePelvicRadiotherapy,
  financialToxicityScreeningAndSupport,
  fluidRetentionAndEffusionsOnKinaseInhibitors,
  foodSafetyAndNeutropenicDiet,
  gCsfProphylaxisByFebrileNeutropeniaRisk,
  gadoliniumContrastKidneyImpairment,
  geriatricAssessmentBeforeSystemicCancerTherapy,
  handFootSyndromePreventionAndDoseModification,
  handHygieneInCancerCare,
  hazardousDrugHandlingInClinicalAreas,
  hctConditioningAndEngraftmentCare,
  hdrBrachytherapyRoomSafetyAndStuckSourceEmergency,
  headacheOnAnticancerDrugs,
  headAndNeckRadiotherapyDentalAssessmentOsteoradionecrosis,
  headAndNeckRadiotherapyImmobilisationMask,
  headAndNeckRadiotherapyOralMucositis,
  hepaticDoseAdjustmentOfAnticancerDrugs,
  hepaticVenoOcclusiveDiseaseAfterTransplant,
  hepatitisBScreeningAndReactivationProphylaxis,
  herpesSimplexAndZosterAntiviralProphylaxis,
  hotFlushesOnEndocrineTherapyNonHormonalOptions,
  hypercalcaemiaOfMalignancy,
  hyperglycaemiaOnPi3kAktMtorInhibitors,
  hyperleukocytosisLeukostasis,
  hyperphosphataemiaOnFgfrInhibitors,
  hypertensionAndProteinuriaOnVegfPathwayInhibitors,
  hyperviscositySyndromePlasmaExchange,
  hypomagnesaemiaOnEgfrAntibodies,
  hyponatraemiaSiadh,
  hypothyroidismOnTyrosineKinaseInhibitors,
  icahtProlongedCytopenia,
  icansGradingAndManagement,
  iecHsManagement,
  ifosfamideBladderProtectionAndEncephalopathy,
  imageGuidedCoreBiopsyPreparationAndAftercare,
  imageGuidedLungBiopsyPreparationAndAftercare,
  imageGuidedRadiotherapyDailySetupVerification,
  implantedPortAccessAndCare,
  indwellingPleuralCatheterDrainageAtHome,
  influenzaAntiviralProphylaxisAndEarlyTreatment,
  infusionReactionManagement,
  insomniaInAdultsWithCancer,
  interstitialLungDiseaseOnAntibodyDrugConjugatesAndTargetedDrugs,
  intrathecalChemotherapyAndVincaAlkaloidSafety,
  iodinatedContrastKidneyAndMetformin,
  iraeColitis,
  iraeDiabetes,
  iraeHaematological,
  iraeHepatitis,
  iraeHypophysitisAdrenal,
  iraeMyocarditis,
  iraeNephritis,
  iraeNeurological,
  iraeOcular,
  iraePneumonitis,
  iraeRechallenge,
  iraeRheumatological,
  iraeSkin,
  iraeSteroidTaperAndPjp,
  iraeThyroid,
  irinotecanEarlyCholinergicSyndromeAndLateDiarrhoea,
  jointAndMusclePainOnAnticancerDrugs,
  leftVentricularDysfunctionOnHer2TargetedDrugs,
  linearAcceleratorQualityAssurance,
  longTermFollowUpAfterChildhoodCancer,
  lowPotassiumAndLowPhosphateOnAnticancerDrugs,
  lutetium177TherapyHomeRadiationSafety,
  lymphoedemaRiskReductionSurveillanceAndTreatment,
  malignantAscitesDrainage,
  malignantBowelObstruction,
  malignantPericardialEffusion,
  medicinesReconciliationInCancerCare,
  metastaticSpinalCordCompression,
  midlineCathetersForAnticancerTherapy,
  mriSafetyScreeningImplants,
  nauseaAndVomitingInAdvancedCancer,
  neratinibDiarrhoeaProphylaxisAndDoseEscalation,
  neutropenicEnterocolitis,
  neutropenicPrecautionsAndDailyLife,
  nutritionScreeningAndSupportDuringCancerTreatment,
  opioidSwitchingAndConversion,
  oralAnticancerMedicinesAtHome,
  oralMucositisPreventionAndOralCare,
  paediatricCentralLineCare,
  paediatricChemotherapyNauseaVomitingPrevention,
  paediatricCisplatinHearingProtection,
  paediatricClostridioidesDifficile,
  paediatricEndOfLifeCare,
  paediatricFertilityPreservation,
  paediatricFeverAndNeutropenia,
  paediatricIntrathecalChemotherapy,
  paediatricOralMucositisPrevention,
  paediatricPlateletTransfusionThresholds,
  paediatricProceduralPainAndSedation,
  palliativeSedation,
  pancreatitisAndRaisedPancreaticEnzymesOnTargetedDrugs,
  pelvicRadiationDiseaseBowelSymptoms,
  peripheralCannulaForAnticancerTherapy,
  permanentProstateSeedBrachytherapyHomeRadiationSafety,
  piccAndTunnelledLineCare,
  pneumocystisPneumoniaProphylaxis,
  premedicationBeforeReactionProneAnticancerDrugs,
  prostateBiopsyRouteAndAntibioticProphylaxis,
  prostateRadiotherapyBladderAndRectalPreparation,
  qtProlongationMonitoringOnAnticancerDrugs,
  questionPromptListsAndConsultationRecordings,
  radiationDermatitisSkinCare,
  radioiodineTherapyHomeRadiationSafety,
  radionuclideTherapyPatientReleaseCriteria,
  radiotherapyConsent,
  radiotherapyDoseFractionationReference,
  radiotherapyPatientIdentificationAndTimeOut,
  radiotherapyPlanningCtSimulation,
  radiotherapyPregnancyAndBreastfeedingEnquiry,
  radiotherapyRiskAnalysisFmea,
  radiotherapyWithPacemakerOrDefibrillator,
  raisedIntracranialPressure,
  raisedLipidsAndWeightGainOnLorlatinibBexaroteneAndElacestrant,
  raisedLiverEnzymesOnTargetedAnticancerDrugs,
  redCellAndPlateletTransfusionThresholds,
  renalDoseAdjustmentOfAnticancerDrugs,
  respectAndDnacprDecisions,
  respiratoryMotionManagement4dCtAndGating,
  retinalAndEyeEffectsOnFgfrMekAndAlkInhibitors,
  routinePreoperativeTests,
  sactAdministrationChecksAtTheChair,
  sactPrescribingAndPharmacyVerification,
  scalpCoolingDuringChemotherapy,
  secondCancersAfterAnticancerDrugTreatment,
  sentinelNodeTracersAndBlueDyeSafety,
  sexAndContraceptionDuringChemotherapy,
  sexualHealthAssessmentAndInterventions,
  skinAndNailCareDuringCancerDrugTreatment,
  smokingCessationAfterACancerDiagnosis,
  stemCellMobilisationAndCollection,
  stereotacticRadiosurgeryAndSbrtDeliverySafeguards,
  stomaCareAfterCancerSurgery,
  strongOpioidsForCancerPain,
  sunProtectionDuringAndAfterCancerTreatment,
  superiorVenaCavaObstruction,
  surgicalDrainCareAtHomeAfterCancerSurgery,
  surgicalSiteInfectionPrevention,
  survivorshipCarePlanAndTreatmentSummary,
  suspectedCancerUrgentReferralAndFasterDiagnosis,
  suspectedCentralLineInfection,
  syringeDriverContinuousSubcutaneousInfusion,
  tasteChangesDuringCancerTreatment,
  treatmentInducedDiarrhoeaGradingAndManagement,
  tumourFlareOnBispecificAntibodiesAndImmunomodulatoryDrugs,
  tumourLysisSyndrome,
  vaccinationAroundCancerTreatment,
  venoOcclusiveDiseaseOnInotuzumabAndGemtuzumabOzogamicin,
  venousAccessDeviceSelectionForAnticancerTherapy,
  vteProphylaxisAfterCancerSurgery,
  vteRiskAssessmentAndThromboprophylaxisAmbulatory,
];
