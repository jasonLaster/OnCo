import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

const card = (card: string, ...ids: string[]) => ({
  tool: "incidental-gallbladder-cancer", card, claims: ids.map(id => `igbc-${id}`),
});

export const incidentalGallbladder = {
  bindings, claims, cohorts, decisions, defeaters, inputs,
  consumers: [
    card("no-further-surgery", "observe", "mucosa", "sample", "completion"),
    card("early-margin-involved", "sample", "duct"),
    card("early-margin-unknown", "sample", "duct"),
    card("re-resection", "completion", "extent", "deep-os", "duct", "nodes", "stage", "timing", "window", "port-excision", "sequence", "opt-in"),
    card("t1b-debate", "completion", "t1b-dss", "t1b-os", "t1b-trial", "t1b-choice"),
    card("margin-involved", "duct"),
    card("margin-clear", "duct", "extent"),
    card("margin-unknown", "sample", "duct"),
    card("timing", "window", "pool", "timing", "timing-trial", "stage"),
    card("staging", "stage", "nodes"),
    card("lvi-present", "pni", "invasion", "depth", "completion"),
    card("lvi-absent", "pni", "completion"),
    card("lvi-unknown", "pni", "sample"),
    card("perforated", "spill-history", "perforation", "port-rate", "port-excision"),
    card("intact", "spill-history", "perforation", "port-rate", "port-excision"),
    card("spill-unknown", "spill-history", "perforation"),
    card("adjuvant", "adjuvant", "schedule", "offer", "t1b-adjuvant", "radiation", "ascot", "licence", "acticca", "acticca-survival", "acticca-harms",
      "completed-dfs", "completed-os", "matched"),
    card("uk-pathway", "uk", "uk-rate", "uk-dfs", "uk-os", "nodal-dfs", "prognosis-os"),
  ],
};
