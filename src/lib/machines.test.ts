import { describe, expect, it } from "vitest";
import { graph } from "./graph";

const g = graph();
const technologies = g.kind("technology");
const familyOf = (id: string) => technologies.find((t) => t.id === id)?.machineFamily;

/** The 99 technologies the machines page listed by hand on 4 November 2026, before families were read from `machineFamily`. None may lose its family. */
const LISTED_BEFORE_RULE = [
  "x-ray-radiography-fluoroscopy", "ct", "dual-energy-spectral-ct", "photon-counting-ct", "ultrasound", "ultrasound-elastography-ceus", "mri", "mri-field-strengths", "breast-mri-coils-abbreviated-mri", "mammography", "contrast-enhanced-mammography", "ai-mammography-screening", "pet", "pet-ct", "pet-mri", "total-body-pet-screening", "nuclear-medicine-hardware", "spect", "spect-ct", "intraoperative-mri-ct", "optical-imaging",
  "endoscopic-ultrasound-systems", "robotic-bronchoscopy", "capsule-endoscopy-systems", "ai-endoscopy-detection", "cystoscopy-turbt", "colposcopes-digital-cervical-screening", "dermoscopy-ai", "confocal-oct-skin-imaging",
  "c-arm-linac", "ring-gantry-linac", "tomotherapy", "mr-linac", "cyberknife", "gamma-knife", "zap-x", "biology-guided-radiotherapy", "radiosurgery-srs", "brachytherapy-afterloaders", "intraoperative-radiotherapy", "electron-beam-therapy-systems", "total-skin-electron-therapy", "superficial-radiotherapy", "lattice-radiotherapy", "flash-rt", "flash-research-accelerators", "cobalt-60-teletherapy",
  "treatment-planning-systems", "knowledge-based-planning", "oncology-information-systems", "in-room-imaging-systems", "patient-positioning-surface-guidance-systems", "surface-guided-radiotherapy", "respiratory-gating-tumour-tracking-systems", "respiratory-motion-management", "radiotherapy-qa-phantoms-dosimeters", "in-vivo-dosimetry",
  "proton-therapy", "proton-therapy-systems", "carbon-ion", "carbon-ion-synchrotrons", "bnct", "bnct-accelerator-systems",
  "thermal-ablation", "cryoablation-systems", "microwave-rf-ablation", "irreversible-electroporation", "electrochemotherapy", "electrochemotherapy-devices", "hifu-histotripsy", "bbb-focused-ultrasound", "transcranial-focused-ultrasound-systems", "litt", "litt-systems", "hyperthermia", "hyperthermia-systems", "magnetic-nanoparticle-hyperthermia", "photoimmunotherapy", "photodynamic-therapy-lasers", "hipec", "hipec-pipac-devices", "ttfields",
  "robotic-surgery", "surgical-robot-platforms", "fluorescence-guided-surgery", "intraoperative-fluorescence-imaging-systems", "sentinel-node", "gamma-probes-dose-calibrators",
  "pharmacy-automation", "closed-system-transfer-devices", "infusion-devices-vascular-access", "scalp-cooling",
  "whole-slide-scanners", "flow-cytometers", "spatial-biology-instruments", "next-gen-short-read-platforms", "long-read-sequencing", "medical-cyclotrons-synthesis-modules", "cyclotron-isotope-production",
];

describe("machine families on technology records", () => {
  it("gives every technology from a machines wave a family, so a new wave cannot be left out", () => {
    const missing = technologies.filter((t) => t.tags.some((x) => x.startsWith("machines-wave")) && !t.machineFamily).map((t) => t.id);
    expect(missing).toEqual([]);
  });

  it("keeps a family on every machine the hand-typed list held", () => {
    const missing = LISTED_BEFORE_RULE.filter((id) => !familyOf(id));
    expect(missing).toEqual([]);
  });

  it("places the machines wave 3 types in their families", () => {
    expect(familyOf("upright-radiotherapy-positioning")).toBe("radiotherapy-guidance");
    expect(familyOf("iort-systems")).toBe("radiotherapy");
    expect(familyOf("electronic-brachytherapy-systems")).toBe("radiotherapy");
    expect(familyOf("rotating-gamma-radiosurgery-systems")).toBe("radiotherapy");
    expect(familyOf("oncology-infusion-chairs")).toBe("chemo-supportive");
    expect(familyOf("limb-cryocompression-devices")).toBe("chemo-supportive");
    expect(familyOf("manual-cold-caps")).toBe("chemo-supportive");
  });
});
