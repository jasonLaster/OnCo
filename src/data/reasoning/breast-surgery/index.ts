import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions } from "./decision";
import { defeaters } from "./defeaters";
import { inputs } from "./inputs";

const card = (card: string, ...ids: string[]) => ({
  tool: "breast-surgery-choice", card, claims: ids.map(id => `bsurg-${id}`),
});

export const breastSurgery = {
  bindings, claims, cohorts, decisions, defeaters, inputs,
  consumers: [
    card("survival-same", "survival", "milan", "cause", "b06", "local"),
    card("bcs-first", "conserve", "whole", "margin"),
    card("bcs-or-mastectomy-by-size", "conserve", "shape", "timing", "extent"),
    card("mastectomy-indicated", "extent", "reconstruct"),
    card("previous-radiotherapy", "prior-rt", "repeat-rt", "whole"),
    card("radiotherapy-after-bcs", "whole", "schedule", "implant", "rt-recurrence", "rt-death"),
    card("radiotherapy-omission", "omit", "omit-rates", "schedule", "debra-pending"),
    card("radiotherapy-after-mastectomy", "pmrt", "pmrt-low", "tailor-pending"),
    card("margins-and-second-operation", "margin", "margin-change", "share"),
    card("axilla-sentinel", "stage", "sample", "further", "discuss", "z0011", "axillary-control"),
    card("axilla-clearance", "clear", "arm", "needle-context"),
    card("axilla-unknown", "scan"),
    card("reconstruction-offer", "reconstruct", "timing", "trade"),
    card("reconstruction-declined", "reconstruct"),
    card("reconstruction-undecided", "timing", "trade", "delay"),
    card("reconstruction-after-conserving", "shape", "whole"),
    card("lymphoedema-whatever-you-choose", "arm-info", "arm-incidence", "arm"),
    card("ask-your-team", "share"),
  ],
};
