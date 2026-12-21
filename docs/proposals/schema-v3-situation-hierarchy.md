# Situation modules and cancer hierarchy

Wave 4B preserves the flat contract at `99ae95f2a`. Both versions have 375 optional
dimensions plus the required `cancer` slug. Existing callers can still import from
[`reasoning/situation`](../../src/lib/reasoning/situation.ts). No record migration is needed.

## How a field reaches the schema

Each domain module owns literal value tuples alongside their original cancer scopes,
exhaustiveness flags and reservation reasons. [dimensions.ts](../../src/lib/reasoning/situation/dimensions.ts)
projects them into `DIMENSIONS` and `DIMENSION_META`. The explicit `DIMENSION_NAMES`
order keeps schema keys, reports and gap comparisons stable. The metadata object historically
places `gallbladderSpill` before `esr1Mutation`, while the schema places it after
`her2LowStatus`. Both orders are preserved.

[schema.ts](../../src/lib/reasoning/situation/schema.ts) builds the same strict Zod object.
An absent field is unrestricted. A present field takes a nonempty readonly array of its enum values.
A union has one or more branches. [comparison.ts](../../src/lib/reasoning/situation/comparison.ts)
owns scope checks, normalization, containment and gaps. [criteria.ts](../../src/lib/reasoning/situation/criteria.ts)
owns numeric bands and composite rules.

## Cancer hierarchy

[hierarchy.ts](../../src/lib/reasoning/situation/hierarchy.ts) projects only the IDs and direct
parents of `graph().kind("cancer")` so schema consumers need no filesystem access or graph initialization.
The source is [Convex edition 39](../../convex-edition.lock.json). It has 476 cancer IDs, 53 roots,
423 direct links, and a maximum depth of three links. Every parent resolves and there are no cycles.
`CancerId` is the union of keys, and a root has a null entry in `CANCER_PARENTS`.

| Call | Result |
| --- | --- |
| `parentOf("tnbc")` | `"breast-cancer"` |
| `ancestorsOf("lung-adenocarcinoma")` | `["nsclc", "lung-cancer"]` |
| `isSubtypeOf("colon-cancer", "colorectal")` | `true` |
| `isSubtypeOf("tnbc", "tnbc")` | `false` |

An unknown ID or root has no parent (`undefined`) and no ancestors (`[]`). Only strict descent
counts. The edition contains no cancer IDs named `nsclc-nonsquamous`, `colon` or `solid-tumours`.
Values such as `disease: ["solid-tumours"]` remain valid dimension values. No aliases or parent
edges are inferred from a label, stage or biomarker.

Existing calls to `cancerAncestors`, `cancerRelation`, scope checks and comparisons still use
the caller's parent map. Omitting it continues to mean no hierarchy. The argument graph supplies
`cancerParentsFrom(graph().kind("cancer"))`. Module placement never grants new scope.

## Compatibility checks

- [situation.test.ts](../../src/lib/reasoning/situation.test.ts) checks unique ownership and every
  field's array behavior. SHA-256 fingerprints of `JSON.stringify` on the original `DIMENSIONS`,
  `DIMENSION_META` and `z.toJSONSchema(SituationSchema)` pin all key orders, values, metadata and
  schema constraints. Review any changed fingerprint against the old definition before updating it.
- [situation-corpus.test.ts](../../src/lib/reasoning/situation-corpus.test.ts) compares the full
  ID-to-parent projection with the graph. When cancer entities change, refresh the sorted mapping
  from `[entity.id, entity.parent ?? null]` in the new verified edition and rerun both tests.
- At this base, the corpus check covers 76,869 situations with 78,640 branches across claims, bindings,
  decisions, options and composed estimands. It validates each union, checks scope and resolves every
  branch. In 2,419 branches the legacy `cancer` field names a section (`early-detection`, `prevention`,
  `supportive-care`) or a term (`anaemia`, `basket-trial`, `gvhd`). The test checks those six
  entity kinds separately. Closing the slug parser to `CancerId` would break these records.

## Dimension inventory

Of the 52 core fields, 41 apply to all cancers and 11 have explicit scopes across domains.
The other 323 fields belong to a single domain. For example, `phase` is shared, while
`dlbclLine` and `nsclcHistology` keep their existing scopes. To add a field, choose one module,
declare values and scope together and include its key once in the public order.

### [Shared and cross-domain](../../src/lib/reasoning/situation/core.ts) (52)

`clinicalStage`, `phase`, `neoadjuvantImmunotherapy`, `germlineBrca`, `ctdna`, `adjuvantImmunotherapy`,
`disease`, `pdl1TumourCells`, `stagingEdition`, `adjuvantChemotherapy`, `mismatchRepair`, `ageBand`,
`resectability`, `performanceStatus`, `treatmentFitness`, `hrdStatus`, `tumourBrca`, `platinumResponse`,
`pdl1Cps`, `checkpointEligibility`, `cnsMetastasisStatus`, `priorTaxane`, `hrrAlteration`,
`platinumFitness`, `brafV600`, `fertilityGoal`, `idh1Mutation`, `renalFunction`, `cardiacFunction`,
`baselineNeuropathy`, `priorIld`, `specimenSource`, `pdl1Assay`, `hepaticFunction`,
`varicesBleedingRisk`, `dpydStatus`, `ugt1a1Genotype`, `baselineQtc`, `hbvStatus`, `immuneHistory`,
`cyp3a4Comedication`, `cyp2d6Comedication`, `pregnancyStatus`, `anticoagulation`, `bleedingRisk`,
`acidReducer`, `pgpComedication`, `cyp2c8Comedication`, `cyp1a2Comedication`, `anc`, `platelets`,
`her2Reflex`

