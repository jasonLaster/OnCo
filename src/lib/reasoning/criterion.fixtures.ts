import type { Rule } from "./criterion";

// Exact registry lines. No second-reader audit. Never load these as checked clinical data.
export const registryRules: Rule[] = [
  {
    "id": "paola-1-i-5",
    "subject": {
      "kind": "trial",
      "id": "paola-1"
    },
    "statedAs": "required",
    "criterion": {
      "all": [
        {
          "unless": {
            "rule": {
              "atom": "treatment",
              "agentOrClass": "bevacizumab",
              "combinedWith": "last 3 cycles of platinum-based chemotherapy",
              "window": "prior to randomization",
              "count": {
                "min": 3,
                "unit": "cycles"
              }
            },
            "except": {
              "all": [
                {
                  "atom": "finding",
                  "finding": "interval debulking surgery",
                  "values": [
                    "yes"
                  ]
                },
                {
                  "atom": "treatment",
                  "agentOrClass": "bevacizumab",
                  "combinedWith": "last 3 cycles of platinum-based chemotherapy",
                  "window": "prior to randomization",
                  "count": {
                    "min": 2,
                    "unit": "cycles"
                  }
                }
              ]
            }
          }
        },
        {
          "atom": "text",
          "text": "Bevacizumab treatment should be administered at a dose 15mg/kg q3 weeks up to a total of 15 months."
        }
      ]
    },
    "reach": {
      "kind": "all"
    },
    "source": {
      "kind": "registry",
      "ref": "NCT02477644",
      "path": "registry.text",
      "quote": "I-5. Patient must have received prior to randomization a minimum of 3 cycles of bevacizumab in combination with the 3 last cycles of platinum-based chemotherapy. Only in case of interval debulking surgery, it is allowed to realize only 2 cycles of bevacizumab in combination with the last 3 cycles of platinium-based chemotherapy. Bevacizumab treatment should be administered at a dose 15mg/kg q3 weeks up to a total of 15 months.",
      "quoteSha256": "0f69989a836b5a81530cde70f399326d91895b02c67666b0e5ef9319b6459c94"
    },
    "trust": "quoted",
    "lost": []
  },
  {
    "id": "aspria-residual",
    "subject": {
      "kind": "trial",
      "id": "nct04434040"
    },
    "statedAs": "required",
    "criterion": {
      "any": [
        {
          "atom": "finding",
          "finding": "pathologically confirmed residual invasive breast disease after neoadjuvant chemotherapy",
          "values": [
            "yes"
          ]
        },
        {
          "atom": "number",
          "quantity": "pathologically confirmed residual invasive disease in lymph node after neoadjuvant chemotherapy",
          "unit": "mm",
          "min": 2
        }
      ]
    },
    "reach": {
      "kind": "all"
    },
    "source": {
      "kind": "registry",
      "ref": "NCT04434040",
      "path": "registry.text",
      "quote": "* Pathologically confirmed residual invasive breast cancer, in the breast and/or lymph node(s), following neoadjuvant chemotherapy. In the absence of residual invasive disease in the breast, lymph node must contain at least 2mm of invasive disease.",
      "quoteSha256": "c486657bca73ab8af481c42ba4c1f280b6015a6481374861d41a075352c06cbd"
    },
    "trust": "quoted",
    "lost": []
  },
  {
    "id": "aspria-exclusion",
    "subject": {
      "kind": "trial",
      "id": "nct04434040"
    },
    "statedAs": "excluded",
    "criterion": {
      "not": {
        "any": [
          {
            "atom": "finding",
            "finding": "residual DCIS or LCIS alone without invasive cancer",
            "values": [
              "yes"
            ]
          },
          {
            "atom": "finding",
            "finding": "residual pathology",
            "values": [
              "pT0N0i",
              "pT0N1mic"
            ]
          }
        ]
      }
    },
    "reach": {
      "kind": "all"
    },
    "source": {
      "kind": "registry",
      "ref": "NCT04434040",
      "path": "registry.text",
      "quote": "* Residual DCIS or LCIS alone without invasive cancer OR pT0N0i and pT0N1mic residual disease",
      "quoteSha256": "ddd602f8c48a05781ef6fe963aa035ba73a384cec69cb32868262d77d5cd8a90"
    },
    "trust": "quoted",
    "lost": []
  },
  {
    "id": "keynote-024-central",
    "subject": {
      "kind": "trial",
      "id": "keynote-024-189"
    },
    "statedAs": "required",
    "criterion": {
      "atom": "finding",
      "finding": "PD-L1 strong by central IHC",
      "values": [
        "yes"
      ]
    },
    "reach": {
      "kind": "all"
    },
    "source": {
      "kind": "registry",
      "ref": "NCT02142738",
      "path": "registry.text",
      "quote": "* PD-L1 strong expressing tumor as determined by immunohistochemistry (IHC) at a central laboratory",
      "quoteSha256": "9fe003455e3f0f7cba5d95caad733b67f20a45166715676638c541a78cef1db9"
    },
    "trust": "quoted",
    "lost": []
  },
  {
    "id": "keynote-024-drivers",
    "subject": {
      "kind": "trial",
      "id": "keynote-024-189"
    },
    "statedAs": "excluded",
    "criterion": {
      "not": {
        "any": [
          {
            "atom": "finding",
            "finding": "EGFR sensitizing mutation",
            "values": [
              "yes"
            ]
          },
          {
            "atom": "finding",
            "finding": "ALK translocation",
            "values": [
              "yes"
            ]
          }
        ]
      }
    },
    "reach": {
      "kind": "all"
    },
    "source": {
      "kind": "registry",
      "ref": "NCT02142738",
      "path": "registry.text",
      "quote": "* EGFR sensitizing mutation and/or ALK translocation",
      "quoteSha256": "2490e904500df8b56cd5b6cf587c9dfdf893395eaae2cd7ff2762af29dbaf2c7"
    },
    "trust": "quoted",
    "lost": []
  }
];

// Requested test boundary. The registry line does not supply the percentage.
export const tps: Rule = { ...registryRules[3], id: "keynote-024-tps", trust: "inferred",
  criterion: { atom: "number", quantity: "PD-L1 TPS", unit: "%", min: 50 } };
