import { defineTranslationWave } from "@/lib/reasoning/translation-wave";

// Wave 8B: anchored indirect comparisons across GI and GU slices.
// Each claim bridges two randomised comparisons sharing an anchor control;
// failure of effect homogeneity leaves the head-to-head direction unknown.
export const translationWave8bAnchored = defineTranslationWave({
  wave: "translation-wave-8b-anchored-2026-12",
  slices: {
    "metastatic-prostate": [
      {
        id: "w8b-mprost-abi-doc-vs-za-doc-indirect",
        statement: "No randomised trial in the evidence compares adding abiraterone versus adding zoledronic acid to docetaxel head to head. Separate trials against docetaxel alone cannot establish which add-on prolongs overall survival more.",
        situation: {
          cancer: "prostate",
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["abiraterone", "docetaxel"],
        comparator: ["zoledronic-acid", "docetaxel"],
        premises: ["mprost-peace1-os", "p04-gu-stampede-za-on-doc-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Comparing abiraterone plus docetaxel with zoledronic acid plus docetaxel through docetaxel assumes both trials estimate survival effects in comparable populations and over comparable follow-up.",
            from: ["mprost-peace1-os", "p04-gu-stampede-za-on-doc-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "PEACE-1 restricted enrolment to de novo metastatic hormone-sensitive disease on androgen deprivation therapy, whereas the zoledronic acid trial enrolled a broader prostate cancer population on standard care.",
              basis: { claim: "mprost-peace1-os" },
            },
          },
        ],
      },
      {
        id: "w8b-mprost-daro-doc-vs-za-doc-indirect",
        statement: "No randomised trial in the evidence compares adding darolutamide versus adding zoledronic acid to docetaxel head to head. Separate trials against docetaxel alone cannot establish which add-on prolongs overall survival more.",
        situation: {
          cancer: "prostate",
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["darolutamide", "docetaxel"],
        comparator: ["zoledronic-acid", "docetaxel"],
        premises: ["mprost-arasens-os", "p04-gu-stampede-za-on-doc-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Comparing darolutamide plus docetaxel with zoledronic acid plus docetaxel through docetaxel assumes both trials estimate survival effects in comparable populations and over comparable follow-up.",
            from: ["mprost-arasens-os", "p04-gu-stampede-za-on-doc-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ARASENS enrolled men with metastatic hormone-sensitive prostate cancer on androgen deprivation therapy, whereas the zoledronic acid comparison drew from a broader prostate cancer population on standard care.",
              basis: { claim: "mprost-arasens-os" },
            },
          },
        ],
      },
      {
        id: "w8b-mprost-cabazitaxel-vs-olaparib-indirect",
        statement: "No randomised trial in the evidence compares cabazitaxel with olaparib head to head after a prior hormone-pathway drug. Separate trials against switched abiraterone or enzalutamide cannot establish which gives longer overall survival.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mcrpc"],
          priorArpi: ["given"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["cabazitaxel"],
        comparator: ["olaparib"],
        premises: ["mprost-card-os", "mprost-profound-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using switched abiraterone or enzalutamide as a shared anchor assumes the survival effects in CARD and the olaparib trial hold across differing biomarker, prior-taxane, and progression profiles.",
            from: ["mprost-card-os", "mprost-profound-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CARD required prior taxane chemotherapy and rapid progression on a hormone-pathway drug without DNA-repair selection, whereas the olaparib trial selected patients with DNA-repair alterations and had longer control-arm survival.",
              basis: { claim: "mprost-card-os" },
            },
          },
        ],
      },
      {
        id: "w8b-mprost-olaparib-vs-pluvicto-indirect",
        statement: "No randomised trial in the evidence compares olaparib with lutetium-177 vipivotide tetraxetan (Pluvicto) head to head after a prior hormone-pathway drug. Separate trials against switched abiraterone or enzalutamide cannot establish which gives longer overall survival.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mcrpc"],
          priorArpi: ["given"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["olaparib"],
        comparator: ["pluvicto"],
        premises: ["mprost-profound-os", "mprost-psmafore-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using switched abiraterone or enzalutamide as a shared anchor assumes the survival effects of olaparib and Pluvicto are comparable despite differences in biomarker selection, prior chemotherapy, and crossover.",
            from: ["mprost-profound-os", "mprost-psmafore-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "PSMAfore enrolled taxane-naive, PSMA-positive patients with substantial crossover affecting intention-to-treat survival, whereas the olaparib trial selected patients with DNA-repair alterations and had shorter control-arm survival.",
              basis: { claim: "mprost-psmafore-os" },
            },
          },
        ],
      },
      {
        id: "w8b-mprost-abemaciclib-abi-vs-niraparib-abi-indirect",
        statement: "No randomised trial in the evidence compares abemaciclib plus abiraterone with niraparib plus abiraterone head to head in metastatic castration-resistant prostate cancer. Separate trials against abiraterone alone cannot establish which better delays radiographic progression or death.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mcrpc"],
        },
        outcome: {
          endpoint: "radiographic-progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["abemaciclib", "abiraterone"],
        comparator: ["niraparib", "abiraterone"],
        premises: ["41167216-rpfs-hr-claim", "magnitude-rpfs-second-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using abiraterone as a shared anchor assumes the radiographic progression-free survival contrasts in CYCLONE-2 and MAGNITUDE apply across differing DNA-repair selection and follow-up.",
            from: ["41167216-rpfs-hr-claim", "magnitude-rpfs-second-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "MAGNITUDE evaluated niraparib in men selected for a DNA-repair alteration, whereas CYCLONE-2 enrolled an unselected population without prior androgen-receptor pathway inhibitors.",
              basis: { claim: "magnitude-rpfs-second-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-mprost-niraparib-abi-vs-olaparib-abi-indirect",
        statement: "No randomised trial in the evidence compares niraparib plus abiraterone with olaparib plus abiraterone head to head in metastatic castration-resistant prostate cancer. Separate trials against abiraterone alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mcrpc"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["niraparib", "abiraterone"],
        comparator: ["olaparib", "abiraterone"],
        premises: ["magnitude-os-second-claim", "37714168-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using abiraterone as a shared anchor assumes the survival contrasts from MAGNITUDE and PROpel are comparable across differing biomarker selection and analysis maturity.",
            from: ["magnitude-os-second-claim", "37714168-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "MAGNITUDE reports an interim survival analysis restricted to men with a DNA-repair alteration, whereas PROpel evaluated first-line patients without biomarker restriction.",
              basis: { claim: "magnitude-os-second-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-mprost-niraparib-abi-vs-enzalutamide-indirect",
        statement: "No randomised trial in the evidence compares niraparib plus abiraterone with enzalutamide head to head in metastatic castration-resistant prostate cancer. Separate trials against abiraterone alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mcrpc"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["niraparib", "abiraterone"],
        comparator: ["enzalutamide"],
        premises: ["magnitude-os-second-claim", "report-real-pro-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using abiraterone as a shared anchor assumes the survival contrasts from MAGNITUDE and REAL-Pro hold across differing age, DNA-repair status, and trial follow-up.",
            from: ["magnitude-os-second-claim", "report-real-pro-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "MAGNITUDE reports an interim analysis restricted to men with a DNA-repair alteration, whereas REAL-Pro compared enzalutamide and abiraterone in older men without biomarker selection.",
              basis: { claim: "report-real-pro-os" },
            },
          },
        ],
      },
      {
        id: "w8b-mprost-olaparib-abi-vs-enzalutamide-indirect",
        statement: "No randomised trial in the evidence compares olaparib plus abiraterone with enzalutamide head to head in metastatic castration-resistant prostate cancer. Separate trials against abiraterone alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mcrpc"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["olaparib", "abiraterone"],
        comparator: ["enzalutamide"],
        premises: ["37714168-os-hr-claim", "report-real-pro-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using abiraterone as a shared anchor assumes the survival contrasts from PROpel and REAL-Pro are comparable across differing patient age, baseline fitness, and follow-up.",
            from: ["37714168-os-hr-claim", "report-real-pro-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "REAL-Pro evaluated older men with metastatic castration-resistant prostate cancer, whereas PROpel enrolled a broader first-line trial population on abiraterone with prednisone or prednisolone.",
              basis: { claim: "report-real-pro-os" },
            },
          },
        ],
      },
      {
        id: "w8b-mprost-apa-abi-vs-ipatasertib-abi-indirect",
        statement: "No randomised trial in the evidence compares adding apalutamide versus adding ipatasertib to abiraterone and prednisone head to head in metastatic castration-resistant prostate cancer. Separate trials against abiraterone and prednisone cannot establish which better delays radiographic progression or death.",
        situation: {
          cancer: "prostate",
          prostateDiseaseState: ["mcrpc"],
        },
        outcome: {
          endpoint: "radiographic-progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["apalutamide", "abiraterone", "prednisone"],
        comparator: ["ipatasertib", "abiraterone", "prednisone"],
        premises: ["p120-acis-rpfs-updated-claim", "36305957-rpfs-pten-tx-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using abiraterone and prednisone as a shared anchor assumes the radiographic progression-free survival contrasts in ACIS and IPATential150 are comparable despite biomarker and prior-treatment differences.",
            from: ["p120-acis-rpfs-updated-claim", "36305957-rpfs-pten-tx-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "IPATential150 restricted this analysis to men with PTEN-loss tumours, whereas ACIS enrolled chemotherapy-naive men without PTEN-loss selection.",
              basis: { claim: "36305957-rpfs-pten-tx-claim" },
            },
          },
        ],
      },
    ],
    "pancreatic-first": [
      {
        id: "w8b-panc-gnp-vs-nimotuzumab-gem-indirect",
        statement: "No randomised trial in the evidence compares gemcitabine plus nab-paclitaxel with nimotuzumab plus gemcitabine head to head in first-line advanced pancreatic cancer. Separate trials against gemcitabine alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["gemcitabine-nab-paclitaxel"],
        comparator: ["nimotuzumab", "gemcitabine"],
        premises: ["panc-mpact-os", "p18-gi-not-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine as a shared anchor assumes the survival effects from MPACT and the nimotuzumab trial hold across differing KRAS status, disease extent, and control-arm outcomes.",
            from: ["panc-mpact-os", "p18-gi-not-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The nimotuzumab trial restricted enrolment to KRAS wild-type disease including locally advanced tumours and had longer control-arm survival than MPACT, which enrolled unselected metastatic disease.",
              basis: { claim: "p18-gi-not-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-panc-elraglusib-gnp-vs-pegph20-gnp-indirect",
        statement: "No randomised trial in the evidence compares adding elraglusib versus adding pegvorhyaluronidase alfa to gemcitabine and nab-paclitaxel head to head in first-line metastatic pancreatic cancer. Separate trials against gemcitabine and nab-paclitaxel alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["elraglusib", "gemcitabine-nab-paclitaxel"],
        comparator: ["pegvorhyaluronidase-alfa", "gemcitabine-nab-paclitaxel"],
        premises: ["p10-gi-act-itt-os-claim", "halo301-supportive-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and nab-paclitaxel as a shared anchor assumes both trials estimate survival effects in comparable populations with similar control-arm prognosis and follow-up.",
            from: ["p10-gi-act-itt-os-claim", "halo301-supportive-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The pegvorhyaluronidase alfa trial restricted enrolment to hyaluronan-high tumours and had substantially longer control-arm median survival than the elraglusib trial.",
              basis: { claim: "halo301-supportive-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-panc-elraglusib-gnp-vs-ascorbate-gnp-indirect",
        statement: "No randomised trial in the evidence compares adding elraglusib versus adding pharmacological ascorbate to gemcitabine and nab-paclitaxel head to head in first-line metastatic pancreatic cancer. Separate trials against gemcitabine and nab-paclitaxel alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["elraglusib", "gemcitabine-nab-paclitaxel"],
        comparator: [
          "gemcitabine-nab-paclitaxel",
          { kind: "strategy", id: "pharmacological-ascorbate" },
        ],
        premises: ["p10-gi-act-itt-os-claim", "p442-asc-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and nab-paclitaxel as a shared anchor assumes both trials estimate survival effects with comparable patient selection, timing origins, and statistical precision.",
            from: ["p10-gi-act-itt-os-claim", "p442-asc-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The Bodeker et al. pharmacological ascorbate trial analysed a very small sample including poorer performance status and measured survival from start of treatment, creating wide uncertainty.",
              basis: { claim: "p442-asc-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-panc-elraglusib-gnp-vs-nalirifox-indirect",
        statement: "No randomised trial in the evidence compares elraglusib plus gemcitabine and nab-paclitaxel with NALIRIFOX head to head in first-line metastatic pancreatic cancer. Separate trials against gemcitabine and nab-paclitaxel alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["elraglusib", "gemcitabine-nab-paclitaxel"],
        comparator: ["nalirifox"],
        premises: ["p10-gi-act-itt-os-claim", "panc-nalirifox-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and nab-paclitaxel as a shared anchor assumes both trials estimate survival effects in comparable populations with similar control-arm outcomes and follow-up.",
            from: ["p10-gi-act-itt-os-claim", "panc-nalirifox-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Control-arm median survival on gemcitabine and nab-paclitaxel was shorter in the elraglusib trial than in the NALIRIFOX trial, pointing to differences in enrolled populations or supportive care.",
              basis: { claim: "p10-gi-act-itt-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-panc-pegph20-gnp-vs-ascorbate-gnp-indirect",
        statement: "No randomised trial in the evidence compares adding pegvorhyaluronidase alfa versus adding pharmacological ascorbate to gemcitabine and nab-paclitaxel head to head in first-line metastatic pancreatic cancer. Separate trials against gemcitabine and nab-paclitaxel alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pegvorhyaluronidase-alfa", "gemcitabine-nab-paclitaxel"],
        comparator: [
          "gemcitabine-nab-paclitaxel",
          { kind: "strategy", id: "pharmacological-ascorbate" },
        ],
        premises: ["halo301-supportive-os-hr-claim", "p442-asc-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and nab-paclitaxel as a shared anchor assumes both trials estimate survival effects across comparable biomarker selection, performance status, and sample sizes.",
            from: ["halo301-supportive-os-hr-claim", "p442-asc-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The pegvorhyaluronidase alfa trial selected hyaluronan-high tumours, whereas the Bodeker et al. ascorbate trial was a very small unselected study that allowed poorer performance status and timed survival from treatment start.",
              basis: { claim: "p442-asc-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-panc-pegph20-gnp-vs-nalirifox-indirect",
        statement: "No randomised trial in the evidence compares pegvorhyaluronidase alfa plus gemcitabine and nab-paclitaxel with NALIRIFOX head to head in first-line metastatic pancreatic cancer. Separate trials against gemcitabine and nab-paclitaxel alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pegvorhyaluronidase-alfa", "gemcitabine-nab-paclitaxel"],
        comparator: ["nalirifox"],
        premises: ["halo301-supportive-os-hr-claim", "panc-nalirifox-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and nab-paclitaxel as a shared anchor assumes both trials estimate survival effects in comparable populations with similar control-arm prognosis.",
            from: ["halo301-supportive-os-hr-claim", "panc-nalirifox-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The pegvorhyaluronidase alfa trial restricted enrolment to hyaluronan-high disease and had longer control-arm median survival than the NALIRIFOX trial.",
              basis: { claim: "halo301-supportive-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-panc-ascorbate-gnp-vs-nalirifox-indirect",
        statement: "No randomised trial in the evidence compares pharmacological ascorbate plus gemcitabine and nab-paclitaxel with NALIRIFOX head to head in first-line metastatic pancreatic cancer. Separate trials against gemcitabine and nab-paclitaxel alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "pancreatic",
          phase: ["metastatic-first-line"],
          resectability: ["metastatic"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "gemcitabine-nab-paclitaxel",
          { kind: "strategy", id: "pharmacological-ascorbate" },
        ],
        comparator: ["nalirifox"],
        premises: ["p442-asc-os-hr-claim", "panc-nalirifox-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and nab-paclitaxel as a shared anchor assumes the survival effects from the Bodeker et al. trial and the NALIRIFOX trial are comparable across trial sizes, performance status, and time origins.",
            from: ["p442-asc-os-hr-claim", "panc-nalirifox-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The Bodeker et al. trial analysed a very small number of treated patients with a one-sided test and start-of-treatment time origin, whereas NALIRIFOX was tested in a larger trial restricted to good performance status.",
              basis: { claim: "p442-asc-os-hr-claim" },
            },
          },
        ],
      },
    ],
    "rcc-treatment": [
      {
        id: "w8b-rcc-nivo-cabo-vs-nivo-ipi-indirect",
        statement: "No randomised trial in the evidence compares nivolumab plus cabozantinib with nivolumab plus ipilimumab head to head in first-line metastatic clear-cell renal cell carcinoma. Separate trials against sunitinib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "rcc",
          phase: ["metastatic-first-line"],
          rccHistology: ["clear-cell"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["nivolumab", "cabozantinib"],
        comparator: ["nivolumab", "ipilimumab"],
        premises: ["rcc-1l-nivolumab-cabozantinib-os-narrowing", "p150-cm214-os-itt-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sunitinib as a shared anchor assumes the survival effects of nivolumab plus cabozantinib and nivolumab plus ipilimumab hold across differing risk-group mixes, follow-up maturity, and post-progression therapies.",
            from: ["rcc-1l-nivolumab-cabozantinib-os-narrowing", "p150-cm214-os-itt-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The nivolumab plus ipilimumab estimate comes from an interim analysis, whereas the nivolumab plus cabozantinib estimate reflects extended multi-year follow-up, and IMDC risk distributions differed across trials.",
              basis: { claim: "p150-cm214-os-itt-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-rcc-nivo-ipi-vs-lenva-pembro-indirect",
        statement: "No randomised trial in the evidence compares nivolumab plus ipilimumab with lenvatinib plus pembrolizumab head to head in first-line metastatic clear-cell renal cell carcinoma. Separate trials against sunitinib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "rcc",
          phase: ["metastatic-first-line"],
          rccHistology: ["clear-cell"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["nivolumab", "ipilimumab"],
        comparator: ["lenvatinib", "pembrolizumab"],
        premises: ["p150-cm214-os-itt-claim", "rcc-1l-lenvatinib-pembrolizumab-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sunitinib as a shared anchor assumes the survival effects of nivolumab plus ipilimumab and lenvatinib plus pembrolizumab hold across differing risk-group mixes, follow-up maturity, and subsequent treatments.",
            from: ["p150-cm214-os-itt-claim", "rcc-1l-lenvatinib-pembrolizumab-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The nivolumab plus ipilimumab estimate comes from an interim analysis, whereas the lenvatinib plus pembrolizumab estimate comes from the final prespecified analysis in a population with long control-arm survival.",
              basis: { claim: "p150-cm214-os-itt-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-rcc-cabo-nivo-ipi-vs-cbm588-nivo-ipi-indirect",
        statement: "No randomised trial in the evidence compares adding cabozantinib versus adding CBM588 supplementation to nivolumab and ipilimumab head to head in first-line intermediate- or poor-risk renal cell carcinoma. Separate trials against nivolumab and ipilimumab alone cannot establish which better prolongs progression-free survival.",
        situation: {
          cancer: "rcc",
          phase: ["metastatic-first-line"],
          imdcRisk: ["intermediate", "poor"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["cabozantinib", "nivolumab", "ipilimumab"],
        comparator: [
          "ipilimumab",
          "nivolumab",
          { kind: "strategy", id: "cbm588-supplementation" },
        ],
        premises: ["wave9h-cosmic313-pfs-hr-claim", "p07-gu-cbm-pfs-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using nivolumab and ipilimumab as a shared anchor assumes the progression-free survival contrasts from COSMIC-313 and the CBM588 trial are comparable across trial designs, histology, and control-arm outcomes.",
            from: ["wave9h-cosmic313-pfs-hr-claim", "p07-gu-cbm-pfs-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The CBM588 trial had a very short control-arm median progression-free survival and did not restrict to clear-cell histology in the same way as COSMIC-313.",
              basis: { claim: "p07-gu-cbm-pfs-claim" },
            },
          },
        ],
      },
    ],
    "biliary-tract-treatment": [
      {
        id: "w8b-btc-durva-gemcis-vs-bintrafusp-gemcis-indirect",
        statement: "No randomised trial in the evidence compares adding durvalumab versus adding bintrafusp alfa to gemcitabine and cisplatin head to head in advanced biliary tract cancer. Separate trials against gemcitabine and cisplatin alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "biliary-tract-cancer",
          resectability: ["locally-advanced", "metastatic"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab", "gemcitabine", "cisplatin"],
        comparator: [
          { kind: "strategy", id: "add-bintrafusp-alfa" },
          "gemcitabine",
          "cisplatin",
        ],
        premises: ["btc-topaz-os", "38875119-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and cisplatin as a shared anchor assumes both trials estimate survival effects in comparable populations and over comparable follow-up.",
            from: ["btc-topaz-os", "38875119-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The bintrafusp alfa estimate comes from an interim analysis with a wide confidence interval, whereas the durvalumab trial reports longer follow-up and distinct eligibility criteria.",
              basis: { claim: "38875119-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-btc-durva-gemcis-vs-gcs-indirect",
        statement: "No randomised trial in the evidence compares adding durvalumab versus adding tegafur-gimeracil-oteracil to gemcitabine and cisplatin head to head in first-line advanced biliary tract cancer. Separate trials against gemcitabine and cisplatin alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "biliary-tract-cancer",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          platinumFitness: ["cisplatin"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab", "gemcitabine", "cisplatin"],
        comparator: ["gemcitabine", "cisplatin", "tegafur-gimeracil-oteracil"],
        premises: ["btc-topaz-os", "35900311-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and cisplatin as a shared anchor assumes the survival effects from both trials hold across differing performance status, dosing schedules, and time origins.",
            from: ["btc-topaz-os", "35900311-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "KHBO1401-MITSUBA used a biweekly triplet schedule, allowed poorer performance status, and measured survival from registration with a one-sided test, whereas the durvalumab trial enrolled performance status zero to one with randomisation as time origin.",
              basis: { claim: "35900311-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-btc-pembro-gemcis-vs-bintrafusp-gemcis-indirect",
        statement: "No randomised trial in the evidence compares adding pembrolizumab versus adding bintrafusp alfa to gemcitabine and cisplatin head to head in advanced biliary tract cancer. Separate trials against gemcitabine and cisplatin alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "biliary-tract-cancer",
          resectability: ["locally-advanced", "metastatic"],
          performanceStatus: ["0-1"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pembrolizumab", "gemcitabine", "cisplatin"],
        comparator: [
          { kind: "strategy", id: "add-bintrafusp-alfa" },
          "gemcitabine",
          "cisplatin",
        ],
        premises: ["btc-keynote-os", "38875119-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and cisplatin as a shared anchor assumes both trials estimate survival effects in comparable populations, control-arm regimens, and follow-up durations.",
            from: ["btc-keynote-os", "38875119-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The bintrafusp alfa estimate comes from an interim analysis with a wide confidence interval, whereas the pembrolizumab trial allowed continued gemcitabine and reports longer follow-up.",
              basis: { claim: "38875119-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-btc-pembro-gemcis-vs-gcs-indirect",
        statement: "No randomised trial in the evidence compares adding pembrolizumab versus adding tegafur-gimeracil-oteracil to gemcitabine and cisplatin head to head in first-line advanced biliary tract cancer. Separate trials against gemcitabine and cisplatin alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "biliary-tract-cancer",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          platinumFitness: ["cisplatin"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pembrolizumab", "gemcitabine", "cisplatin"],
        comparator: ["gemcitabine", "cisplatin", "tegafur-gimeracil-oteracil"],
        premises: ["btc-keynote-os", "35900311-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and cisplatin as a shared anchor assumes the survival effects from both trials hold across differing performance status, chemotherapy duration, and time origins.",
            from: ["btc-keynote-os", "35900311-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "KHBO1401-MITSUBA used a biweekly triplet schedule, included poorer performance status, and timed survival from registration, whereas the pembrolizumab trial allowed continued gemcitabine in patients with performance status zero to one.",
              basis: { claim: "35900311-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-btc-bintrafusp-gemcis-vs-gcs-indirect",
        statement: "No randomised trial in the evidence compares adding bintrafusp alfa versus adding tegafur-gimeracil-oteracil to gemcitabine and cisplatin head to head in advanced biliary tract cancer. Separate trials against gemcitabine and cisplatin alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "biliary-tract-cancer",
          resectability: ["locally-advanced", "metastatic"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          { kind: "strategy", id: "add-bintrafusp-alfa" },
          "gemcitabine",
          "cisplatin",
        ],
        comparator: ["gemcitabine", "cisplatin", "tegafur-gimeracil-oteracil"],
        premises: ["38875119-os-claim", "35900311-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using gemcitabine and cisplatin as a shared anchor assumes both trials estimate survival effects across comparable performance status, chemotherapy schedules, and analysis maturity.",
            from: ["38875119-os-claim", "35900311-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The bintrafusp alfa trial reports an imprecise interim analysis in performance status zero to one, whereas KHBO1401-MITSUBA tested a biweekly regimen including poorer performance status with survival measured from registration.",
              basis: { claim: "38875119-os-claim" },
            },
          },
        ],
      },
    ],
    "hcc-treatment": [
      {
        id: "w8b-hcc-atezo-bev-vs-camre-rivo-indirect",
        statement: "No randomised trial in the evidence compares atezolizumab plus bevacizumab with camrelizumab plus rivoceranib head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "bevacizumab"],
        comparator: ["camrelizumab", "rivoceranib"],
        premises: ["hcc-im150-os", "37499670-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from IMbrave150 and CARES-310 hold across differing patient populations, liver-disease aetiologies, and follow-up durations.",
            from: ["hcc-im150-os", "37499670-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CARES-310 reports an interim survival analysis without the same variceal-screening and follow-up profile as IMbrave150, and control-arm outcomes on sorafenib may differ between trial populations.",
              basis: { claim: "37499670-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-atezo-bev-vs-pexavec-sora-indirect",
        statement: "No randomised trial in the evidence compares atezolizumab plus bevacizumab with intratumoural pexa-vec before sorafenib head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "bevacizumab"],
        comparator: [
          { kind: "strategy", id: "intratumoural-pexa-vec" },
          "sorafenib",
        ],
        premises: ["hcc-im150-os", "hcc-phocus-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from IMbrave150 and the pexa-vec trial hold across differing baseline disease characteristics and control-arm outcomes.",
            from: ["hcc-im150-os", "hcc-phocus-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "IMbrave150 required screened and managed varices and enrolled a different trial population than the pexa-vec trial, which showed different control-arm median survival on sorafenib.",
              basis: { claim: "hcc-im150-os" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-atezo-bev-vs-finoton-sct510-indirect",
        statement: "No randomised trial in the evidence compares atezolizumab plus bevacizumab with finotonlimab plus a bevacizumab biosimilar head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "bevacizumab"],
        comparator: [
          { kind: "strategy", id: "finotonlimab-plus-sct510" },
        ],
        premises: ["hcc-im150-os", "p524-liver-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from IMbrave150 and Zhao's trial hold across differing liver function, time origins, and follow-up maturity.",
            from: ["hcc-im150-os", "p524-liver-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Zhao's trial reports an interim analysis, included Child-Pugh B7 liver function, and measured survival from treatment start, whereas IMbrave150 enrolled Child-Pugh A patients with screened varices and timed survival from randomisation.",
              basis: { claim: "p524-liver-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-atezo-bev-vs-tislelizumab-indirect",
        statement: "No randomised trial in the evidence compares atezolizumab plus bevacizumab with tislelizumab head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "bevacizumab"],
        comparator: ["tislelizumab"],
        premises: ["hcc-im150-os", "37796513-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from IMbrave150 and RATIONALE-301 hold across differing variceal-screening criteria, trial designs, and follow-up durations.",
            from: ["hcc-im150-os", "37796513-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "RATIONALE-301 was a non-inferiority trial that did not require IMbrave150's variceal screening, and differences in baseline disease burden or subsequent therapies could alter the indirect comparison.",
              basis: { claim: "37796513-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-camre-rivo-vs-durvalumab-indirect",
        statement: "No randomised trial in the evidence compares camrelizumab plus rivoceranib with durvalumab alone head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "rivoceranib"],
        comparator: ["durvalumab"],
        premises: ["37499670-os-hr-claim", "hcc-durva-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from CARES-310 and the durvalumab trial hold across differing patient populations, bleeding exclusions, and analysis maturity.",
            from: ["37499670-os-hr-claim", "hcc-durva-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CARES-310 reports an interim analysis, whereas the durvalumab estimate comes from a non-inferiority comparison in patients without recent gastrointestinal bleeding.",
              basis: { claim: "37499670-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-camre-rivo-vs-stride-indirect",
        statement: "No randomised trial in the evidence compares camrelizumab plus rivoceranib with tremelimumab plus durvalumab head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "rivoceranib"],
        comparator: ["tremelimumab", "durvalumab"],
        premises: ["37499670-os-hr-claim", "hcc-stride-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from CARES-310 and the tremelimumab plus durvalumab trial hold across differing populations and follow-up durations.",
            from: ["37499670-os-hr-claim", "hcc-stride-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CARES-310 reports an interim survival analysis, whereas the tremelimumab plus durvalumab estimate reflects extended multi-year follow-up in patients without recent gastrointestinal bleeding.",
              basis: { claim: "37499670-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-camre-rivo-vs-lenvatinib-indirect",
        statement: "No randomised trial in the evidence compares camrelizumab plus rivoceranib with lenvatinib head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "rivoceranib"],
        comparator: ["lenvatinib"],
        premises: ["37499670-os-hr-claim", "hcc-reflect-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from CARES-310 and the lenvatinib trial hold across differing trial eras, patient populations, and follow-up.",
            from: ["37499670-os-hr-claim", "hcc-reflect-os"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CARES-310 reports an interim analysis from a later treatment era than the lenvatinib non-inferiority trial, and subsequent therapies and baseline liver disease differed across studies.",
              basis: { claim: "37499670-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-camre-rivo-vs-pexavec-sora-indirect",
        statement: "No randomised trial in the evidence compares camrelizumab plus rivoceranib with intratumoural pexa-vec before sorafenib head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "rivoceranib"],
        comparator: [
          { kind: "strategy", id: "intratumoural-pexa-vec" },
          "sorafenib",
        ],
        premises: ["37499670-os-hr-claim", "hcc-phocus-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from CARES-310 and the pexa-vec trial hold across differing populations, follow-up maturity, and control-arm outcomes.",
            from: ["37499670-os-hr-claim", "hcc-phocus-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CARES-310 reports an interim analysis in a different clinical population and era from the pexa-vec trial, so sorafenib control-arm performance may not be exchangeable.",
              basis: { claim: "37499670-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-camre-rivo-vs-finoton-sct510-indirect",
        statement: "No randomised trial in the evidence compares camrelizumab plus rivoceranib with finotonlimab plus a bevacizumab biosimilar head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "rivoceranib"],
        comparator: [
          { kind: "strategy", id: "finotonlimab-plus-sct510" },
        ],
        premises: ["37499670-os-hr-claim", "p524-liver-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the interim survival contrasts from CARES-310 and Zhao's trial hold across differing liver-function eligibility, time origins, and follow-up.",
            from: ["37499670-os-hr-claim", "p524-liver-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Both estimates come from interim analyses, and Zhao's trial included Child-Pugh B7 liver function and measured survival from treatment start rather than randomisation.",
              basis: { claim: "p524-liver-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-camre-rivo-vs-tislelizumab-indirect",
        statement: "No randomised trial in the evidence compares camrelizumab plus rivoceranib with tislelizumab head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "rivoceranib"],
        comparator: ["tislelizumab"],
        premises: ["37499670-os-hr-claim", "37796513-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from CARES-310 and RATIONALE-301 hold across differing trial designs, populations, and follow-up maturity.",
            from: ["37499670-os-hr-claim", "37796513-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "CARES-310 reports an interim superiority analysis, whereas RATIONALE-301 was a non-inferiority trial in Child-Pugh A disease with different follow-up and subsequent therapy access.",
              basis: { claim: "37499670-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-durvalumab-vs-pexavec-sora-indirect",
        statement: "No randomised trial in the evidence compares durvalumab alone with intratumoural pexa-vec before sorafenib head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab"],
        comparator: [
          { kind: "strategy", id: "intratumoural-pexa-vec" },
          "sorafenib",
        ],
        premises: ["hcc-durva-os", "hcc-phocus-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the durvalumab trial and the pexa-vec trial hold across differing eligibility criteria and control-arm outcomes.",
            from: ["hcc-durva-os", "hcc-phocus-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The durvalumab comparison excluded patients with recent gastrointestinal bleeding and used a non-inferiority design, whereas the pexa-vec trial enrolled a separate population with its own sorafenib control performance.",
              basis: { claim: "hcc-durva-os" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-durvalumab-vs-finoton-sct510-indirect",
        statement: "No randomised trial in the evidence compares durvalumab alone with finotonlimab plus a bevacizumab biosimilar head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab"],
        comparator: [
          { kind: "strategy", id: "finotonlimab-plus-sct510" },
        ],
        premises: ["hcc-durva-os", "p524-liver-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the durvalumab trial and Zhao's trial hold across differing liver function, bleeding exclusions, and time origins.",
            from: ["hcc-durva-os", "p524-liver-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Zhao's trial reports an interim analysis including Child-Pugh B7 liver function timed from treatment start, whereas the durvalumab comparison enrolled Child-Pugh A patients without recent gastrointestinal bleeding.",
              basis: { claim: "p524-liver-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-durvalumab-vs-tislelizumab-indirect",
        statement: "No randomised trial in the evidence compares durvalumab alone with tislelizumab alone head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["durvalumab"],
        comparator: ["tislelizumab"],
        premises: ["hcc-durva-os", "37796513-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the non-inferiority survival contrasts from the durvalumab trial and RATIONALE-301 are comparable across enrolled populations and follow-up.",
            from: ["hcc-durva-os", "37796513-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Both single-agent checkpoint inhibitors were tested against sorafenib using non-inferiority margins in separate populations with differing bleeding exclusions and subsequent therapies.",
              basis: { claim: "37796513-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-stride-vs-pexavec-sora-indirect",
        statement: "No randomised trial in the evidence compares tremelimumab plus durvalumab with intratumoural pexa-vec before sorafenib head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["tremelimumab", "durvalumab"],
        comparator: [
          { kind: "strategy", id: "intratumoural-pexa-vec" },
          "sorafenib",
        ],
        premises: ["hcc-stride-os", "hcc-phocus-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the tremelimumab plus durvalumab trial and the pexa-vec trial hold across differing populations and follow-up.",
            from: ["hcc-stride-os", "hcc-phocus-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The tremelimumab plus durvalumab estimate comes from extended multi-year follow-up in patients without recent gastrointestinal bleeding, whereas the pexa-vec trial had shorter follow-up and a different control-arm population.",
              basis: { claim: "hcc-stride-os" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-stride-vs-finoton-sct510-indirect",
        statement: "No randomised trial in the evidence compares tremelimumab plus durvalumab with finotonlimab plus a bevacizumab biosimilar head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["tremelimumab", "durvalumab"],
        comparator: [
          { kind: "strategy", id: "finotonlimab-plus-sct510" },
        ],
        premises: ["hcc-stride-os", "p524-liver-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the tremelimumab plus durvalumab trial and Zhao's trial hold across differing liver function, follow-up maturity, and time origins.",
            from: ["hcc-stride-os", "p524-liver-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Zhao's trial reports an interim analysis including Child-Pugh B7 patients timed from treatment start, whereas the tremelimumab plus durvalumab estimate reflects multi-year follow-up in Child-Pugh A patients.",
              basis: { claim: "p524-liver-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-stride-vs-tislelizumab-indirect",
        statement: "No randomised trial in the evidence compares tremelimumab plus durvalumab with tislelizumab head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["tremelimumab", "durvalumab"],
        comparator: ["tislelizumab"],
        premises: ["hcc-stride-os", "37796513-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the tremelimumab plus durvalumab trial and RATIONALE-301 hold across differing trial designs, bleeding exclusions, and follow-up durations.",
            from: ["hcc-stride-os", "37796513-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The tremelimumab plus durvalumab estimate reflects extended multi-year follow-up in patients without recent gastrointestinal bleeding, whereas RATIONALE-301 was a non-inferiority trial with different follow-up.",
              basis: { claim: "hcc-stride-os" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-lenvatinib-vs-pexavec-sora-indirect",
        statement: "No randomised trial in the evidence compares lenvatinib with intratumoural pexa-vec before sorafenib head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lenvatinib"],
        comparator: [
          { kind: "strategy", id: "intratumoural-pexa-vec" },
          "sorafenib",
        ],
        premises: ["hcc-reflect-os", "hcc-phocus-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the lenvatinib trial and the pexa-vec trial hold across differing eligibility criteria, eras, and control-arm outcomes.",
            from: ["hcc-reflect-os", "hcc-phocus-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The lenvatinib trial used a non-inferiority design in an earlier treatment era with specific bleeding exclusions, so sorafenib control-arm performance may not match the pexa-vec trial.",
              basis: { claim: "hcc-reflect-os" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-lenvatinib-vs-finoton-sct510-indirect",
        statement: "No randomised trial in the evidence compares lenvatinib with finotonlimab plus a bevacizumab biosimilar head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lenvatinib"],
        comparator: [
          { kind: "strategy", id: "finotonlimab-plus-sct510" },
        ],
        premises: ["hcc-reflect-os", "p524-liver-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the lenvatinib trial and Zhao's trial hold across differing liver function, eras, and time origins.",
            from: ["hcc-reflect-os", "p524-liver-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Zhao's trial reports an interim analysis including Child-Pugh B7 liver function timed from treatment start in a later era, whereas the lenvatinib non-inferiority trial enrolled Child-Pugh A patients timed from randomisation.",
              basis: { claim: "p524-liver-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-lenvatinib-vs-tislelizumab-indirect",
        statement: "No randomised trial in the evidence compares lenvatinib with tislelizumab head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["lenvatinib"],
        comparator: ["tislelizumab"],
        premises: ["hcc-reflect-os", "37796513-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the non-inferiority survival contrasts from the lenvatinib trial and RATIONALE-301 are comparable across trial eras, populations, and subsequent therapies.",
            from: ["hcc-reflect-os", "37796513-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Both lenvatinib and tislelizumab met non-inferiority criteria against sorafenib in separate eras with different subsequent immunotherapy availability, which cannot rank them against each other.",
              basis: { claim: "37796513-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-pexavec-sora-vs-finoton-sct510-indirect",
        statement: "No randomised trial in the evidence compares intratumoural pexa-vec before sorafenib with finotonlimab plus a bevacizumab biosimilar head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          { kind: "strategy", id: "intratumoural-pexa-vec" },
          "sorafenib",
        ],
        comparator: [
          { kind: "strategy", id: "finotonlimab-plus-sct510" },
        ],
        premises: ["hcc-phocus-os-hr-claim", "p524-liver-os-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the pexa-vec trial and Zhao's trial hold across differing liver function, follow-up maturity, and time origins.",
            from: ["hcc-phocus-os-hr-claim", "p524-liver-os-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Zhao's trial reports an interim analysis including Child-Pugh B7 patients timed from treatment start, whereas the pexa-vec trial enrolled Child-Pugh A patients timed from randomisation.",
              basis: { claim: "p524-liver-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-pexavec-sora-vs-tislelizumab-indirect",
        statement: "No randomised trial in the evidence compares intratumoural pexa-vec before sorafenib with tislelizumab head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
          childPugh: ["a"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          { kind: "strategy", id: "intratumoural-pexa-vec" },
          "sorafenib",
        ],
        comparator: ["tislelizumab"],
        premises: ["hcc-phocus-os-hr-claim", "37796513-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from the pexa-vec trial and RATIONALE-301 hold across differing enrolled populations, trial designs, and control-arm outcomes.",
            from: ["hcc-phocus-os-hr-claim", "37796513-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "RATIONALE-301 was a non-inferiority trial in a separate population from the pexa-vec trial, and differences in baseline tumour burden or subsequent therapies could affect sorafenib control-arm survival.",
              basis: { claim: "37796513-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-finoton-sct510-vs-tislelizumab-indirect",
        statement: "No randomised trial in the evidence compares finotonlimab plus a bevacizumab biosimilar with tislelizumab head to head in first-line unresectable hepatocellular carcinoma. Separate trials against sorafenib cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["unresectable-first-line"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          { kind: "strategy", id: "finotonlimab-plus-sct510" },
        ],
        comparator: ["tislelizumab"],
        premises: ["p524-liver-os-claim", "37796513-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using sorafenib as a shared anchor assumes the survival contrasts from Zhao's trial and RATIONALE-301 hold across differing liver function, analysis maturity, and time origins.",
            from: ["p524-liver-os-claim", "37796513-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Zhao's trial reports an interim analysis including Child-Pugh B7 patients timed from treatment start, whereas RATIONALE-301 was a non-inferiority trial in Child-Pugh A patients timed from randomisation.",
              basis: { claim: "p524-liver-os-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-adj-atezo-bev-vs-folfox-haic-indirect",
        statement: "No randomised trial in the evidence compares adjuvant atezolizumab plus bevacizumab with adjuvant FOLFOX hepatic arterial infusion chemotherapy head to head in high-risk hepatocellular carcinoma. Separate trials against active surveillance cannot establish which gives longer overall survival.",
        situation: {
          cancer: "hcc",
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["atezolizumab", "bevacizumab"],
        comparator: [
          { kind: "strategy", id: "adjuvant-folfox-haic" },
        ],
        premises: ["hcc-im050-os", "36525610-os-hr-itt-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using active surveillance as a shared anchor assumes the survival effects from both adjuvant trials hold across differing curative procedures, microvascular invasion selection, and follow-up maturity.",
            from: ["hcc-im050-os", "36525610-os-hr-itt-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The atezolizumab plus bevacizumab trial included patients after ablation as well as resection and reports an immature interim analysis, whereas NCT03192618 enrolled only resected disease with microvascular invasion and included poorer performance status.",
              basis: { claim: "36525610-os-hr-itt-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-tace-durva-bev-vs-tace-lenva-pembro-indirect",
        statement: "No randomised trial in the evidence compares chemoembolisation plus durvalumab and bevacizumab with chemoembolisation plus lenvatinib and pembrolizumab head to head in chemoembolisation-eligible hepatocellular carcinoma. Separate trials against chemoembolisation alone cannot establish which gives longer progression-free survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["tace-eligible"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          { kind: "procedure", id: "tace" },
          "durvalumab",
          "bevacizumab",
        ],
        comparator: [
          { kind: "procedure", id: "tace" },
          "lenvatinib",
          "pembrolizumab",
        ],
        premises: ["hcc-emerald-pfs", "39798578-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using chemoembolisation as a shared anchor assumes the progression-free survival contrasts from both trials hold across differing liver function, bleeding exclusions, and chemoembolisation schedules.",
            from: ["hcc-emerald-pfs", "39798578-pfs-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The durvalumab plus bevacizumab trial included Child-Pugh B7 liver function, whereas LEAP-012 restricted enrolment to Child-Pugh A disease, and chemoembolisation protocols and assessment timing may differ.",
              basis: { claim: "39798578-pfs-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-hcc-tace-durva-vs-tace-lenva-pembro-indirect",
        statement: "No randomised trial in the evidence compares chemoembolisation plus durvalumab alone with chemoembolisation plus lenvatinib and pembrolizumab head to head in chemoembolisation-eligible hepatocellular carcinoma. Separate trials against chemoembolisation alone cannot establish which gives longer progression-free survival.",
        situation: {
          cancer: "hcc",
          performanceStatus: ["0-1"],
          hccSetting: ["tace-eligible"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          { kind: "procedure", id: "tace" },
          "durvalumab",
        ],
        comparator: [
          { kind: "procedure", id: "tace" },
          "lenvatinib",
          "pembrolizumab",
        ],
        premises: ["hcc-emerald-durva-pfs", "39798578-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using chemoembolisation as a shared anchor assumes the progression-free survival contrasts from both trials hold across differing liver function, bleeding exclusions, and chemoembolisation schedules.",
            from: ["hcc-emerald-durva-pfs", "39798578-pfs-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The durvalumab trial included Child-Pugh B7 liver function, whereas LEAP-012 restricted enrolment to Child-Pugh A disease, and chemoembolisation protocols and follow-up may differ across trials.",
              basis: { claim: "39798578-pfs-hr-claim" },
            },
          },
        ],
      },
    ],
    "gastric-gej-treatment": [
      {
        id: "w8b-gge-camre-capox-vs-zolbetuximab-capox-indirect",
        statement: "No randomised trial in the evidence compares camrelizumab plus CAPOX with zolbetuximab plus CAPOX head to head in first-line HER2-negative gastric or gastro-oesophageal junction adenocarcinoma. Separate trials against CAPOX alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "gastric",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          gastricHer2: ["negative"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "capox"],
        comparator: ["zolbetuximab", "capox"],
        premises: ["41819560-cam-overall-os-claim", "gge-glow-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using CAPOX as a shared anchor assumes the survival contrasts from the Peng trial and GLOW hold across differing CLDN18.2 and PD-L1 biomarker distributions and maintenance strategies.",
            from: ["41819560-cam-overall-os-claim", "gge-glow-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "GLOW restricted enrolment to CLDN18.2-positive tumours, whereas the Peng trial enrolled unselected HER2-negative patients with an exploratory camrelizumab arm and uncertain benefit at low PD-L1 scores.",
              basis: { claim: "gge-glow-os" },
            },
          },
        ],
      },
      {
        id: "w8b-gge-camre-rivo-capox-vs-zolbetuximab-capox-indirect",
        statement: "No randomised trial in the evidence compares camrelizumab plus CAPOX followed by camrelizumab and apatinib (rivoceranib) with zolbetuximab plus CAPOX head to head in first-line HER2-negative gastric or gastro-oesophageal junction adenocarcinoma. Separate trials against CAPOX alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "gastric",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          gastricHer2: ["negative"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["camrelizumab", "capox", "rivoceranib"],
        comparator: ["zolbetuximab", "capox"],
        premises: ["41819560-apa-overall-os-claim", "gge-glow-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using CAPOX as a shared anchor assumes the survival contrasts from the Peng trial and GLOW hold across differing CLDN18.2 and PD-L1 biomarker selection and control-arm outcomes.",
            from: ["41819560-apa-overall-os-claim", "gge-glow-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "GLOW restricted enrolment to CLDN18.2-positive tumours, whereas the Peng trial enrolled unselected HER2-negative disease where benefit at low PD-L1 scores remained uncertain.",
              basis: { claim: "gge-glow-os" },
            },
          },
        ],
      },
    ],
    "oesophageal-treatment": [
      {
        id: "w8b-oes-cross-crt-vs-neocrtec-crt-indirect",
        statement: "No randomised trial in the evidence compares preoperative carboplatin-paclitaxel chemoradiotherapy with vinorelbine-cisplatin chemoradiotherapy head to head before surgery for resectable oesophageal cancer. Separate trials against surgery alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "esophageal",
          phase: ["neoadjuvant"],
          resectability: ["resectable"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "carboplatin",
          "paclitaxel",
          { kind: "radiotherapy", id: "preoperative-radiotherapy" },
          { kind: "procedure", id: "resection" },
        ],
        comparator: [
          "vinorelbine",
          "cisplatin",
          { kind: "radiotherapy", id: "preoperative-radiotherapy" },
          { kind: "procedure", id: "resection" },
        ],
        premises: ["oes-cross-os", "34160577-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using surgery alone as a shared anchor assumes the survival contrasts from CROSS and NEOCRTEC5010 hold across differing histological mixes, surgical practices, and follow-up durations.",
            from: ["oes-cross-os", "34160577-os-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "NEOCRTEC5010 enrolled only thoracic oesophageal squamous cell carcinoma, whereas CROSS included both adenocarcinoma and squamous cell carcinoma with much longer median follow-up.",
              basis: { claim: "34160577-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-oes-esopec-flot-vs-neoaegis-peri-chemo-indirect",
        statement: "No randomised trial in the evidence compares perioperative FLOT in ESOPEC with the modified MAGIC or FLOT perioperative strategy in Neo-AEGIS head to head for resectable oesophageal adenocarcinoma. Separate trials against preoperative chemoradiotherapy cannot establish which gives longer overall survival.",
        situation: {
          cancer: "esophageal",
          phase: ["neoadjuvant"],
          resectability: ["resectable"],
          oesophagealHistology: ["adenocarcinoma"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: [
          "flot",
          { kind: "procedure", id: "resection" },
        ],
        comparator: [
          { kind: "strategy", id: "modified-magic-or-flot" },
          { kind: "procedure", id: "resection" },
        ],
        premises: ["oes-eso-os", "oes-neo-os"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using preoperative carboplatin-paclitaxel chemoradiotherapy as a shared anchor assumes the survival contrasts from ESOPEC and Neo-AEGIS are comparable across differing chemotherapy compositions and follow-up.",
            from: ["oes-eso-os", "oes-neo-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Neo-AEGIS pooled modified MAGIC and FLOT within its perioperative chemotherapy arm and tested non-inferiority, so the regimens and trial periods are not cleanly separated from ESOPEC.",
              basis: { claim: "oes-neo-os" },
            },
          },
        ],
      },
      {
        id: "w8b-oes-nivo-cf-vs-serplulimab-cf-indirect",
        statement: "No randomised trial in the evidence compares nivolumab plus cisplatin and fluorouracil with serplulimab plus cisplatin and fluorouracil head to head in first-line advanced oesophageal squamous cell carcinoma. Separate trials against cisplatin and fluorouracil alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          oesophagealHistology: ["squamous"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["nivolumab", "cisplatin", "fluorouracil"],
        comparator: ["serplulimab", "cisplatin", "fluorouracil"],
        premises: ["oes-nc-all", "36732627-os-interim-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using cisplatin and fluorouracil as a shared anchor assumes the survival contrasts from both trials hold across differing PD-L1 selection and analysis maturity.",
            from: ["oes-nc-all", "36732627-os-interim-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ASTRUM-007 restricted enrolment to PD-L1-positive oesophageal squamous cell carcinoma and reports an interim analysis, whereas the nivolumab comparison includes all randomised patients regardless of PD-L1 status.",
              basis: { claim: "36732627-os-interim-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-oes-pembro-cf-vs-serplulimab-cf-indirect",
        statement: "No randomised trial in the evidence compares pembrolizumab plus cisplatin and fluorouracil with serplulimab plus cisplatin and fluorouracil head to head in first-line advanced oesophageal cancer. Separate trials against cisplatin and fluorouracil alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
        comparator: ["serplulimab", "cisplatin", "fluorouracil"],
        premises: ["oes-key-os", "36732627-os-interim-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using cisplatin and fluorouracil as a shared anchor assumes the survival contrasts from both trials hold across differing histology mixes, PD-L1 selection, and follow-up durations.",
            from: ["oes-key-os", "36732627-os-interim-hr-claim"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ASTRUM-007 enrolled only PD-L1-positive squamous cell carcinoma and reports an interim analysis, whereas the pembrolizumab comparison pooled tumour types with multi-year follow-up.",
              basis: { claim: "36732627-os-interim-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-oes-serplulimab-cf-vs-nivo-ipi-indirect",
        statement: "No randomised trial in the evidence compares serplulimab plus cisplatin and fluorouracil with nivolumab plus ipilimumab head to head in first-line advanced oesophageal squamous cell carcinoma. Separate trials against cisplatin and fluorouracil alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "esophageal",
          phase: ["metastatic-first-line"],
          resectability: ["locally-advanced", "metastatic"],
          oesophagealHistology: ["squamous"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["serplulimab", "cisplatin", "fluorouracil"],
        comparator: ["nivolumab", "ipilimumab"],
        premises: ["36732627-os-interim-hr-claim", "oes-ni-all"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using cisplatin and fluorouracil as a shared anchor assumes the survival contrasts from ASTRUM-007 and the nivolumab plus ipilimumab trial hold across differing PD-L1 selection and analysis maturity.",
            from: ["36732627-os-interim-hr-claim", "oes-ni-all"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "ASTRUM-007 restricted enrolment to PD-L1-positive disease and reports an interim analysis, whereas the nivolumab plus ipilimumab result covers all randomised patients regardless of PD-L1 expression.",
              basis: { claim: "36732627-os-interim-hr-claim" },
            },
          },
        ],
      },
    ],
    "metastatic-colorectal": [
      {
        id: "w8b-mcrc-cetuximab-folfiri-vs-cetuximab-beta-folfiri-indirect",
        statement: "No randomised trial in the evidence compares cetuximab plus FOLFIRI with cetuximab beta plus FOLFIRI head to head in first-line RAS wild-type metastatic colorectal cancer. Separate trials against FOLFIRI alone cannot establish which gives longer overall survival.",
        situation: {
          cancer: "colorectal",
          phase: ["metastatic-first-line"],
          rasStatus: ["wild-type"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["folfiri", "cetuximab"],
        comparator: [
          { kind: "strategy", id: "cetuximab-beta-plus-folfiri" },
        ],
        premises: ["p197-crystal-all-os-claim", "40328753-os-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using FOLFIRI as a shared anchor assumes the survival contrasts from CRYSTAL and Shi's trial hold across differing BRAF selection, geographic settings, and treatment eras.",
            from: ["p197-crystal-all-os-claim", "40328753-os-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "Shi's trial excluded BRAF-mutant tumours and enrolled patients in China in a later treatment era, whereas CRYSTAL included BRAF-mutant disease within its RAS wild-type cohort and had different subsequent therapies.",
              basis: { claim: "40328753-os-hr-claim" },
            },
          },
        ],
      },
      {
        id: "w8b-mcrc-bev-ftd-tpi-vs-pani-ftd-tpi-indirect",
        statement: "No randomised trial in the evidence compares adding bevacizumab versus adding panitumumab to trifluridine-tipiracil head to head in refractory metastatic colorectal cancer. Separate trials against trifluridine-tipiracil alone cannot establish which gives longer progression-free survival.",
        situation: {
          cancer: "colorectal",
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["trifluridine-tipiracil", "bevacizumab"],
        comparator: ["panitumumab", "trifluridine-tipiracil"],
        premises: ["mcrc-sunlight-pfs", "report-velo-rechallenge-pfs"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using trifluridine-tipiracil as a shared anchor assumes the progression-free survival contrasts from SUNLIGHT and VELO hold across differing RAS status and prior anti-EGFR exposure.",
            from: ["mcrc-sunlight-pfs", "report-velo-rechallenge-pfs"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "VELO restricted enrolment to refractory RAS wild-type disease in a rechallenge setting, whereas SUNLIGHT enrolled chemo-refractory patients regardless of RAS status after one or two prior lines.",
              basis: { claim: "report-velo-rechallenge-pfs" },
            },
          },
        ],
      },
      {
        id: "w8b-mcrc-anlotinib-capeox-vs-pd1-tcell-bev-capeox-indirect",
        statement: "No randomised trial in the evidence compares anlotinib plus capecitabine and oxaliplatin with autologous PD1-T cell immunotherapy added to bevacizumab, capecitabine, and oxaliplatin head to head in first-line metastatic colorectal cancer. Separate trials against bevacizumab plus capecitabine and oxaliplatin cannot establish which gives longer progression-free survival.",
        situation: {
          cancer: "colorectal",
          phase: ["metastatic-first-line"],
        },
        outcome: {
          endpoint: "progression-free-survival",
          timeOrigin: "randomization",
        },
        intervention: ["anlotinib", "oxaliplatin", "capecitabine"],
        comparator: [
          { kind: "strategy", id: "autologous-pd1-t-cell-immunotherapy" },
          "capecitabine",
          "oxaliplatin",
          "bevacizumab",
        ],
        premises: ["mcrc-anchor-pfs-hr-claim", "38565886-pfs-hr-claim"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using bevacizumab plus capecitabine and oxaliplatin as a shared anchor assumes the progression-free survival contrasts from both trials hold across differing biomarker selection, trial designs, and follow-up.",
            from: ["mcrc-anchor-pfs-hr-claim", "38565886-pfs-hr-claim"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The anlotinib trial restricted enrolment to RAS and BRAF wild-type, mismatch-repair-proficient disease under a non-inferiority design, whereas NCT03950154 enrolled an unselected first-line stage IV population.",
              basis: { claim: "mcrc-anchor-pfs-hr-claim" },
            },
          },
        ],
      },
    ],
    "testicular-gct": [
      {
        id: "w8b-tgct-cbop-bep-vs-getug13-dose-dense-indirect",
        statement: "No randomised trial in the evidence compares CBOP/BEP with dose-dense paclitaxel, oxaliplatin, ifosfamide, and BEP chemotherapy head to head in first-line poor-prognosis metastatic non-seminoma. Separate trials against standard BEP cannot establish which gives longer overall survival.",
        situation: {
          cancer: "non-seminoma",
          tgctSetting: ["metastatic-first-line"],
          tgctIgcccg: ["poor"],
        },
        outcome: {
          endpoint: "overall-survival",
          timeOrigin: "randomization",
        },
        intervention: ["carboplatin", "bleomycin", "vincristine", "cisplatin", "etoposide"],
        comparator: ["paclitaxel", "bleomycin", "etoposide", "cisplatin", "oxaliplatin", "ifosfamide"],
        premises: ["p183-te23-os-claim", "tgct-getug13-os-hr"],
        assumptions: [
          {
            id: "comparable-contrasts",
            kind: "effect-homogeneity",
            statement: "Using standard BEP as a shared anchor assumes the survival contrasts from both trials hold despite differing randomisation timing and tumour-marker selection.",
            from: ["p183-te23-os-claim", "tgct-getug13-os-hr"],
            bridges: ["intervention", "comparator", "timeOrigin"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            defeater: {
              statement: "The dose-dense trial randomised only patients with an unfavourable tumour-marker decline after initial chemotherapy, whereas the CBOP/BEP trial randomised poor-prognosis patients upfront.",
              basis: { claim: "tgct-getug13-os-hr" },
            },
          },
        ],
      },
    ],
  },
});