### [Breast](../../src/lib/reasoning/situation/breast.ts) (41)

`receptorStatus`, `pathologicResponse`, `neoadjuvantPlatinum`, `neoadjuvantAnthracyclineTaxane`,
`intrinsicSubtype`, `residualNodes`, `hormoneReceptor`, `neoadjuvantHer2Therapy`, `adjuvantHer2Therapy`,
`axillaryNodes`, `ki67`, `histologicGrade`, `baselineNodalStatus`, `postNeoadjuvantClinicalNodes`,
`postNeoadjuvantPathNodes`, `axillaryStagingMethod`, `breastB51Criteria`, `breastSupremoRisk`,
`breastProcedure`, `mastectomyType`, `tumourToNippleDistance`, `nippleMargin`, `breastFocality`,
`contralateralRisk`, `conservationWithRt`, `axillaryFinding`, `breastRtOmission`, `postMastectomyRisk`,
`wholeBreastRtWithSystemic`, `breastRtField`, `breastRtSchedule`, `breastReconstruction`,
`concurrentSystemicRt`, `esr1Mutation`, `pi3kAktPten`, `her2LowStatus`, `her2Expression`,
`menopausalStatus`, `surveillanceContext`, `primaryReceptorStatus`, `metastaticReceptorStatus`

### [Thoracic](../../src/lib/reasoning/situation/thoracic.ts) (18)

`driverAlteration`, `nsclcCrt`, `lungStage`, `nsclcHistology`, `lorlatinibProgression`,
`sclcTreatmentPoint`, `sclcPriorLines`, `mesoSetting`, `mesoHistology`, `mesoSurgicalFitness`,
`mesoBevacizumab`, `mesoCheckpointHistory`, `lungSurgeryStance`, `lungFunctionAssessment`,
`thymicHistology`, `thymicSetting`, `thymicOctreotideScan`, `thymicCheckpointHistory`

### [Gastrointestinal](../../src/lib/reasoning/situation/gi.ts) (57)

`primarySite`, `stageIIIRiskGroup`, `stageIIRisk`, `primarySide`, `rasStatus`, `brafStatus`,
`her2Status`, `priorCrcLines`, `crcMountaineerPrior`, `crcRaiseProgression`, `crcTripletFitness`,
`priorRafMekEgfr`, `priorKrasG12c`, `crcChemoRefractory`, `crcSalvage`, `rectalRapidoRisk`,
`rectalProdige23`, `rectalProspect`, `rectalResponse`, `rectalStageIIIPreop`, `obstructiveJaundice`,
`polypSizeBand`, `polypRiskFactors`, `polypGrowth`, `polypSymptoms`, `polypSurgery`, `gallbladderT`,
`cysticDuctMargin`, `gallbladderOperation`, `gallbladderInvasion`, `gallbladderSpill`, `gastricHer2`,
`gastricCps`, `cldn182`, `hccSetting`, `childPugh`, `hccVarices`, `hccGiBleeding`, `biliaryProgression`,
`priorBiliaryLines`, `fgfr2Alteration`, `biliaryHer2`, `priorIdhInhibitor`,
`priorSelectiveFgfrInhibitor`, `priorHer2Targeted`, `oesophagealHistology`, `oesophagealPretreatment`,
`oesophagealMargins`, `oesophagealPathology`, `oesophagealCps`, `oesophagealTap`, `gistGenotype`,
`gistSetting`, `gistResistance`, `analExtent`, `analPriorPd1`, `analHsilPopulation`

### [Genitourinary](../../src/lib/reasoning/situation/gu.ts) (38)

`prostateCpg`, `radicalTreatment`, `prostateDiseaseState`, `metastaticVolume`, `mhspcPresentation`,
`latitudeRisk`, `priorArpi`, `arpiProgression`, `psmaPet`, `urothelialPathology`, `urothelialNac`,
`urothelialMargins`, `adjuvantCisplatin`, `javelinPdL1`, `urothelialFirstLine`, `imdcRisk`,
`rccHistology`, `rccTCellInflamedGep`, `rccAngiogenesisSignature`, `tgctSetting`, `tgctLvi`,
`tgctNodeSize`, `tgctIgcccg`, `tgctMarkerDecline`, `tgctBleomycin`, `tgctFirstLineResponse`, `nmibcRisk`,
`nmibcBcgStatus`, `nmibcSurgery`, `nmibcInstillation`, `egctCourse`, `egctHistology`, `egctRisk`,
`egctBleomycin`, `penileHistology`, `penileSetting`, `penilePrior`, `penileMarker`

