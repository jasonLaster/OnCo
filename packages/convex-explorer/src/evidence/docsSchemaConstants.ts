// Hand-copied from src/lib/kinds.ts, src/lib/paper-result.ts, src/lib/decision-tool-core.ts and src/lib/reasoning/
// (argument-schema.ts, inferences.ts, situation/); evidence.test.tsx checks the copy against those sources.
// The Explorer is isolated from corpus imports, so it cannot import them.

export interface SchemaEnumGroup {
  readonly id: string;
  readonly title: string;
  readonly source: string;
  readonly description: string;
  readonly values: readonly string[];
}

export interface SituationDimensionSpec {
  readonly name: string;
  readonly values: readonly string[];
}

export const ENTITY_ENUMS: readonly SchemaEnumGroup[] = [
  {
    id: "kinds",
    title: "Entity kinds (KINDS)",
    source: "src/lib/kinds.ts",
    description: "Every top-level record in OnCo carries one of these kinds.",
    values: ["cancer","section","technology","target","drug","company","institution","pathway","term","trial","pairing","roadmap","idea","collection","person","bottleneck","paper","journal","biomarker","year","protocol"],
  },
  {
    id: "statuses",
    title: "Lifecycle statuses (STATUSES)",
    source: "src/lib/kinds.ts",
    description: "Shared clinical, regulatory and trial statuses on records.",
    values: ["approved","phase-3","phase-2","phase-1","preclinical","concept","standard-of-care","established","emerging","historic","withdrawn","active","completed","recruiting","positive","negative","mixed","planned"],
  },
  {
    id: "rel-fields",
    title: "Relationship arrays (REL_FIELDS)",
    source: "src/lib/kinds.ts",
    description: "Typed ID arrays shared by every record; backlinks are derived automatically.",
    values: ["related","cancers","sections","technologies","targets","drugs","companies","institutions","pathways","terms","trials","people","bottlenecks","keyPapers","journals","dependsOn"],
  },
  {
    id: "target-roles",
    title: "Target roles (TARGET_ROLES)",
    source: "src/lib/kinds.ts",
    description: "What a gene or protein does in cancer across public catalogues.",
    values: ["drug-target","oncogene-driver","tumour-suppressor","biomarker","fusion-partner","dna-repair","immune-checkpoint","antigen"],
  },
  {
    id: "evidence-tiers",
    title: "Target evidence tiers (EVIDENCE_TIERS)",
    source: "src/lib/kinds.ts",
    description: "Strongest public evidence linking a target to cancer, strongest first.",
    values: ["approved-drug","clinical-evidence","cohort-driver","association-only"],
  },
  {
    id: "target-specificities",
    title: "Target specificities (TARGET_SPECIFICITIES)",
    source: "src/lib/kinds.ts",
    description: "How specific a target is to tumour cells versus normal tissue.",
    values: ["tumour-specific","tumour-associated","lineage-antigen","broadly-expressed","germline-variant","immune-microenvironment"],
  },
  {
    id: "target-distributions",
    title: "Target distributions (TARGET_DISTRIBUTIONS)",
    source: "src/lib/kinds.ts",
    description: "How broadly a target appears across cancer families.",
    values: ["one-type","few-types","many-types","not-established"],
  },
  {
    id: "machine-families",
    title: "Hospital machine families (MACHINE_FAMILIES)",
    source: "src/lib/kinds.ts",
    description: "Equipment categories on technology records.",
    values: ["imaging","endoscopy","radiotherapy","radiotherapy-guidance","particle","ablation","surgical","chemo-supportive","laboratory"],
  },
  {
    id: "protocol-domains",
    title: "Care protocol domains (PROTOCOL_DOMAINS)",
    source: "src/lib/kinds.ts",
    description: "Clinical pathway areas covered by care protocols.",
    values: ["vascular-access","chemotherapy-administration","oral-anticancer-therapy","hazardous-drug-safety","infection-prevention","emergencies","immunotherapy-toxicity","cell-therapy-toxicity","radiotherapy","surgery-perioperative","transfusion","supportive-care","symptom-management","nutrition","palliative","survivorship","screening-diagnostics","paediatric","pharmacy","consent-and-communication","other"],
  },
  {
    id: "protocol-actors",
    title: "Care protocol actors (PROTOCOL_ACTORS)",
    source: "src/lib/kinds.ts",
    description: "Who carries out a care protocol.",
    values: ["nurse","doctor","pharmacist","pharmacy-technician","radiographer","surgical-team","anaesthetist","emergency-team","patient-or-carer","multidisciplinary-team"],
  },
  {
    id: "protocol-places",
    title: "Care protocol settings (PROTOCOL_PLACES)",
    source: "src/lib/kinds.ts",
    description: "Where a care protocol is delivered.",
    values: ["chemotherapy-day-unit","ward","home","emergency-department","acute-oncology-service","telephone-triage","theatre","radiotherapy-department","aseptic-unit","outpatient-clinic","intensive-care","community"],
  },
];

export const POPULATION_ENUMS: readonly SchemaEnumGroup[] = [
  {
    id: "group-bases",
    title: "Group formation bases (GROUP_BASES)",
    source: "src/lib/paper-result.ts",
    description: "How compared arms or subgroups were formed; determines whether a result can test treatment benefit or only association.",
    values: ["assigned-treatment","assigned-strategy","received-treatment","measured-characteristic","observed-outcome","repeated-measurement","single-group"],
  },
  {
    id: "analysis-roles",
    title: "Analysis roles",
    source: "src/lib/paper-result.ts",
    description: "Role the authors gave an analysis, set only when the publication states it.",
    values: ["primary", "co-primary", "secondary", "exploratory", "post-hoc", "interim"],
  },
  {
    id: "analysis-sets",
    title: "Analysis populations (analysisSet)",
    source: "src/lib/paper-result.ts",
    description: "Which participants an analysis counts, when named by the publication.",
    values: ["intention-to-treat", "modified-intention-to-treat", "per-protocol", "as-treated", "safety", "evaluable"],
  },
  {
    id: "subgroup-formed-at",
    title: "Subgroup formation timing (subgroup.formedAt)",
    source: "src/lib/paper-result.ts",
    description: "Whether subgroup membership was fixed before or after randomisation.",
    values: ["before-randomization", "after-randomization"],
  },
  {
    id: "cns-envelopes",
    title: "CNS enrolment envelopes (CNS_ENVELOPES)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "How a cohort protocol bounded brain metastases, from strictest to most permissive.",
    values: ["excluded","treated-stable-only","asymptomatic-allowed","active-allowed","required"],
  },
  {
    id: "analysis-units",
    title: "Observation units (ANALYSIS_UNITS)",
    source: "src/lib/paper-result.ts",
    description: "What one counted observation is (defaults to patients).",
    values: ["patients","studies","stakeholders","tumours","lesions","specimens","animals","cell-lines","cells","clones","variants","peptides","donors","cell-products","genomic-segments","features","regions","spots","tissue-area"],
  },
  {
    id: "spatial-compartments",
    title: "Spatial tissue compartments (SPATIAL_COMPARTMENTS)",
    source: "src/lib/paper-result.ts",
    description: "Pathology or spatial-omics tissue regions measured separately.",
    values: ["tumour","stroma","total-tumour","invasive-margin","cancer-core","cancer-border","stroma-border","stroma-core","whole-image"],
  },
  {
    id: "assessment-readers",
    title: "Assessment readers (ASSESSMENT_READERS)",
    source: "src/lib/paper-result.ts",
    description: "Who scored a pathology or biomarker assessment.",
    values: ["central","local","automated"],
  },
];

