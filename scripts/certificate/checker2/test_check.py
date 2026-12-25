#!/usr/bin/env python3
"""Unit tests for checker2/check.py covering SHAPE, R1-R6, cycles, and CLI/--json."""

from __future__ import annotations

import copy
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any

CHECKER_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(CHECKER_DIR))

import check  # noqa: E402

VALID_SHA = "a" * 64


def make_claim(
    cid: str,
    *,
    tier: str = "high",
    premises: list[str] | None = None,
    disputes: list[str] | None = None,
    defeaters: list[dict[str, Any]] | None = None,
    refuters: list[dict[str, Any]] | None = None,
    kernel_status: str | None = "unchallenged",
) -> dict[str, Any]:
    return {
        "id": cid,
        "tier": tier,
        "premises": list(premises or []),
        "disputes": list(disputes or []),
        "defeaters": list(defeaters or []),
        "refuters": list(refuters or []),
        "kernelStatus": kernel_status,
    }


def make_refuter(
    result: str,
    *,
    relation: str = "opposes",
    harder: bool = False,
    gaps: list[str] | None = None,
    kernel_answered: bool = False,
) -> dict[str, Any]:
    return {
        "result": result,
        "relation": relation,
        "harder": harder,
        "gaps": list(gaps or []),
        "kernelAnswered": kernel_answered,
    }


def make_option(
    oid: str,
    *,
    arguments_for: list[str] | None = None,
    verdicts: list[str] | None = None,
) -> dict[str, Any]:
    v_list = verdicts if verdicts is not None else ["supported"]
    return {
        "id": oid,
        "argumentsFor": list(arguments_for or []),
        "branches": [{"index": i, "verdict": v} for i, v in enumerate(v_list)],
    }


def make_doc(
    *,
    claims: list[dict[str, Any]] | None = None,
    supports: dict[str, list[str]] | None = None,
    options: list[dict[str, Any]] | None = None,
    model: str = "model-test",
) -> dict[str, Any]:
    return {
        "format": "onco-cert-input-v1",
        "edition": {"seq": 1, "manifestSha256": VALID_SHA},
        "model": model,
        "claims": list(claims if claims is not None else [make_claim("c1")]),
        "supports": dict(supports or {}),
        "options": list(
            options
            if options is not None
            else [make_option("opt1", arguments_for=["c1"], verdicts=["supported"])]
        ),
    }


