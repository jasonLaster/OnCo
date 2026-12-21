# Wave 90 • L1 and L5 priority corrections

Ten findings across seven papers affect 13 results, four entities and one claim. The paired guard files record evidence and revision hashes. This receipt covers Git staging only. Hosted publication requires separate clearance and verification.

## Checks on 21 December 2026

- Materialized Edition 43 (`e111d3826fdcacae778cf279bf96bc430491ebe3b2c7081a26432b6c6842708f`) on translation base `c4a7ab797`. All 18 before and after hashes matched the edition writer inputs.
- All 13 results and seven paper reviews passed. The digest check matched 26 XML spans with zero problems. Manual review of Table S9 for 41832987-tumour-23 confirmed 354/1632 (21.7%). The conflicting prose figure remains documented.
- Modal `20261221-150344-t3-iqm-ed43-p1-modal-df28` ($0.0335) flagged a derived count and inconsistent group labels. Removed the derived statement and moved clarifications into population descriptions.
- Modal `20261221-151004-t3-iqm-p1-ed44-modal-0870` ($0.0213) passed validate, gates (92/92) and reviews. Combined estimate was $0.0548.

## Publication scope

When cleared, check the Edition 43 base and apply only these two files to the writer. Exclude all other pool bundles. Do not use pool-promote. Verify the published records with the overlay unset.

```sh
ONCO_POOL_OVERLAY=src/data/corrections/w90-l1/p1.bundle.json,src/data/corrections/w90-l1/q1-l5-p1.bundle.json
```

## Guarded records

```
paper-result 31573078-eq5d-vas-maintenance
paper-result 31492766-erse-rr-crc-cetuximab
claim 31573078-eq5d-vas-maintenance-claim
entity paper-sympatico-sri-jho-2021
paper-result 37681577-neoadj-pcr
paper-result 37681577-treatment-related-death
paper-result 32130895-rs3366-tfh-gwas
paper-result 32130895-rs4819959-th17-gwas
paper-result 32130895-ra-prs-cd8-tcells
paper-result 32130895-ra-prs-lymphocytes
paper-result 32130895-ra-prs-macrophages
paper-result 32130895-ra-prs-lymphocytes-minus-cd8
paper-result 33268821-pcr-by-immune-state-transition
paper-result 33268821-tn-ie-til-pcr
paper-result 41832987-tumour-23
entity paper-mason-cochrane-platinum-early-tnbc-2023
entity paper-shahamatdar-germline-immune-infiltration-tcga-2020
entity paper-park-nac-dynamic-immune-breast-2020
```