export const SITUATION_DIMENSIONS: readonly SituationDimensionSpec[] = [{"name":"receptorStatus","values":["triple-negative","hr-positive-her2-negative","her2-positive"]},{"name":"clinicalStage","values":["I","II","III","IV"]},{"name":"phase","values":["neoadjuvant","post-neoadjuvant","adjuvant-after-primary-surgery","metastatic-first-line","metastatic-later-line","extended-adjuvant","metastatic-maintenance","primary-prevention"]},{"name":"pathologicResponse","values":["pcr","rcb-i","rcb-ii","rcb-iii","residual-class-not-stated"]},{"name":"neoadjuvantImmunotherapy","values":["given","not-given"]},{"name":"neoadjuvantPlatinum","values":["given","not-given"]},{"name":"neoadjuvantAnthracyclineTaxane","values":["given","not-given"]},{"name":"germlineBrca","values":["pathogenic-variant","no-variant"]},{"name":"intrinsicSubtype","values":["basal","non-basal"]},{"name":"residualNodes","values":["ypn0","ypn-positive"]},{"name":"ctdna","values":["detected","not-detected"]},{"name":"adjuvantImmunotherapy","values":["given","not-given"]},{"name":"disease","values":["breast-cancer","melanoma","solid-tumours"]},{"name":"hormoneReceptor","values":["positive","negative"]},{"name":"neoadjuvantHer2Therapy","values":["single","dual","not-given"]},{"name":"adjuvantHer2Therapy","values":["trastuzumab","trastuzumab-pertuzumab","trastuzumab-emtansine","trastuzumab-deruxtecan"]},{"name":"driverAlteration","values":["egfr-sensitizing","alk-rearranged","no-egfr-alk","ros1-rearranged","ret-rearranged","met-exon14-skipping","braf-v600e","kras-g12c","ntrk-fusion","her2-mutant","egfr-exon20-insertion"]},{"name":"pdl1TumourCells","values":["below-1","1-to-49","50-or-more"]},{"name":"nsclcCrt","values":["planning-concurrent","after-concurrent-stable","after-sequential-stable","progressed","suitable","radiotherapy-only","neither"]},{"name":"lungStage","values":["IA","IB","II","IIIA","IIIB","IIA","IIB"]},{"name":"stagingEdition","values":["ajcc-7","ajcc-8"]},{"name":"adjuvantChemotherapy","values":["given","not-given"]},{"name":"axillaryNodes","values":["none","1-3","4-or-more"]},{"name":"ki67","values":["below-20-percent","20-percent-or-more"]},{"name":"histologicGrade","values":["1","2","3"]},{"name":"monarchECohort1Risk","values":["meets","outside"]},{"name":"primarySite","values":["colon","rectum"]},{"name":"stageIIIRiskGroup","values":["t1-3-n1","t4-or-n2"]},{"name":"stageIIRisk","values":["high-risk","low-risk"]},{"name":"mismatchRepair","values":["deficient","proficient"]},{"name":"primarySide","values":["left","right"]},{"name":"rasStatus","values":["wild-type","kras-g12c","other-mutant"]},{"name":"brafStatus","values":["wild-type","v600e","other-mutant"]},{"name":"her2Status","values":["amplified","not-amplified"]},{"name":"priorCrcLines","values":["one","two","three-or-more"]},{"name":"crcMountaineerPrior","values":["meets","outside"]},{"name":"crcRaiseProgression","values":["meets","outside"]},{"name":"crcTripletFitness","values":["meets-tribe2","outside"]},{"name":"priorRafMekEgfr","values":["none","given"]},{"name":"priorKrasG12c","values":["none","given"]},{"name":"crcChemoRefractory","values":["yes","no"]},{"name":"crcSalvage","values":["neither","after-trifluridine-tipiracil","after-regorafenib","after-both"]},{"name":"rectalRapidoRisk","values":["high-on-mri","other"]},{"name":"rectalProdige23","values":["eligible","outside-criteria"]},{"name":"rectalProspect","values":["eligible","outside-criteria"]},{"name":"rectalResponse","values":["complete","near-complete","incomplete"]},{"name":"rectalStageIIIPreop","values":["none","short-course-rt-alone","long-course-crt","tnt"]},{"name":"ageBand","values":["under-70","70-or-older"]},{"name":"baselineNodalStatus","values":["cN0","cN1","cN2-3"]},{"name":"postNeoadjuvantClinicalNodes","values":["ycN0","ycN-positive"]},{"name":"postNeoadjuvantPathNodes","values":["ypN0","ypN-itc","ypN-micro","ypN-macro"]},{"name":"axillaryStagingMethod","values":["slnb-standard","slnb-3plus-dual-tracer","targeted-axillary-dissection","alnd"]},{"name":"breastB51Criteria","values":["meets","outside"]},{"name":"breastSupremoRisk","values":["intermediate","outside"]},{"name":"breastProcedure","values":["planning","conservation","mastectomy"]},{"name":"mastectomyType","values":["nipple-sparing","skin-sparing","total-simple","breast-conserving"]},{"name":"tumourToNippleDistance","values":["up-to-1cm","1-to-2cm","over-2cm","nipple-involved"]},{"name":"nippleMargin","values":["negative","positive","not-assessed"]},{"name":"breastFocality","values":["unifocal","multifocal-multicentric"]},{"name":"contralateralRisk","values":["average","germline-brca-or-high-risk"]},{"name":"conservationWithRt","values":["feasible","unsuitable"]},{"name":"axillaryFinding","values":["clinically-negative","needle-positive","sentinel-micro","sentinel-1-2-macro","sentinel-more-macro"]},{"name":"breastRtOmission","values":["meets-ng101","outside-ng101"]},{"name":"postMastectomyRisk","values":["macro-or-involved-margin","node-negative-t3-t4-clear","low"]},{"name":"wholeBreastRtWithSystemic","values":["planned","not-planned"]},{"name":"breastRtField","values":["whole-breast","partial-breast","regional-nodal","chest-wall-pmrt"]},{"name":"breastRtSchedule","values":["ultra-hypofractionated-5f","moderate-hypofractionated-15f","conventional-25f"]},{"name":"breastReconstruction","values":["none","implant","autologous"]},{"name":"concurrentSystemicRt","values":["none","capecitabine","olaparib","pembrolizumab"]},{"name":"bccRisk","values":["low","high"]},{"name":"bccSubtype","values":["superficial","nodular","other"]},{"name":"bccPresentation","values":["primary","recurrent"]},{"name":"bccSite","values":["face","other-head-neck","elsewhere"]},{"name":"bccExcision","values":["suitable-and-accepted","unsuitable-or-declined"]},{"name":"prostateCpg","values":["1","2","3","4","5"]},{"name":"radicalTreatment","values":["considering","prefer-avoid","not-suitable"]},{"name":"resectability","values":["resectable","borderline","locally-advanced","metastatic"]},{"name":"performanceStatus","values":["0-1","2","3-4"]},{"name":"treatmentFitness","values":["fit","less-fit","not-fit"]},{"name":"obstructiveJaundice","values":["yes","no"]},{"name":"polypSizeBand","values":["le5","6to9","ge10"]},{"name":"polypRiskFactors","values":["none","one-or-more","uncertain"]},{"name":"polypGrowth","values":["first","stable-before-two-years","stable-at-two-years","grew-2mm-in-two-years","reached-10","gone"]},{"name":"polypSymptoms","values":["unexplained-biliary","absent-or-explained"]},{"name":"polypSurgery","values":["fit-and-accepts","fit-undecided","unsuitable-or-declined"]},{"name":"hrdStatus","values":["hrd-positive","hrd-negative"]},{"name":"tumourBrca","values":["mutated","wild-type"]},{"name":"platinumResponse","values":["complete-or-partial","no-evidence-of-disease","stable","progressed"]},{"name":"firstLineBevacizumab","values":["given","not-given"]},{"name":"ovarianGrade","values":["high-grade","low-grade"]},{"name":"ovarianSurgery","values":["upfront-complete","upfront-residual","interval","inoperable"]},{"name":"gallbladderT","values":["tis","t1a","t1b","t2","t3","t4","tx"]},{"name":"cysticDuctMargin","values":["clear","involved","unknown"]},{"name":"gallbladderOperation","values":["after-cholecystectomy","after-definitive-resection"]},{"name":"gallbladderInvasion","values":["present","absent","unknown"]},{"name":"esr1Mutation","values":["mutated","wild-type"]},{"name":"pi3kAktPten","values":["pik3ca-mutated","akt1-or-pten-without-pik3ca","unaltered"]},{"name":"her2LowStatus","values":["her2-low","her2-ultralow","her2-zero"]},{"name":"gallbladderSpill","values":["intact","bag","perforated","unknown"]},{"name":"pdl1Cps","values":["below-10","10-or-more"]},{"name":"checkpointEligibility","values":["eligible","ineligible"]},{"name":"her2Expression","values":["zero","low"]},{"name":"nsclcHistology","values":["non-squamous","squamous"]},{"name":"lorlatinibProgression","values":["progressed","no-progression"]},{"name":"mgmtMethylation","values":["methylated","unmethylated","indeterminate"]},{"name":"gbmAgeGroup","values":["under-65","65-or-older"]},{"name":"gbmSetting","values":["initial","maintenance-without-progression"]},{"name":"cnsMetastasisStatus","values":["none","stable-treated","active-untreated","active-progressing","leptomeningeal"]},{"name":"prostateDiseaseState","values":["mhspc","mcrpc","nmcrpc"]},{"name":"metastaticVolume","values":["high","low"]},{"name":"mhspcPresentation","values":["de-novo","metachronous"]},{"name":"latitudeRisk","values":["high","low"]},{"name":"priorArpi","values":["given","not-given"]},{"name":"priorTaxane","values":["given","not-given"]},{"name":"arpiProgression","values":["within-12-months","after-12-months"]},{"name":"psmaPet","values":["positive","negative"]},{"name":"hrrAlteration","values":["brca1-brca2-atm","other-hrr","none-detected"]},{"name":"platinumFitness","values":["cisplatin","carboplatin-only","neither"]},{"name":"urothelialPathology","values":["t2-n0","t3-4a-or-node-positive","other"]},{"name":"urothelialNac","values":["cisplatin-based","other-platinum","non-platinum","none"]},{"name":"urothelialMargins","values":["negative","microscopic-positive"]},{"name":"adjuvantCisplatin","values":["ineligible-or-declined","omitted-by-clinician","planned"]},{"name":"javelinPdL1","values":["positive","negative"]},{"name":"urothelialFirstLine","values":["gemcitabine-platinum-alone","ev-pembrolizumab","nivolumab-gemcitabine-cisplatin","other"]},{"name":"brafV600","values":["mutant","wild-type"]},{"name":"melanomaNodalPresentation","values":["clinically-detected","sentinel-node-only"]},{"name":"melanomaPrimary","values":["cutaneous","unknown-primary","mucosal","uveal"]},{"name":"imdcRisk","values":["favorable","intermediate","poor"]},{"name":"rccHistology","values":["clear-cell","non-clear-cell"]},{"name":"rccTCellInflamedGep","values":["low","non-low"]},{"name":"rccAngiogenesisSignature","values":["below-median","at-or-above-median"]},{"name":"dlbclLine","values":["first-line","second-line","third-line-or-later"]},{"name":"dlbclIpi","values":["0-1","2","3-5"]},{"name":"dlbclRelapseTiming","values":["primary-refractory","relapse-within-12-months","relapse-after-12-months"]},{"name":"transplantEligibility","values":["eligible","ineligible"]},{"name":"dlbclCellOfOrigin","values":["abc","gcb","unclassified"]},{"name":"priorCarT","values":["given","not-given"]},{"name":"myelomaSetting","values":["newly-diagnosed","relapsed-refractory"]},{"name":"myelomaTransplant","values":["eligible","ineligible","deferred"]},{"name":"myelomaAge","values":["18-70","71-79","80","over-80"]},{"name":"myelomaFrailty","values":["fit-or-intermediate","frail"]},{"name":"priorMyelomaLines","values":["one","two","three","four","five-or-more"]},{"name":"lenalidomideRefractory","values":["yes","no"]},{"name":"myelomaExposure","values":["pi-imid-only","triple-class","triple-class-refractory","other"]},{"name":"lastRegimenRefractory","values":["yes","no"]},{"name":"priorBcma","values":["none","car-t","adc","car-t-and-adc","bispecific-or-other"]},{"name":"gastricHer2","values":["negative","ihc-3","ihc-2-ish-positive","ihc-0-1-fish-positive"]},{"name":"gastricCps","values":["below-1","1-to-4","5-to-9","10-or-more"]},{"name":"cldn182","values":["positive","negative"]},{"name":"hccSetting","values":["unresectable-first-line","high-risk-after-resection","high-risk-after-ablation","tace-eligible","other"]},{"name":"childPugh","values":["a","b7","b8-9","c"]},{"name":"hccVarices","values":["screened-and-managed","unscreened","untreated-high-risk","recent-variceal-bleed"]},{"name":"hccGiBleeding","values":["within-28-days","over-28-days-to-six-months","over-six-to-twelve-months","none-within-year"]},{"name":"menopausalStatus","values":["premenopausal","postmenopausal"]},{"name":"fertilityGoal","values":["ovarian-protection","future-pregnancy","not-applicable"]},{"name":"endometrialHistory","values":["untreated","adjuvant-under-6m","adjuvant-6-to-under-12m","adjuvant-at-least-12m","progression-after-platinum-no-prior-pd-or-vegf","prior-pd-or-vegf","other"]},{"name":"cervicalCps","values":["below-1","1-or-more"]},{"name":"cervicalFigo2014","values":["ib2-iib-node-positive","iii-iva","other"]},{"name":"cervicalFigo2008","values":["ib1-node-positive","ib2-iib","iiib","iva","other"]},{"name":"surveillanceContext","values":["asymptomatic-curative-follow-up","new-symptoms-or-suspicion"]},{"name":"biliaryProgression","values":["gemcis-alone","other-gemcitabine","fluorouracil-without-gemcitabine","other","none"]},{"name":"priorBiliaryLines","values":["one","two","three-or-more"]},{"name":"idh1Mutation","values":["mutant","wild-type"]},{"name":"fgfr2Alteration","values":["fusion-or-rearrangement","other","none"]},{"name":"biliaryHer2","values":["amplified-ihc-3-plus","amplified-ihc-2-plus","other"]},{"name":"priorIdhInhibitor","values":["given","none"]},{"name":"priorSelectiveFgfrInhibitor","values":["given","none"]},{"name":"priorHer2Targeted","values":["given","none"]},{"name":"renalFunction","values":["crcl-60-or-higher","crcl-30-to-59","crcl-under-30"]},{"name":"cardiacFunction","values":["lvef-preserved","lvef-reduced"]},{"name":"baselineNeuropathy","values":["none-or-grade-1","grade-2-or-higher"]},{"name":"priorIld","values":["none","history-of-ild"]},{"name":"specimenSource","values":["tissue","plasma-ctdna-negative-tissue-untested"]},{"name":"pdl1Assay","values":["22c3","28-8","sp142","sp263"]},{"name":"hepaticFunction","values":["adequate","mildly-impaired","moderately-impaired","severely-impaired"]},{"name":"varicesBleedingRisk","values":["screened-and-managed","unscreened","untreated-high-risk-or-recent-bleed"]},{"name":"dpydStatus","values":["normal-metaboliser","intermediate-metaboliser","poor-metaboliser"]},{"name":"ugt1a1Genotype","values":["not-homozygous-28","homozygous-28"]},{"name":"baselineQtc","values":["qtc-480-or-below","qtc-over-480"]},{"name":"hbvStatus","values":["not-infected","hbsag-positive","resolved-anti-hbc-positive","on-antiviral-prophylaxis"]},{"name":"immuneHistory","values":["none","solid-organ-transplant","active-autoimmune-disease"]},{"name":"cyp3a4Comedication","values":["none","strong-inhibitor","strong-inducer","moderate-inhibitor"]},{"name":"hnsccCps","values":["below-1","1-to-9","10-to-19","20-or-more"]},{"name":"hnsccPlatinumStatus","values":["refractory","not-refractory"]},{"name":"hnsccPathway","values":["surgery-based","definitive-radiotherapy"]},{"name":"hnsccCisplatinFitness","values":["eligible","ineligible"]},{"name":"hnsccSmokingRisk","values":["under-10-pack-years","10-or-more-pack-years"]},{"name":"oesophagealHistology","values":["adenocarcinoma","squamous","other"]},{"name":"oesophagealPretreatment","values":["chemoradiation","chemotherapy","none"]},{"name":"oesophagealMargins","values":["r0","involved"]},{"name":"oesophagealPathology","values":["residual","complete-response"]},{"name":"oesophagealCps","values":["below-1","1-to-9","10-or-more"]},{"name":"oesophagealTap","values":["below-5","5-or-more"]},{"name":"cllLine","values":["first-line","relapsed-refractory"]},{"name":"cllFitness","values":["fit-for-chemoimmunotherapy","older-or-comorbid"]},{"name":"cllTp53Status","values":["intact","del17p-or-tp53-mutated"]},{"name":"cllIghvStatus","values":["mutated","unmutated"]},{"name":"cllPriorTargeted","values":["targeted-therapy-naive","btk-inhibitor-exposed","venetoclax-exposed","btk-inhibitor-and-venetoclax-exposed"]},{"name":"amlSetting","values":["newly-diagnosed","first-remission","relapsed-refractory"]},{"name":"amlOrigin","values":["de-novo","high-risk-or-secondary"]},{"name":"flt3Status","values":["itd-positive","tkd-only","wild-type"]},{"name":"kmt2aNpm1Status","values":["kmt2a-rearranged","npm1-mutated","neither"]},{"name":"amlTransplantCandidate","values":["candidate","not-candidate"]},{"name":"sclcTreatmentPoint","values":["initial-local-treatment","after-concurrent-chemoradiotherapy","after-atezolizumab-induction"]},{"name":"sclcPriorLines","values":["one","two-or-more"]},{"name":"folateReceptorAlpha","values":["high","not-high"]},{"name":"ovarianHer2","values":["ihc-3-plus","ihc-2-plus","ihc-1-plus-or-0"]},{"name":"priorParpInhibitor","values":["exposed","naive"]},{"name":"priorBevacizumab","values":["given","not-given"]},{"name":"flSetting","values":["advanced-untreated-needing-treatment","untreated-other","relapsed-after-one-line","relapsed-after-two-or-more-lines"]},{"name":"flRituximab","values":["previously-treated-not-refractory","refractory","not-given"]},{"name":"flPriorChemoimmunotherapy","values":["anti-cd20-and-alkylator","other"]},{"name":"mclLine","values":["first-line","relapsed-refractory"]},{"name":"mclFrontlineGroup","values":["age-18-to-65-transplant-fit","age-65-or-older-without-planned-transplant","other"]},{"name":"mclPriorTargeted","values":["no-btk-or-bcl2-inhibitor","bcl2-inhibitor-only","covalent-btk-inhibitor","covalent-btk-and-bcl2-inhibitors","other-btk-inhibitor"]},{"name":"chlSetting","values":["ghsg-favourable","eortc-favourable","eortc-unfavourable","advanced-untreated","advanced-after-abvd","high-risk-post-asct","relapse-after-asct","relapsed-asct-ineligible","other"]},{"name":"chlAge","values":["under-12","12-14","15","16-17","18-60","61-70","71-75","over-75"]},{"name":"chlPetAfterAbvd","values":["negative","positive","not-assessed"]},{"name":"chlPriorCheckpoint","values":["none","exposed"]},{"name":"chlPriorBv","values":["none","responded","did-not-respond"]},{"name":"thyroidHistology","values":["differentiated","medullary","anaplastic"]},{"name":"thyroidSurgery","values":["total-thyroidectomy","lobectomy"]},{"name":"dtcPathT","values":["t1a-unifocal","t1a-multifocal","t1b","t2","t3","t4"]},{"name":"dtcNodes","values":["n0-or-nx","n1a","n1b"]},{"name":"raiRefractory","values":["refractory","not-refractory"]},{"name":"thyroidPriorTki","values":["none","given"]},{"name":"mtcRetStatus","values":["ret-mutant","no-ret-mutation"]},{"name":"thyroidDiseaseCourse","values":["progressive-or-symptomatic","stable-and-asymptomatic"]},{"name":"netSetting","values":["unresectable-first-line","metastatic-first-line","unresectable-progressive","metastatic-progressive","other"]},{"name":"netPrimary","values":["pancreas","midgut","hindgut","other-gastrointestinal","lung","other-extrapancreatic","unknown-primary"]},{"name":"netGrade","values":["grade-1","grade-2","grade-3","lung-carcinoid","poorly-differentiated"]},{"name":"netKi67","values":["below-10","10-through-20","above-20-through-55","above-55"]},{"name":"netSstr","values":["positive","mixed-or-negative"]},{"name":"netFunctional","values":["functioning","nonfunctioning"]},{"name":"netPriorOctreotide","values":["progressed-on-fixed-dose-octreotide","other"]},{"name":"netCabinetPrior","values":["qualifying-prior-therapy","no-qualifying-prior-therapy"]},{"name":"netPriorPrrt","values":["no-prrt-after-systemic-treatment","no-prrt-no-systemic-treatment","prior-prrt"]},{"name":"mesoSetting","values":["unresectable-first-line","resectable-after-induction","progressing-after-platinum","other"]},{"name":"mesoHistology","values":["epithelioid","non-epithelioid"]},{"name":"mesoSurgicalFitness","values":["fit","unfit"]},{"name":"mesoBevacizumab","values":["eligible","unsuitable"]},{"name":"mesoCheckpointHistory","values":["naive","previously-treated"]},{"name":"allSetting","values":["newly-diagnosed","consolidation","relapsed-refractory"]},{"name":"allLineage","values":["b-cell","t-cell"]},{"name":"allPhStatus","values":["ph-negative","ph-positive"]},{"name":"allMrd","values":["negative","positive"]},{"name":"allAge","values":["under-1","1-to-2","3-to-17","18-to-24","25","26-to-29","30-to-31","32-to-65","66-to-70","over-70"]},{"name":"cyp2d6Comedication","values":["none","weak-inhibitor","moderate-inhibitor","strong-inhibitor"]},{"name":"pregnancyStatus","values":["not-pregnant","pregnant"]},{"name":"primaryReceptorStatus","values":["triple-negative","hr-positive-her2-negative","her2-positive"]},{"name":"metastaticReceptorStatus","values":["triple-negative","hr-positive-her2-negative","her2-positive"]},{"name":"gistGenotype","values":["kit-exon-11","kit-exon-9","pdgfra-d842v","kit-pdgfra-wild-type"]},{"name":"gistSetting","values":["resected-high-risk","after-three-adjuvant-years","advanced-first-line","after-imatinib","after-imatinib-sunitinib","after-imatinib-sunitinib-regorafenib"]},{"name":"gistResistance","values":["exon-17-18-only","exon-13-14-only","other-or-mixed"]},{"name":"cmlSetting","values":["newly-diagnosed","resistant-or-intolerant-after-one","resistant-or-intolerant-after-multiple","considering-discontinuation"]},{"name":"cmlMutation","values":["t315i","v299l","neither"]},{"name":"cmlTfrHistory","values":["euro-ski","euro-ski-and-stim1","insufficient"]},{"name":"cmlMonitoring","values":["available","unavailable"]},{"name":"stsHistology","values":["leiomyosarcoma","liposarcoma","high-grade-myxoid-liposarcoma","synovial-sarcoma","undifferentiated-pleomorphic-sarcoma","malignant-peripheral-nerve-sheath-tumour"]},{"name":"stsSetting","values":["high-risk-limb-trunk","resectable-retroperitoneal","advanced-first-line","advanced-after-chemotherapy","advanced-after-anthracycline-and-another"]},{"name":"stsHla","values":["eligible-a02","ineligible"]},{"name":"stsMageA4","values":["positive","negative"]},{"name":"stsPriorBackbone","values":["anthracycline-or-ifosfamide","neither"]},{"name":"stsAngiogenesisInhibitor","values":["naive","exposed"]},{"name":"mfRisk","values":["low","intermediate-1","intermediate-2","high"]},{"name":"mfPlatelets","values":["below-50","50-to-99","100-or-more"]},{"name":"mfAnaemia","values":["anaemic","not-anaemic"]},{"name":"mfPriorJak","values":["naive","exposed"]},{"name":"pvRisk","values":["low","high"]},{"name":"pvHydroxyurea","values":["naive","responding","resistant-or-intolerant"]},{"name":"pvSpleen","values":["enlarged","not-enlarged"]},{"name":"pvPhlebotomy","values":["dependent","not-dependent"]},{"name":"csccSetting","values":["high-risk-resected-irradiated","resectable-before-surgery","locally-advanced-not-curable","recurrent-or-metastatic","other"]},{"name":"mccSetting","values":["completely-resected","recurrent-locally-advanced","metastatic"]},{"name":"mccPriorSystemic","values":["none","chemotherapy"]},{"name":"npcSetting","values":["locoregionally-advanced-untreated","after-induction-chemoradiotherapy","recurrent-or-metastatic","other"]},{"name":"npcRiskGroup","values":["n2-3-or-t4n1","t3n1","other"]},{"name":"npcPriorSystemic","values":["none","platinum"]},{"name":"npcPriorPd1","values":["none","given"]},{"name":"analExtent","values":["inoperable-local-recurrence","metastatic","operable-local-recurrence"]},{"name":"analPriorPd1","values":["none","given"]},{"name":"analHsilPopulation","values":["hiv-age-35-plus-biopsy-confirmed","outside-anchor"]},{"name":"tgctSetting","values":["stage-i","stage-iia-iib","metastatic-first-line","relapsed","other"]},{"name":"tgctLvi","values":["present","absent"]},{"name":"tgctNodeSize","values":["1-to-3cm","larger"]},{"name":"tgctIgcccg","values":["good","intermediate","poor"]},{"name":"tgctMarkerDecline","values":["favourable","unfavourable"]},{"name":"tgctBleomycin","values":["suitable","unsuitable"]},{"name":"tgctFirstLineResponse","values":["complete-response","other"]},{"name":"anticoagulation","values":["none","prophylactic","therapeutic"]},{"name":"bleedingRisk","values":["standard","high"]},{"name":"boneSarcomaSetting","values":["localised-at-diagnosis","metastatic-at-diagnosis","localised-after-map-and-surgery","high-risk-localised-after-vide","lung-or-pleura-only-after-vide-vai","progressive-metastatic-after-chemotherapy","other"]},{"name":"osteosarcomaResponse","values":["under-10-percent-viable","at-least-10-percent-viable"]},{"name":"osteosarcomaMtpGroup","values":["age-2-to-30-complete-resection","outside-group"]},{"name":"boneSarcomaAge","values":["under-12","12-to-17","adult"]},{"name":"idhgGrade","values":["2","3","4"]},{"name":"idhgPriorTherapy","values":["surgery-only","radiotherapy-or-chemotherapy"]},{"name":"idhgTumourRemaining","values":["residual-or-recurrent","none-visible"]},{"name":"idhgTreatmentNeed","values":["can-wait","needed-now"]},{"name":"idhgRisk","values":["high-risk","lower-risk"]},{"name":"wmSetting","values":["asymptomatic-observation","symptomatic-first-line","relapsed-before-covalent-btk","relapsed-after-covalent-btk"]},{"name":"wmMyd88","values":["l265p","wild-type","other-mutation"]},{"name":"umSetting","values":["primary-localised","metastatic"]},{"name":"umTumourSize","values":["small","medium","large"]},{"name":"umHlaA0201","values":["positive","negative"]},{"name":"umLiverSpread","values":["liver-only","liver-predominant","widespread-outside-liver"]},{"name":"umLiverInvolvement","values":["half-or-less","more-than-half"]},{"name":"umPriorTherapy","values":["untreated","previously-treated"]},{"name":"lungSurgeryStance","values":["considering","decline"]},{"name":"lungFunctionAssessment","values":["normal","reduced","not-tested"]},{"name":"tclSetting","values":["untreated-ptcl","first-consolidation","relapsed-refractory-ptcl","ctcl-after-radiation-only","ctcl-after-one-systemic","ctcl-after-multiple-systemic"]},{"name":"tclCd30","values":["positive","negative"]},{"name":"tclAge","values":["under-18","18-60","61-67","68-80","over-80"]},{"name":"tclTransplant","values":["eligible","ineligible"]},{"name":"tclHistology","values":["ptcl-nos","tfh","alk-negative-alcl","alk-positive-alcl","other"]},{"name":"tclSkinStage","values":["ia","ib-iva","ivb"]},{"name":"tclBexarotene","values":["received","intolerant","neither"]},{"name":"accSetting","values":["resected","advanced-first-line","previously-treated"]},{"name":"accResectionMargin","values":["r0","r1","rx"]},{"name":"accKi67","values":["10-or-less","over-10"]},{"name":"accStage","values":["i-ii","iii"]},{"name":"accPriorPlatinum","values":["given","not-given"]},{"name":"pcnslSetting","values":["untreated","consolidation","relapsed-refractory"]},{"name":"pcnslAge","values":["under-18","18-59","60","61-64","65","66-70","71-75","over-75"]},{"name":"pcnslFitness","values":["transplant-fit","methotrexate-without-transplant","unfit-for-methotrexate"]},{"name":"pcnslInduction","values":["matrix","mtx-ara-c","r-mtx-ara-c","r-mbvp-r-ara-c","mtr-ara-c","r-mpv","mtx-with-or-without-ifosfamide"]},{"name":"pcnslResponse","values":["partial-or-complete","stable","progression"]},{"name":"ksType","values":["hiv-associated","transplant-related","classic","endemic","other-iatrogenic"]},{"name":"ksStage","values":["t0","t1"]},{"name":"ksArt","values":["starting","persisting-or-progressing"]},{"name":"ksExtent","values":["localised","extensive"]},{"name":"ksPriorSystemic","values":["none","given"]},{"name":"ksGraft","values":["kidney","liver","lung","other-organ"]},{"name":"acidReducer","values":["none","ppi","h2","antacid"]},{"name":"pgpComedication","values":["none","inhibitor"]},{"name":"cyp2c8Comedication","values":["none","strong-inhibitor"]},{"name":"cyp1a2Comedication","values":["none","strong-inhibitor"]},{"name":"anc","values":["1500-or-higher","below-1500","below-1000"]},{"name":"platelets","values":["150000-or-higher","below-50000","below-150000"]},{"name":"her2Reflex","values":["ihc-2-pending-ish"]},{"name":"thymicHistology","values":["thymoma","thymic-carcinoma"]},{"name":"thymicSetting","values":["resected-ii-iii","advanced-first-line","after-cisplatin","after-other-platinum","other"]},{"name":"thymicOctreotideScan","values":["positive","negative"]},{"name":"thymicCheckpointHistory","values":["neither","autoimmune-history","transplant"]},{"name":"gtnSetting","values":["low","upper-low","adverse","high","induction","pstt-local","pstt-spread","other"]},{"name":"gtnCourse","values":["untreated","switch-from-mtx","switch-from-act","primary-mtx","escalate","after-ema-co","after-platinum","other"]},{"name":"gtnInterval","values":["short","long"]},{"name":"nmibcRisk","values":["low","intermediate","high","very-high","other"]},{"name":"nmibcBcgStatus","values":["naive","unresponsive-cis","unresponsive-papillary","other"]},{"name":"nmibcSurgery","values":["considering","declined","unfit"]},{"name":"nmibcInstillation","values":["safe","avoid"]},{"name":"cupPattern","values":["workup","axillary","peritoneal","neck","colon","local","midline","nec","net","non-squamous","other-unfavourable","other"]},{"name":"cupCourse","values":["first","controlled","progression","progression-no-alternative","prior-no-alternative","no-alternative","unfit","other"]},{"name":"cupChemotherapy","values":["yes","no"]},{"name":"cupMarker","values":["msi","tmb-high","tmb-study","ntrk","ret","braf","her2","protocol","other"]},{"name":"nblSetting","values":["infant","local","intermediate","high","relapse","other"]},{"name":"nblPhase","values":["induction","consolidation","immunotherapy","after-antibody","other"]},{"name":"nblPostAntibodyResponse","values":["partial-or-better","less"]},{"name":"egctCourse","values":["workup","first","residual","salvage","other"]},{"name":"egctHistology","values":["seminoma","nonseminoma","other"]},{"name":"egctRisk","values":["good","good-local","intermediate","poor"]},{"name":"egctBleomycin","values":["suitable","avoid"]},{"name":"salivarySetting","values":["resectable","high-risk","close","resected-acc","duct","secretory","other-non-acc","acc-lung","acc-progressive","acc-symptoms","other"]},{"name":"salivaryAr","values":["positive","negative"]},{"name":"salivaryHer2","values":["ihc","amplified","both","negative"]},{"name":"salivaryNtrk","values":["fusion","absent"]},{"name":"salivaryPrior","values":["no-alternative","other"]},{"name":"penileHistology","values":["squamous","other"]},{"name":"penileSetting","values":["superficial","invasive-glans","extensive","cn0-low","cn0-intermediate","cn0-high","mobile","bulky-mobile","fixed-or-pelvic","unresectable","metastatic","other"]},{"name":"penilePrior","values":["none","platinum","platinum-and-checkpoint","other"]},{"name":"penileMarker","values":["msi-high-or-dmmr","tmb-high","neither"]},{"name":"vulvarHistology","values":["squamous","other"]},{"name":"vulvarSetting","values":["early-groin-staging","node-positive-after-groin-surgery","locally-advanced-unresectable","recurrent-or-metastatic","other"]},{"name":"vulvarEarlyTumour","values":["unifocal-under-4cm-nodes-clear","other"]},{"name":"vulvarSentinelNode","values":["not-done","negative","micrometastasis","macrometastasis"]},{"name":"vulvarPriorDrugTreatment","values":["none","previous-drug-treatment"]}];