### [Gynaecological](../../src/lib/reasoning/situation/gynae.ts) (19)

`firstLineBevacizumab`, `ovarianGrade`, `ovarianSurgery`, `endometrialHistory`, `cervicalCps`,
`cervicalFigo2014`, `cervicalFigo2008`, `folateReceptorAlpha`, `ovarianHer2`, `priorParpInhibitor`,
`priorBevacizumab`, `gtnSetting`, `gtnCourse`, `gtnInterval`, `vulvarHistology`, `vulvarSetting`,
`vulvarEarlyTumour`, `vulvarSentinelNode`, `vulvarPriorDrugTreatment`

### [Haematological](../../src/lib/reasoning/situation/heme.ts) (67)

`dlbclLine`, `dlbclIpi`, `dlbclRelapseTiming`, `transplantEligibility`, `dlbclCellOfOrigin`, `priorCarT`,
`myelomaSetting`, `myelomaTransplant`, `myelomaAge`, `myelomaFrailty`, `priorMyelomaLines`,
`lenalidomideRefractory`, `myelomaExposure`, `lastRegimenRefractory`, `priorBcma`, `cllLine`,
`cllFitness`, `cllTp53Status`, `cllIghvStatus`, `cllPriorTargeted`, `amlSetting`, `amlOrigin`,
`flt3Status`, `kmt2aNpm1Status`, `amlTransplantCandidate`, `flSetting`, `flRituximab`,
`flPriorChemoimmunotherapy`, `mclLine`, `mclFrontlineGroup`, `mclPriorTargeted`, `chlSetting`, `chlAge`,
`chlPetAfterAbvd`, `chlPriorCheckpoint`, `chlPriorBv`, `allSetting`, `allLineage`, `allPhStatus`,
`allMrd`, `allAge`, `cmlSetting`, `cmlMutation`, `cmlTfrHistory`, `cmlMonitoring`, `mfRisk`,
`mfPlatelets`, `mfAnaemia`, `mfPriorJak`, `pvRisk`, `pvHydroxyurea`, `pvSpleen`, `pvPhlebotomy`,
`wmSetting`, `wmMyd88`, `tclSetting`, `tclCd30`, `tclAge`, `tclTransplant`, `tclHistology`,
`tclSkinStage`, `tclBexarotene`, `pcnslSetting`, `pcnslAge`, `pcnslFitness`, `pcnslInduction`,
`pcnslResponse`

### [Skin and melanoma](../../src/lib/reasoning/situation/skin.ts) (16)

`bccRisk`, `bccSubtype`, `bccPresentation`, `bccSite`, `bccExcision`, `melanomaNodalPresentation`,
`melanomaPrimary`, `csccSetting`, `mccSetting`, `mccPriorSystemic`, `umSetting`, `umTumourSize`,
`umHlaA0201`, `umLiverSpread`, `umLiverInvolvement`, `umPriorTherapy`

### [Central nervous system](../../src/lib/reasoning/situation/cns.ts) (8)

`mgmtMethylation`, `gbmAgeGroup`, `gbmSetting`, `idhgGrade`, `idhgPriorTherapy`, `idhgTumourRemaining`,
`idhgTreatmentNeed`, `idhgRisk`

### [Head and neck](../../src/lib/reasoning/situation/head-neck.ts) (14)

`hnsccCps`, `hnsccPlatinumStatus`, `hnsccPathway`, `hnsccCisplatinFitness`, `hnsccSmokingRisk`,
`npcSetting`, `npcRiskGroup`, `npcPriorSystemic`, `npcPriorPd1`, `salivarySetting`, `salivaryAr`,
`salivaryHer2`, `salivaryNtrk`, `salivaryPrior`

### [Endocrine and neuroendocrine](../../src/lib/reasoning/situation/endocrine.ts) (22)

`thyroidHistology`, `thyroidSurgery`, `dtcPathT`, `dtcNodes`, `raiRefractory`, `thyroidPriorTki`,
`mtcRetStatus`, `thyroidDiseaseCourse`, `netSetting`, `netPrimary`, `netGrade`, `netKi67`, `netSstr`,
`netFunctional`, `netPriorOctreotide`, `netCabinetPrior`, `netPriorPrrt`, `accSetting`,
`accResectionMargin`, `accKi67`, `accStage`, `accPriorPlatinum`

### [Sarcoma](../../src/lib/reasoning/situation/sarcoma.ts) (16)

`stsHistology`, `stsSetting`, `stsHla`, `stsMageA4`, `stsPriorBackbone`, `stsAngiogenesisInhibitor`,
`boneSarcomaSetting`, `osteosarcomaResponse`, `osteosarcomaMtpGroup`, `boneSarcomaAge`, `ksType`,
`ksStage`, `ksArt`, `ksExtent`, `ksPriorSystemic`, `ksGraft`

### [Unknown primary and neuroblastoma](../../src/lib/reasoning/situation/other.ts) (7)

`cupPattern`, `cupCourse`, `cupChemotherapy`, `cupMarker`, `nblSetting`, `nblPhase`,
`nblPostAntibodyResponse`
