export const snapshot = {
  "generated": "Dec 21, 2026 at 6:41 PM PT",
  "rows": [
    {
      "name": "Schema v3 & eval unification",
      "priority": 1,
      "state": "running",
      "problem": "Per-paper results, subgroups, protocol specs and decision gates were not held in one lossless shape, so the eval harness, Ask and the Explorer could not all read the same source. Until they do, an answer can differ by surface and a result can lose detail on the way in.",
      "goals": [
        {
          "text": "One v3 schema for results, ProtocolSpec and DecisionGate, with a lossless migration",
          "measure": "Every slice landed on fork/main after cross-lab review",
          "progress": {
            "done": 6,
            "total": 6,
            "hours": 0,
            "partial": false,
            "unit": "active hours (wall-clock of worker and review rounds; time spent waiting on the owner is not counted)"
          },
          "basis": []
        },
        {
          "text": "Evals, Ask and the Explorer all read that same shape",
          "measure": "Eval harness and Ask read the v3 registries; flagship eval trials carry ProtocolSpec and gates",
          "progress": {
            "done": 4,
            "total": 4,
            "hours": 0,
            "partial": false,
            "unit": "active hours (wall-clock of worker and review rounds; time spent waiting on the owner is not counted)"
          },
          "basis": []
        },
        {
          "text": "Final paired ablation run, result recorded, defects tracked",
          "measure": "Rule missed (-7 vs -5 needed); defects diagnosed; fixes tracked as POST",
          "progress": {
            "done": 6,
            "total": 7,
            "hours": null,
            "partial": true,
            "unit": "active hours (wall-clock of worker and review rounds; time spent waiting on the owner is not counted)"
          },
          "basis": []
        },
        {
          "text": "Content-ID keys and v3 facets live on the hosted Explorer",
          "measure": "Hosted sync done and a live Explorer check passes; evidence writers bound to a sequence token before unfrozen pool authoring resumes",
          "progress": {
            "done": 3,
            "total": 3,
            "hours": 0,
            "partial": false,
            "unit": "active hours (wall-clock of worker and review rounds; time spent waiting on the owner is not counted)"
          },
          "basis": []
        },
        {
          "text": "Published content gets a light independent check; deeper audits are rerun later",
          "measure": "Live pools 676-864 audited with serious-error fixes public, and the remaining pools audited before publication; deeper audits are rerun later",
          "progress": {
            "done": 3,
            "total": 5,
            "hours": 0.3,
            "partial": true,
            "unit": "active hours (wall-clock of worker and review rounds; time spent waiting on the owner is not counted)"
          },
          "basis": []
        }
      ],
      "nonGoals": [
        "Corpus-wide clinical backfill of v3-only fields (subgroup levels, baselines, gaps, rich ProtocolSpec beyond flagship trials)."
      ],
      "facts": [],
      "progress": {
        "done": 20,
        "total": 23,
        "hours": 0.3,
        "partial": true,
        "unit": "active hours (wall-clock of worker and review rounds; time spent waiting on the owner is not counted)"
      },
      "finish": "Schema v3 (lossless per-paper results, ProtocolSpec, DecisionGate) is the single source read by the eval harness, Ask and the Explorer, every slice is landed on fork/main after cross-lab review, a final paired ablation on core-24/complex/briefs shows no regression, and the Convex content-ID keys and v3 facets are live on the hosted Explorer; corpus-wide clinical backfill of v3-only fields (subgroup levels, baselines, gaps, rich ProtocolSpec beyond flagship trials) is NOT counted."
    },
    {
      "name": "Schema v4: formal knowledge representation",
      "priority": 3,
      "state": "done",
      "problem": "Our reasoning today is a crude engine over typed claims. Refutations (what would show a claim wrong, and which evidence does) are not first-class objects, and knowledge is not held in a form that can be checked formally. The Lean blog post the owner read shows a way to build refutations in as first-class citizens and to represent knowledge more formally. Separately, Schema v3 deliberately left out the corpus-wide backfill, and the post-wave audit showed published results can carry wrong figures that per-pool gates missed.",
      "goals": [
        {
          "text": "Write down what Schema v4 should be: refutations as first-class citizens and a more formal representation of the knowledge",
          "measure": "A short design memo that names the objects, how a refutation is stated and checked, what a formal representation adds over today's reasoning engine, and a small worked example on real OnCo claims",
          "progress": null,
          "basis": []
        },
        {
          "text": "Prove the idea on a small slice before committing the corpus",
          "measure": "One slice represented formally, with at least one refutation checked, compared with the current engine",
          "progress": null,
          "basis": []
        },
        {
          "text": "Fold in what Schema v3 left out",
          "measure": "Corpus backfill of v3-only fields; checks for each defect class the audit found; comparator and anchored-pair work",
          "progress": null,
          "basis": []
        }
      ],
      "nonGoals": [
        "Replacing Schema v3: v4 builds on it."
      ],
      "facts": [],
      "progress": null,
      "finish": null
    },
    {
      "name": "Evals & quality loop",
      "priority": 4,
      "state": "idle",
      "problem": "Changes to the corpus, the kernel or the schema can quietly make answers worse. Without regular eval runs and ablations there is no signal until a patient-facing answer is wrong.",
      "goals": [
        {
          "text": "Eval floors stay green on the live corpus and kernel",
          "measure": "No floor lowered or budget raised to pass; failures fixed at the cause",
          "progress": null,
          "basis": []
        },
        {
          "text": "Failures feed back into fixes",
          "measure": "Each failing case is diagnosed and either fixed or recorded with a reason",
          "progress": null,
          "basis": []
        },
        {
          "text": "Eval load is metered on its own",
          "measure": "Eval runs tagged and costed separately from other computing work (not built yet)",
          "progress": null,
          "basis": []
        }
      ],
      "nonGoals": [
        "Broad new eval suites beyond what Schema v3 and Translation need right now."
      ],
      "facts": [],
      "progress": null,
      "finish": null
    },
    {
      "name": "Structured reasoning & feedback loop",
      "priority": 5,
      "state": "idle",
      "problem": "Heavy local checks (for example typecheck) cost time, and decision aids can drift out of date. The owner wants quick wins here, not a programme.",
      "goals": [
        {
          "text": "Quick, high-leverage wins that save resources",
          "measure": "Each win measured before and after",
          "progress": null,
          "basis": []
        },
        {
          "text": "Decision aids stay correct",
          "measure": "Fixes land when an aid is found wrong",
          "progress": null,
          "basis": []
        }
      ],
      "nonGoals": [
        "A broad reasoning or feedback-loop programme for now."
      ],
      "facts": [],
      "progress": null,
      "finish": null
    },
    {
      "name": "Ingestion",
      "priority": 6,
      "state": "running",
      "problem": "Phase 3 trial results have to be in the graph, verified against the source text, before the product can cite them. 583 papers sit in the Phase 3 full-text queue.",
      "goals": [
        {
          "text": "Every queued paper has a landed extraction or a documented exclusion",
          "measure": "583 of 583 papers",
          "progress": {
            "done": 3,
            "total": 6,
            "hours": 7.08,
            "partial": false,
            "unit": "wall-clock hours"
          },
          "basis": [
            "Measured 65 pools in 5.67 h from first assignment to landing of pool 864, including integration at up to four workers. Estimates exclude pauses and assume the same throughput resumes."
          ]
        },
        {
          "text": "Verification is reconciled and Explorer coverage is recorded",
          "measure": "Every result-bearing paper has Explorer article coverage or a recorded source gap",
          "progress": {
            "done": 0,
            "total": 1,
            "hours": null,
            "partial": true,
            "unit": "wall-clock hours"
          },
          "basis": [
            "No measured final reconciliation for this queue."
          ]
        }
      ],
      "nonGoals": [
        "Growing throughput before the schema is settled"
      ],
      "facts": [
        {
          "label": "Verified results landed",
          "value": "2,683 across 253 papers (21 batches), as of this morning",
          "date": "2026-12-21"
        },
        {
          "label": "Phase 3 full-text queue",
          "value": "260 of 583 processed, 323 left (manager, 10:15 AM PT)",
          "date": "2026-12-21"
        }
      ],
      "progress": {
        "done": 3,
        "total": 7,
        "hours": 7.08,
        "partial": true,
        "unit": "wall-clock hours"
      },
      "finish": "All 583 Phase 3 full-text queue papers have a landed extraction or documented exclusion, with verification reconciled and Explorer article coverage or source gaps recorded for every result-bearing paper."
    },
    {
      "name": "Translation",
      "priority": 7,
      "state": "snoozed",
      "problem": "A trial result does not automatically apply to a given patient. Without typed claims saying what a result does and does not transfer to, per cancer family, the product can imply an applicability the evidence does not support.",
      "goals": [
        {
          "text": "Every slice has typed translation claims, with no unbridged absences",
          "measure": "72 of 72 slices; 0 unbridged absences",
          "progress": {
            "done": 2,
            "total": 2,
            "hours": 0,
            "partial": false,
            "unit": "wall-clock hours"
          },
          "basis": []
        },
        {
          "text": "Every enrolment-envelope hotspot is covered by a claim or has a written reason",
          "measure": "0 open hotspots",
          "progress": {
            "done": 3,
            "total": 3,
            "hours": 0,
            "partial": false,
            "unit": "wall-clock hours"
          },
          "basis": []
        },
        {
          "text": "Every competing option pair is covered by a claim or has a written reason",
          "measure": "0 open competing pairs",
          "progress": {
            "done": 2,
            "total": 2,
            "hours": 0,
            "partial": false,
            "unit": "wall-clock hours"
          },
          "basis": []
        },
        {
          "text": "The claims are live and the weakest ones have been read",
          "measure": "Live Explorer edition shows them; the 12 weakest claims and a sample of skip reasons reviewed",
          "progress": {
            "done": 2,
            "total": 2,
            "hours": 0,
            "partial": false,
            "unit": "wall-clock hours"
          },
          "basis": []
        }
      ],
      "nonGoals": [
        "Anchored indirect comparison pairs (404) and randomised HRs with an empty comparator (511): optional, not part of the finish line."
      ],
      "facts": [
        {
          "label": "Wave 5",
          "value": "5A to 5E landed; Edition 40 live (403 translation claims, 72 of 72 slices, 0 unbridged absences)",
          "date": "2026-12-21"
        }
      ],
      "progress": {
        "done": 9,
        "total": 9,
        "hours": 0,
        "partial": false,
        "unit": "wall-clock hours"
      },
      "finish": "Translation is finished when every slice has typed translation claims (done, 72/72), there are 0 unbridged absences (done), every enrolment-envelope hotspot is covered by a claim or has a written reason (done: 0 open; 581 claims, 165 triaged, 15 written skips), every competing option pair is covered by a claim or has a written reason (done: 0 open; 375 closed by claim, 254 written skips), and the live Explorer shows it (done: Edition 42, 1,142 typed claims). Anchored indirect pairs (404) and the 511 empty-comparator HRs are optional."
    },
    {
      "name": "Claims Explorer & product UI",
      "priority": 8,
      "state": "snoozed",
      "problem": "The Explorer is where patients and carers read the evidence. Its design and content must put them first, and the content has to come from the same source of truth as the rest of the product.",
      "goals": [
        {
          "text": "A patient- and carer-first Explorer",
          "measure": "Reviewed on the live Explorer against the design direction",
          "progress": null,
          "basis": []
        },
        {
          "text": "Evals reports, decision report and unified representation shown in the Explorer",
          "measure": "Each page live",
          "progress": null,
          "basis": []
        },
        {
          "text": "Content served from Convex",
          "measure": "Live edition matches the materialized edition",
          "progress": null,
          "basis": []
        }
      ],
      "nonGoals": [
        "Marketing pages (see Marketing, docs & outreach)."
      ],
      "facts": [],
      "progress": null,
      "finish": null
    },
    {
      "name": "Experiments & bets",
      "priority": 9,
      "state": "snoozed",
      "problem": "Some ideas may become product but are not ready to be committed to: argument-graph hypotheses and an MRI eval experiment.",
      "goals": [
        {
          "text": "Decide whether each experiment earns a place in the product",
          "measure": "A written keep or drop for each, with evidence",
          "progress": null,
          "basis": []
        }
      ],
      "nonGoals": [],
      "facts": [],
      "progress": null,
      "finish": null
    },
    {
      "name": "Portfolio manager",
      "priority": 10,
      "state": "running",
      "problem": "Without a manager, workstreams stall and nobody can see where things stand.",
      "goals": [
        {
          "text": "Every workstream with open work keeps moving at the right pace",
          "measure": "No top-3 workstream sits idle with open work",
          "progress": null,
          "basis": []
        },
        {
          "text": "Every decision is logged and reasoned",
          "measure": "Changelog entry for each action",
          "progress": null,
          "basis": []
        }
      ],
      "nonGoals": [
        "Doing the product work itself; its load falls as the other workstreams near done."
      ],
      "facts": [],
      "progress": null,
      "finish": null
    },
    {
      "name": "Marketing, docs & outreach",
      "priority": 12,
      "state": "done",
      "problem": "People who could use or fund OnCo need clear public pages and docs. This runs at lower priority than Schema v3 and Translation.",
      "goals": [
        {
          "text": "Clear hero copy and docs on oncobase.io and onco.jlast.io",
          "measure": "Copy and docs reviewed by the owner",
          "progress": null,
          "basis": []
        },
        {
          "text": "Claims pages and outreach material",
          "measure": "Pages live, every claim sourced",
          "progress": null,
          "basis": []
        }
      ],
      "nonGoals": [
        "Anything that takes resources from Schema v3, Translation or Ingestion."
      ],
      "facts": [],
      "progress": null,
      "finish": null
    }
  ]
};