export const RESULT_ENUMS: readonly SchemaEnumGroup[] = [
  {
    id: "paper-result-kinds",
    title: "PaperResult kinds",
    source: "src/lib/paper-result.ts",
    description: "Statistical shapes a quoted paper result can take.",
    values: ["observed-proportion","reported-percentage","model-estimated-proportion","landmark-rate","median-time-to-event","restricted-mean-time","relative-effect","risk-difference","standardised-ratio","comparison-test","interaction-test","continuous-summary","correlation","diagnostic-accuracy","model-discrimination","model-calibration","adverse-event-table","categorical-distribution","dose-response","analytical-detection","qualitative-assay","dose-escalation","score-difference","duration-bound","event-count","incidence-rate","number-needed","feature-importance","differential-expression","pathway-enrichment","relative-change","pharmacokinetics","stated-comparison","effect-modification-claim"],
  },
  {
    id: "time-origins",
    title: "Time origins (TIME_ORIGINS)",
    source: "src/lib/paper-result.ts",
    description: "When the clock started for a time-to-event estimate.",
    values: ["randomization","registration","surgery","start-of-neoadjuvant-therapy","end-of-neoadjuvant-therapy","start-of-adjuvant-therapy","diagnosis","sample-collection","not-stated","start-of-treatment","post-treatment","first-response","first-progression","index-ultrasound","treatment-consent","pet-after-two-cycles","birth","sequencing"],
  },
  {
    id: "interval-scales",
    title: "Interval scales (INTERVAL_SCALES)",
    source: "src/lib/paper-result.ts",
    description: "Scale of printed confidence bounds when it differs from the estimate beside them.",
    values: ["percent","proportion"],
  },
];