class TestCheckerRules(unittest.TestCase):
    # --- R1 & R2 (three ways of answering) ---

    def test_r1_tiers_indirect_direct_scoped(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    refuters=[
                        make_refuter("r-harder", harder=True, gaps=[]),
                        make_refuter("r-harder-gapped", harder=True, gaps=["clock"]),
                        make_refuter("r-scoped", harder=False, gaps=["population"]),
                    ],
                    kernel_status="qualified",
                )
            ]
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)
        refs = res.claims_recomputed["c1"]["refuters"]
        self.assertEqual(refs["r-harder"], {"tier": "indirect", "answered": False})
        self.assertEqual(
            refs["r-harder-gapped"], {"tier": "indirect", "answered": False}
        )
        self.assertEqual(refs["r-scoped"], {"tier": "scoped", "answered": False})
        self.assertFalse(res.claims_recomputed["c1"]["contradicted"])

    def test_r2_way1_answered_via_disputes(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    disputes=["r1"],
                    refuters=[make_refuter("r1", kernel_answered=True)],
                    kernel_status="answered",
                )
            ]
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)
        self.assertEqual(
            res.claims_recomputed["c1"]["refuters"]["r1"],
            {"tier": "direct", "answered": True},
        )
        self.assertFalse(res.claims_recomputed["c1"]["contradicted"])

    def test_r2_way2_answered_via_defeater_basis_result(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    defeaters=[
                        {"id": "d1", "basisResult": "r1", "basisClaim": None}
                    ],
                    refuters=[
                        make_refuter("r1", relation="excludes", kernel_answered=True)
                    ],
                    kernel_status="answered",
                )
            ]
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)
        self.assertTrue(res.claims_recomputed["c1"]["refuters"]["r1"]["answered"])
        self.assertFalse(res.claims_recomputed["c1"]["contradicted"])

    def test_r2_way3_answered_via_defeater_basis_claim_supports(self) -> None:
        # basisClaim k need not be in claims; its supports entry answers r1
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    defeaters=[
                        {"id": "d1", "basisResult": None, "basisClaim": "k-external"}
                    ],
                    refuters=[make_refuter("r1", kernel_answered=True)],
                    kernel_status="answered",
                )
            ],
            supports={"k-external": ["r0", "r1"]},
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)
        self.assertTrue(res.claims_recomputed["c1"]["refuters"]["r1"]["answered"])
        self.assertFalse(res.claims_recomputed["c1"]["contradicted"])

    def test_r2_quote_basis_defeater_does_not_answer(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    defeaters=[{"id": "d-quote", "basisResult": None, "basisClaim": None}],
                    refuters=[make_refuter("r1", kernel_answered=False)],
                    kernel_status="contradicted",
                )
            ],
            options=[make_option("opt1", arguments_for=["c1"], verdicts=["contested"])],
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)
        self.assertFalse(res.claims_recomputed["c1"]["refuters"]["r1"]["answered"])
        self.assertTrue(res.claims_recomputed["c1"]["contradicted"])

    # --- R4 accepting and rejecting cases ---

    def test_r4_accepting_contradicted_and_null_status(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c-contra",
                    refuters=[make_refuter("r1", kernel_answered=False)],
                    kernel_status="contradicted",
                ),
                make_claim("c-no-assertion", refuters=[], kernel_status=None),
            ],
            options=[
                make_option(
                    "opt1",
                    arguments_for=["c-contra", "c-no-assertion"],
                    verdicts=["contested"],
                )
            ],
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)

    def test_r4_rejecting_kernel_answered_mismatch(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    disputes=[],
                    refuters=[make_refuter("r1", harder=True, kernel_answered=True)],
                    kernel_status="qualified",
                )
            ]
        )
        res = check.check_document(doc)
        self.assertFalse(res.certified)
        self.assertEqual([v.rule for v in res.violations], ["R4"])
        self.assertIn("c1", res.violations[0].claim_ids)
        self.assertIn("r1", res.violations[0].result_ids)

    def test_r4_rejecting_kernel_status_mismatch(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    refuters=[make_refuter("r1", kernel_answered=False)],
                    kernel_status="unchallenged",
                )
            ],
            options=[make_option("opt1", arguments_for=["c1"], verdicts=["uncertain"])],
        )
        res = check.check_document(doc)
        self.assertFalse(res.certified)
        self.assertEqual([v.rule for v in res.violations], ["R4"])
        self.assertEqual(res.violations[0].claim_ids, ("c1",))

    def test_r4_rejecting_null_kernel_status_with_refuter(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    refuters=[make_refuter("r1", harder=True, kernel_answered=False)],
                    kernel_status=None,
                )
            ]
        )
        res = check.check_document(doc)
        self.assertFalse(res.certified)
        self.assertEqual([v.rule for v in res.violations], ["R4"])
        self.assertIn("c1", res.violations[0].claim_ids)

    # --- R5 accepting, rejecting, two-level premise veto, second-branch support ---

    def test_r5_accepting_contradicted_when_option_not_supported(self) -> None:
        doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    refuters=[make_refuter("r1", kernel_answered=False)],
                    kernel_status="contradicted",
                )
            ],
            options=[
                make_option(
                    "opt1",
                    arguments_for=["c1"],
                    verdicts=["ineligible", "contested", "uncertain", "undetermined"],
                )
            ],
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)
        self.assertFalse(res.options_recomputed["opt1"]["supportedOnAnyBranch"])

    def test_r5_rejecting_veto_through_two_levels_of_premises(self) -> None:
        # opt1 -> c0 -> p1 (level 1) -> p2 (level 2, contradicted)
        doc = make_doc(
            claims=[
                make_claim("c0", tier="low", premises=["p1"]),
                make_claim("p1", tier="moderate", premises=["p2"]),
                make_claim(
                    "p2",
                    tier="high",
                    refuters=[make_refuter("r-fatal", kernel_answered=False)],
                    kernel_status="contradicted",
                ),
            ],
            options=[make_option("opt1", arguments_for=["c0"], verdicts=["supported"])],
        )
        res = check.check_document(doc)
        self.assertFalse(res.certified)
        self.assertEqual([v.rule for v in res.violations], ["R5"])
        self.assertEqual(res.violations[0].option_ids, ("opt1",))
        self.assertEqual(res.violations[0].claim_ids, ("p2",))
        self.assertEqual(
            res.options_recomputed["opt1"]["premiseClosure"], ["c0", "p1", "p2"]
        )

    def test_r5_option_supported_only_on_second_branch_accept_and_reject(self) -> None:
        # Accepting when uncontradicted
        accept_doc = make_doc(
            claims=[make_claim("c1")],
            options=[
                make_option(
                    "opt-branch2",
                    arguments_for=["c1"],
                    verdicts=["ineligible", "supported"],
                )
            ],
        )
        accept_res = check.check_document(accept_doc)
        self.assertTrue(accept_res.certified, accept_res.violations)
        self.assertTrue(
            accept_res.options_recomputed["opt-branch2"]["supportedOnAnyBranch"]
        )

        # Rejecting when contradicted (second branch triggers R5 veto)
        reject_doc = make_doc(
            claims=[
                make_claim(
                    "c1",
                    refuters=[make_refuter("r1", kernel_answered=False)],
                    kernel_status="contradicted",
                )
            ],
            options=[
                make_option(
                    "opt-branch2",
                    arguments_for=["c1"],
                    verdicts=["ineligible", "supported"],
                )
            ],
        )
        reject_res = check.check_document(reject_doc)
        self.assertFalse(reject_res.certified)
        self.assertEqual([v.rule for v in reject_res.violations], ["R5"])
        self.assertEqual(reject_res.violations[0].option_ids, ("opt-branch2",))

    # --- R6 accepting, rejecting, and untested exemption in both directions ---

    def test_r6_accepting_weaker_or_equal_claim(self) -> None:
        doc = make_doc(
            claims=[
                make_claim("c-root", tier="very-low", premises=["p-low"]),
                make_claim("p-low", tier="low", premises=["p-mod"]),
                make_claim("p-mod", tier="moderate", premises=["p-mod2", "p-high"]),
                make_claim("p-mod2", tier="moderate"),
                make_claim("p-high", tier="high"),
            ],
            options=[make_option("opt1", arguments_for=["c-root"])],
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)

    def test_r6_rejecting_claim_more_certain_than_premise(self) -> None:
        doc = make_doc(
            claims=[
                make_claim("c-high", tier="high", premises=["p-mod"]),
                make_claim("p-mod", tier="moderate"),
            ],
            options=[make_option("opt1", arguments_for=["c-high"])],
        )
        res = check.check_document(doc)
        self.assertFalse(res.certified)
        self.assertEqual([v.rule for v in res.violations], ["R6"])
        self.assertEqual(res.violations[0].claim_ids, ("c-high", "p-mod"))

    def test_r6_premise_untested_under_graded_claim_accepted(self) -> None:
        doc = make_doc(
            claims=[
                make_claim("c-graded", tier="high", premises=["p-untested"]),
                make_claim("p-untested", tier="untested"),
            ],
            options=[make_option("opt1", arguments_for=["c-graded"])],
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)

    def test_r6_claim_untested_above_graded_premise_accepted(self) -> None:
        doc = make_doc(
            claims=[
                make_claim("c-untested", tier="untested", premises=["p-graded"]),
                make_claim("p-graded", tier="very-low"),
            ],
            options=[make_option("opt1", arguments_for=["c-untested"])],
        )
        res = check.check_document(doc)
        self.assertTrue(res.certified, res.violations)

    # --- Premise cycle cases ---

    def test_premise_cycle_safe_closure_accept_and_veto(self) -> None:
        # Cycle c1 -> c2 -> c3 -> c1 (plus self-loop c3 -> c3), all moderate
        cycle_doc = make_doc(
            claims=[
                make_claim("c1", tier="moderate", premises=["c2"]),
                make_claim("c2", tier="moderate", premises=["c3"]),
                make_claim("c3", tier="moderate", premises=["c1", "c3"]),
            ],
            options=[make_option("opt1", arguments_for=["c1"], verdicts=["supported"])],
        )
        res = check.check_document(cycle_doc)
        self.assertTrue(res.certified, res.violations)
        self.assertEqual(
            res.options_recomputed["opt1"]["premiseClosure"], ["c1", "c2", "c3"]
        )

        # Contradicting c3 in the cycle triggers R5 veto cleanly without infinite loop
        veto_cycle = copy.deepcopy(cycle_doc)
        veto_cycle["claims"][2]["refuters"] = [
            make_refuter("r-cyc", kernel_answered=False)
        ]
        veto_cycle["claims"][2]["kernelStatus"] = "contradicted"
        veto_res = check.check_document(veto_cycle)
        self.assertFalse(veto_res.certified)
        self.assertEqual([v.rule for v in veto_res.violations], ["R5"])
        self.assertEqual(veto_res.violations[0].claim_ids, ("c3",))

    # --- Strict SHAPE validation ---

    def test_shape_rejects_unknown_keys_types_enums_both_bases_and_duplicates(self) -> None:
        # 1. Unknown key
        bad_key = make_doc()
        bad_key["extraField"] = 123
        res = check.check_document(bad_key)
        self.assertFalse(res.certified)
        self.assertTrue(all(v.rule == "SHAPE" for v in res.violations))

        # 2. Wrong type (bool instead of int for edition.seq)
        bad_seq = make_doc()
        bad_seq["edition"]["seq"] = True
        res = check.check_document(bad_seq)
        self.assertFalse(res.certified)
        self.assertEqual(res.violations[0].rule, "SHAPE")

        # 3. Unknown tier / gap / relation / verdict
        for mutator in [
            lambda d: d["claims"][0].update({"tier": "gold"}),
            lambda d: d["claims"][0].update(
                {"refuters": [make_refuter("r1", gaps=["unknown-gap"])]}
            ),
            lambda d: d["claims"][0].update(
                {"refuters": [make_refuter("r1", relation="supports")]}
            ),
            lambda d: d["options"][0]["branches"][0].update({"verdict": "approved"}),
        ]:
            mutated = make_doc()
            mutator(mutated)
            res = check.check_document(mutated)
            self.assertFalse(res.certified)
            self.assertTrue(any(v.rule == "SHAPE" for v in res.violations))

        # 4. Defeater with both bases set
        both_bases = make_doc(
            claims=[
                make_claim(
                    "c1",
                    defeaters=[
                        {"id": "d1", "basisResult": "r1", "basisClaim": "c1"}
                    ],
                )
            ],
            supports={"c1": []},
        )
        res = check.check_document(both_bases)
        self.assertFalse(res.certified)
        self.assertEqual([v.rule for v in res.violations], ["SHAPE"])

        # 5. Duplicate claim IDs
        dup_claims = make_doc(claims=[make_claim("c1"), make_claim("c1")])
        res = check.check_document(dup_claims)
        self.assertFalse(res.certified)
        self.assertEqual([v.rule for v in res.violations], ["SHAPE"])

        # 6. Missing supports entry for basisClaim
        missing_supports = make_doc(
            claims=[
                make_claim(
                    "c1",
                    defeaters=[
                        {"id": "d1", "basisResult": None, "basisClaim": "k-missing"}
                    ],
                )
            ],
            supports={},
        )
        res = check.check_document(missing_supports)
        self.assertFalse(res.certified)
        self.assertEqual([v.rule for v in res.violations], ["SHAPE"])

    def test_cli_and_json_output(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            good_path = tmp_path / "cert-good.json"
            bad_path = tmp_path / "cert-bad.json"
            out_json = tmp_path / "out" / "report.json"

            good_path.write_text(json.dumps(make_doc()), encoding="utf-8")
            bad_doc = make_doc(
                claims=[
                    make_claim("c1", tier="high", premises=["c2"]),
                    make_claim("c2", tier="low"),
                ]
            )
            bad_path.write_text(json.dumps(bad_doc), encoding="utf-8")

            # Passing single certified file -> exit 0
            proc_good = subprocess.run(
                [
                    sys.executable,
                    "-I",
                    str(CHECKER_DIR / "check.py"),
                    str(good_path),
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc_good.returncode, 0, proc_good.stderr)
            self.assertEqual(proc_good.stdout.strip(), "cert-good.json CERTIFIED")

            # Passing directory with 1 certified and 1 failing -> exit 1 + --json
            proc_dir = subprocess.run(
                [
                    sys.executable,
                    "-I",
                    str(CHECKER_DIR / "check.py"),
                    str(tmp_path),
                    "--json",
                    str(out_json),
                ],
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc_dir.returncode, 1)
            lines = proc_dir.stdout.strip().splitlines()
            self.assertIn("cert-good.json CERTIFIED", lines)
            self.assertIn("cert-bad.json VIOLATIONS 1", lines)
            self.assertTrue(any("R6" in ln and "c1" in ln and "c2" in ln for ln in lines))

            report = json.loads(out_json.read_text(encoding="utf-8"))
            self.assertFalse(report["allCertified"])
            self.assertEqual(len(report["files"]), 2)
            by_file = {entry["file"]: entry for entry in report["files"]}
            self.assertFalse(by_file["cert-bad.json"]["certified"])
            self.assertTrue(by_file["cert-good.json"]["certified"])
            self.assertEqual(
                by_file["cert-bad.json"]["recomputed"]["options"]["opt1"],
                {"supportedOnAnyBranch": True, "premiseClosure": ["c1", "c2"]},
            )

    def test_r9_checked_safety_claim_rules_and_planted_errors(self) -> None:
        fixture = Path(__file__).resolve().parent.parent / "lean" / "fixture-v2.json"
        base = json.loads(fixture.read_text(encoding="utf-8"))
        # Baseline with a high-tier checked safety claim in against certifies.
        self.assertTrue(check.check_document(copy.deepcopy(base)).certified)

        # Planted errors: mutating safety trust, lostCount, kind, or removing safetyProfile must trigger R9.
        for label, mutate in (
            ("quoted-trust", lambda d: d["derivation"]["grades"]["fx-surgery-tox"]["safetyProfile"].update(trust="quoted")),
            ("nonzero-lost", lambda d: d["derivation"]["grades"]["fx-surgery-tox"]["safetyProfile"].update(lostCount=1)),
            ("non-safety-kind", lambda d: d["derivation"]["grades"]["fx-surgery-tox"].update(kind="rate")),
            ("missing-profile", lambda d: d["derivation"]["grades"]["fx-surgery-tox"].update(safetyProfile=None)),
        ):
            with self.subTest(case=label):
                mut = copy.deepcopy(base)
                mutate(mut)
                res = check.check_document(mut)
                self.assertFalse(res.certified)
                self.assertEqual([v.rule for v in res.violations], ["R9"])

        # Shape check: effect boolean must agree with kind == "effect".
        bad_shape = copy.deepcopy(base)
        bad_shape["derivation"]["grades"]["fx-surgery-os"]["effect"] = False
        res_shape = check.check_document(bad_shape)
        self.assertFalse(res_shape.certified)
        self.assertEqual([v.rule for v in res_shape.violations], ["SHAPE"])

    def test_r9_branch_scoped_arguments(self) -> None:
        fixture = Path(__file__).resolve().parent.parent / "lean" / "fixture-v2.json"
        base = json.loads(fixture.read_text(encoding="utf-8"))
        # Add a high-certainty opposing benefit claim to the option, but filter it out on branch 0
        # (matching requireClaimMatch: true on a non-matching branch).
        scoped = copy.deepcopy(base)
        scoped["derivation"]["cases"]["fx-opt-surgery"]["against"].append("fx-chemo-os")
        # Without branch scoping, the high-certainty opposing benefit claim breaks R9.
        res_unscoped = check.check_document(copy.deepcopy(scoped))
        self.assertFalse(res_unscoped.certified)
        self.assertEqual([v.rule for v in res_unscoped.violations], ["R9"])
        # With branch-scoped against excluding fx-chemo-os on branch 0, R9 certifies.
        scoped["derivation"]["cases"]["fx-opt-surgery"]["branches"][0]["against"] = ["fx-surgery-tox"]
        self.assertTrue(check.check_document(scoped).certified)
        # Branch-scoped against/argumentsFor must be subsets of the option's declared claims.
        bad_branch = copy.deepcopy(base)
        bad_branch["derivation"]["cases"]["fx-opt-surgery"]["branches"][0]["against"] = ["fx-chemo-os"]
        res_bad = check.check_document(bad_branch)
        self.assertFalse(res_bad.certified)
        self.assertEqual([v.rule for v in res_bad.violations], ["SHAPE"])


if __name__ == "__main__":
    unittest.main()