export const ENDPOINTS_BY_FAMILY: Readonly<Record<string, readonly string[]>> = {
  "death": [
    "all-cause-mortality",
    "breast-cancer-mortality",
    "cancer-mortality",
    "disease-specific-survival",
    "early-death",
    "other-cause-mortality",
    "overall-survival",
    "prostate-cancer-mortality"
  ],
  "event": [
    "axillary-recurrence",
    "biochemical-or-clinical-failure",
    "breast-cancer-free-interval",
    "cancer-incidence",
    "clinical-progression",
    "cns-recurrence",
    "contralateral-breast-cancer",
    "disease-free-survival",
    "disease-related-treatment-failure",
    "distant-disease-free-survival",
    "distant-metastasis",
    "distant-recurrence-free-survival",
    "event-free-survival",
    "invasive-breast-cancer-recurrence-free-interval",
    "invasive-disease-free-survival",
    "ipsilateral-breast-tumour-recurrence",
    "local-control",
    "local-recurrence",
    "local-regrowth",
    "local-treatment-failure",
    "local-treatment-success",
    "locoregional-recurrence",
    "locoregional-recurrence-free",
    "metastasis-free-survival",
    "nipple-areola-recurrence",
    "port-site-metastasis",
    "progression-free-survival",
    "psa-progression",
    "radiographic-progression-free-survival",
    "recurrence",
    "recurrence-free-survival",
    "second-primary",
    "time-to-first-subsequent-therapy",
    "time-to-progression",
    "time-to-psa-progression",
    "time-to-recurrence",
    "tme-free-survival"
  ],
  "response": [
    "best-overall-response",
    "clinical-benefit",
    "clinical-complete-response",
    "complete-response",
    "complete-response-or-better",
    "ctdna-clearance",
    "ctdna-detection",
    "disease-control",
    "duration-of-response",
    "hcg-normalisation",
    "major-molecular-response",
    "major-pathologic-response",
    "mrd-negative-complete-response",
    "mrd-negativity",
    "objective-response",
    "partial-response",
    "pathologic-complete-response",
    "progressive-disease",
    "psa-response",
    "spleen-volume-response",
    "stable-disease",
    "stringent-complete-response",
    "time-to-response",
    "transfusion-independence",
    "tumour-shrinkage",
    "very-good-partial-response-or-better"
  ],
  "harm": [
    "adverse-event",
    "adverse-event-discontinuation",
    "cardiac-event",
    "dose-reduction",
    "late-normal-tissue-effect",
    "premature-ovarian-insufficiency",
    "reconstruction-complication",
    "treatment-discontinuation"
  ],
  "detection": [
    "breast-cancer-detection",
    "breast-imaging-sensitivity",
    "false-negative-rate",
    "gallbladder-cancer-detection",
    "polyp-growth",
    "polyp-malignancy",
    "polyp-size"
  ],
  "care": [
    "breast-biopsy",
    "cell-product-manufacture",
    "consent-withdrawal",
    "relative-dose-intensity",
    "screening-entry",
    "time-to-treatment",
    "treatment-duration",
    "treatment-received",
    "withdrawal-or-loss-to-follow-up"
  ],
  "function": [
    "cosmetic-outcome",
    "erectile-function",
    "faecal-leakage",
    "live-birth",
    "menstrual-resumption",
    "persistent-symptoms",
    "pregnancy-rate",
    "quality-of-life",
    "urinary-incontinence"
  ],
  "biomarker": [
    "cell-engraftment",
    "cell-persistence",
    "prescreening-biomarker-positivity",
    "time-to-peak-cells",
    "time-to-peak-cytokines"
  ]
};

export const REASONING_ENUMS: readonly SchemaEnumGroup[] = [
  {
    id: "claim-kinds",
    title: "Claim kinds (CLAIM_KINDS)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "What kind of proposition a claim states.",
    values: ["effect","prognosis","rate","safety","absence","practice","translation"],
  },
  {
    id: "inferences",
    title: "Evidence-line inferences (INFERENCES)",
    source: "src/lib/reasoning/inferences.ts",
    description: "Design-level step from a result or quote to a claim.",
    values: ["randomized-comparison","randomized-subgroup","single-arm","observational-comparison","prognostic-association","observational-rate","systematic-review","cross-trial","surrogate","rate-description","guideline","regulatory"],
  },
  {
    id: "gap-keys",
    title: "Non-situation gap keys (GAP_KEYS)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "Dimensions outside the patient Situation on which an evidence line can depart from its claim.",
    values: ["cancer","intervention","comparator","regimen","endpoint","timeOrigin","assay"],
  },
  {
    id: "transfer-kinds",
    title: "Transferability assumption kinds (TRANSFER_KINDS)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "Typed bridges carrying an estimate from one setting or endpoint to another.",
    values: ["effect-homogeneity","baseline-exchangeability","hazard-shape","clock-shift","endpoint-equivalence","constant-effect","modifier-independence","effect-attenuation","mechanism","exposure-equivalence"],
  },
  {
    id: "transfer-scales",
    title: "Transfer scales (TRANSFER_SCALES)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "What scale of the source survives crossing an assumption.",
    values: ["relative-effect","absolute-risk","hazard-shape","null-effect","direction-only"],
  },
  {
    id: "assumption-failures",
    title: "Assumption failure fallbacks (ASSUMPTION_FAILURES)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "What a claim falls back to if a typed assumption is false.",
    values: ["no-effect","smaller-effect","source-does-not-apply","unknown-direction"],
  },
  {
    id: "defeater-kinds",
    title: "Defeater kinds",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "How an objection challenges a claim, result or assumption.",
    values: ["rebutting", "undermining", "undercutting"],
  },
  {
    id: "defeater-statuses",
    title: "Defeater statuses",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "Whether an objection is unanswered, answered or accepted as residual.",
    values: ["open", "resolved", "residual"],
  },
  {
    id: "input-bases",
    title: "Model input bases (INPUT_BASES)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "What a numeric model input rests on.",
    values: ["claim","judgment","unsourced"],
  },
  {
    id: "operator-obligations",
    title: "Composition operator obligations (OPERATOR_OBLIGATIONS)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "Assumptions required by a mathematical composition operator itself.",
    values: ["hazardShape","transitivity","anchorEquivalence","independence"],
  },
  {
    id: "composition-issue-codes",
    title: "Composition issue codes (COMPOSITION_ISSUE_CODES)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "Every check, refusal or note returned when composing an estimate.",
    values: ["missing-claim","missing-result","missing-binding","not-cited","baseline-not-landmark","baseline-group-missing","landmark-mismatch","modifier-not-hazard-ratio","unknown-assumption","unbridged-gap","covariate-double-count","stratum-double-count","treatment-already-given","assumption-source-mismatch","assumption-scale-mismatch","surrogate-to-survival","interaction-unidentified","mechanism-overlap","non-proportional-hazards","time-specific-ratio","hazard-shape-unstated","ci-level-missing","ci-log-asymmetry","invalid-log-estimate","shared-participants"],
  },
  {
    id: "set-aside-tiers",
    title: "Challenge set-aside tiers (SET_ASIDE_TIERS)",
    source: "src/lib/reasoning/argument-schema.ts",
    description: "Why a paper read during a refutation search was set aside.",
    values: ["scoped","indirect","insufficient"],
  },
  {
    id: "tool-tones",
    title: "Decision card tones (ToolTone)",
    source: "src/lib/decision-tool-core.ts",
    description: "Visual tone categories on compiled decision-aid cards.",
    values: ["surgery", "watch", "stop", "discuss", "refer", "info"],
  },
  {
    id: "tool-actions",
    title: "Decision card actions (ToolAction)",
    source: "src/lib/decision-tool-core.ts",
    description: "Clinical intent categories on decision-aid cards.",
    values: ["discharge", "omit-treatment", "operate", "surveil", "systemic", "radiotherapy", "refer", "discuss", "context", "topical", "supportive"],
  },
];
