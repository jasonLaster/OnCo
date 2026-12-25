#!/usr/bin/env python3
"""Independent checker for v1 and v2 decision-model certificates.

Implements strict SHAPE validation and rules R1-R6 directly from CONTRACT-v1.md
using only the Python 3 standard library.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from derivation import unpack, validate_extension

EXPECTED_FORMAT = "onco-cert-input-v1"
SHA256_RE = re.compile(r"^[0-9a-f]{64}$")

VALID_TIERS = frozenset({"high", "moderate", "low", "very-low", "untested"})
TIER_CERTAINTY: dict[str, int] = {
    "high": 4,
    "moderate": 3,
    "low": 2,
    "very-low": 1,
}

VALID_RELATIONS = frozenset({"opposes", "excludes"})
VALID_GAPS = frozenset(
    {
        "population",
        "endpoint",
        "comparison",
        "clock",
        "assay",
        "same-study",
        "design",
        "analysis",
    }
)
VALID_KERNEL_STATUSES = frozenset(
    {
        "contradicted",
        "answered",
        "qualified",
        "corroborated",
        "unconfirmed",
        "searched",
        "unchallenged",
    }
)
VALID_VERDICTS = frozenset(
    {"supported", "uncertain", "contested", "not-supported", "undetermined", "ineligible"}
)

TOP_LEVEL_KEYS = frozenset(
    {"format", "edition", "model", "claims", "supports", "options"}
)
EDITION_KEYS = frozenset({"seq", "manifestSha256"})
CLAIM_KEYS = frozenset(
    {"id", "tier", "premises", "disputes", "defeaters", "refuters", "kernelStatus"}
)
DEFEATER_KEYS = frozenset({"id", "basisResult", "basisClaim"})
REFUTER_KEYS = frozenset({"result", "relation", "harder", "gaps", "kernelAnswered"})
OPTION_KEYS = frozenset({"id", "argumentsFor", "branches"})
BRANCH_KEYS = frozenset({"index", "verdict"})


@dataclass(frozen=True)
class Violation:
    rule: str
    reason: str
    claim_ids: tuple[str, ...] = ()
    option_ids: tuple[str, ...] = ()
    result_ids: tuple[str, ...] = ()
    defeater_ids: tuple[str, ...] = ()

    def format_line(self) -> str:
        parts: list[str] = []
        for cid in self.claim_ids:
            parts.append(f"claim={cid}")
        for oid in self.option_ids:
            parts.append(f"option={oid}")
        for rid in self.result_ids:
            parts.append(f"result={rid}")
        for did in self.defeater_ids:
            parts.append(f"defeater={did}")
        ids_str = f" [{', '.join(parts)}]" if parts else ""
        clean_reason = " ".join(self.reason.splitlines()).strip()
        return f"  {self.rule}{ids_str}: {clean_reason}"

    def to_dict(self) -> dict[str, Any]:
        return {
            "rule": self.rule,
            "claimIds": list(self.claim_ids),
            "optionIds": list(self.option_ids),
            "resultIds": list(self.result_ids),
            "defeaterIds": list(self.defeater_ids),
            "reason": self.reason,
        }


@dataclass
class FileCheckResult:
    display_name: str
    path: str
    model: str | None = None
    certified: bool = False
    violations: list[Violation] = field(default_factory=list)
    claims_recomputed: dict[str, dict[str, Any]] = field(default_factory=dict)
    options_recomputed: dict[str, dict[str, Any]] = field(default_factory=dict)

    def to_dict(self) -> dict[str, Any]:
        return {
            "file": self.display_name,
            "path": self.path,
            "model": self.model,
            "certified": self.certified,
            "violations": [v.to_dict() for v in self.violations],
            "recomputed": {
                "claims": self.claims_recomputed,
                "options": self.options_recomputed,
            },
        }


def _is_strict_int(value: Any) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _is_valid_id(value: Any) -> bool:
    return isinstance(value, str) and len(value) > 0 and value == value.strip()


def _parse_json_strict(raw_text: str) -> tuple[Any, list[str]]:
    duplicate_key_errors: list[str] = []

    def pairs_hook(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
        obj: dict[str, Any] = {}
        seen: set[str] = set()
        for k, v in pairs:
            if k in seen:
                duplicate_key_errors.append(f"duplicate JSON object key {k!r}")
            else:
                seen.add(k)
            obj[k] = v
        return obj

    def reject_constant(const: str) -> Any:
        raise ValueError(f"non-standard JSON constant {const!r}")

    data = json.loads(
        raw_text,
        object_pairs_hook=pairs_hook,
        parse_constant=reject_constant,
    )
    return data, duplicate_key_errors


def _check_exact_keys(
    obj: dict[str, Any],
    expected: frozenset[str],
    context: str,
    violations: list[Violation],
    *,
    claim_ids: tuple[str, ...] = (),
    option_ids: tuple[str, ...] = (),
    defeater_ids: tuple[str, ...] = (),
) -> bool:
    actual = set(obj.keys())
    missing = sorted(expected - actual)
    extra = sorted(actual - expected)
    ok = True
    if missing:
        ok = False
        violations.append(
            Violation(
                rule="SHAPE",
                reason=f"{context}: missing required key(s): {', '.join(missing)}",
                claim_ids=claim_ids,
                option_ids=option_ids,
                defeater_ids=defeater_ids,
            )
        )
    if extra:
        ok = False
        violations.append(
            Violation(
                rule="SHAPE",
                reason=f"{context}: unknown key(s): {', '.join(extra)}",
                claim_ids=claim_ids,
                option_ids=option_ids,
                defeater_ids=defeater_ids,
            )
        )
    return ok


def _validate_id_list(
    value: Any,
    context: str,
    violations: list[Violation],
    *,
    claim_ids: tuple[str, ...] = (),
    option_ids: tuple[str, ...] = (),
) -> list[str] | None:
    if not isinstance(value, list):
        violations.append(
            Violation(
                rule="SHAPE",
                reason=f"{context}: expected array, got {type(value).__name__}",
                claim_ids=claim_ids,
                option_ids=option_ids,
            )
        )
        return None
    seen: set[str] = set()
    out: list[str] = []
    valid = True
    for idx, item in enumerate(value):
        if not _is_valid_id(item):
            valid = False
            violations.append(
                Violation(
                    rule="SHAPE",
                    reason=f"{context}[{idx}]: expected non-empty trimmed string id",
                    claim_ids=claim_ids,
                    option_ids=option_ids,
                )
            )
            continue
        if item in seen:
            valid = False
            violations.append(
                Violation(
                    rule="SHAPE",
                    reason=f"{context}: duplicate id {item!r}",
                    claim_ids=claim_ids,
                    option_ids=option_ids,
                )
            )
            continue
        seen.add(item)
        out.append(item)
    return out if valid else None


def validate_shape(data: Any) -> tuple[list[Violation], str | None]:
    """Strictly validate input JSON against CONTRACT-v1.md shape rules."""
    violations: list[Violation] = []

    if not isinstance(data, dict):
        violations.append(
            Violation(
                rule="SHAPE",
                reason=f"root: expected JSON object, got {type(data).__name__}",
            )
        )
        return violations, None

    _check_exact_keys(data, TOP_LEVEL_KEYS, "root", violations)

    model_val = data.get("model")
    model_id: str | None = None
    if "model" in data:
        if not _is_valid_id(model_val) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", model_val):
            violations.append(
                Violation(
                    rule="SHAPE",
                    reason="model: expected safe filename id",
                )
            )
        else:
            model_id = model_val

    if "format" in data and data["format"] != EXPECTED_FORMAT:
        violations.append(
            Violation(
                rule="SHAPE",
                reason=f"format: expected {EXPECTED_FORMAT!r}, got {data['format']!r}",
            )
        )

    if "edition" in data:
        edition = data["edition"]
        if not isinstance(edition, dict):
            violations.append(
                Violation(
                    rule="SHAPE",
                    reason=f"edition: expected object, got {type(edition).__name__}",
                )
            )
        else:
            _check_exact_keys(edition, EDITION_KEYS, "edition", violations)
            if "seq" in edition:
                seq = edition["seq"]
                if not _is_strict_int(seq) or seq < 0:
                    violations.append(
                        Violation(
                            rule="SHAPE",
                            reason=f"edition.seq: expected non-negative integer, got {seq!r}",
                        )
                    )
            if "manifestSha256" in edition:
                sha = edition["manifestSha256"]
                if not isinstance(sha, str) or SHA256_RE.match(sha) is None:
                    violations.append(
                        Violation(
                            rule="SHAPE",
                            reason="edition.manifestSha256: expected 64 lowercase hex characters",
                        )
                    )

    supports_keys: set[str] = set()
    supports_valid = False
    if "supports" in data:
        supports = data["supports"]
        if not isinstance(supports, dict):
            violations.append(
                Violation(
                    rule="SHAPE",
                    reason=f"supports: expected object, got {type(supports).__name__}",
                )
            )
        else:
            supports_valid = True
            for k, v in supports.items():
                if not _is_valid_id(k):
                    violations.append(
                        Violation(
                            rule="SHAPE",
                            reason=f"supports key {k!r}: expected non-empty trimmed string claim id",
                        )
                    )
                    continue
                supports_keys.add(k)
                _validate_id_list(
                    v,
                    f"supports[{k!r}]",
                    violations,
                    claim_ids=(k,),
                )

    claim_ids_seen: set[str] = set()
    premises_to_check: list[tuple[str, list[str]]] = []
    basis_claims_to_check: list[tuple[str, str, str]] = []
    global_defeater_defs: dict[str, tuple[str | None, str | None]] = {}

    if "claims" in data:
        claims = data["claims"]
        if not isinstance(claims, list):
            violations.append(
                Violation(
                    rule="SHAPE",
                    reason=f"claims: expected array, got {type(claims).__name__}",
                )
            )
        else:
            for idx, claim in enumerate(claims):
                ctx = f"claims[{idx}]"
                if not isinstance(claim, dict):
                    violations.append(
                        Violation(
                            rule="SHAPE",
                            reason=f"{ctx}: expected object, got {type(claim).__name__}",
                        )
                    )
                    continue

                raw_cid = claim.get("id")
                cid_tuple: tuple[str, ...] = ()
                cid_str: str | None = None
                if "id" in claim:
                    if not _is_valid_id(raw_cid):
                        violations.append(
                            Violation(
                                rule="SHAPE",
                                reason=f"{ctx}.id: expected non-empty trimmed string id",
                            )
                        )
                    else:
                        cid_str = raw_cid
                        cid_tuple = (cid_str,)
                        if cid_str in claim_ids_seen:
                            violations.append(
                                Violation(
                                    rule="SHAPE",
                                    reason=f"claims: duplicate claim id {cid_str!r}",
                                    claim_ids=cid_tuple,
                                )
                            )
                        else:
                            claim_ids_seen.add(cid_str)

                _check_exact_keys(
                    claim,
                    CLAIM_KEYS,
                    ctx,
                    violations,
                    claim_ids=cid_tuple,
                )

                if "tier" in claim:
                    tier = claim["tier"]
                    if not isinstance(tier, str) or tier not in VALID_TIERS:
                        violations.append(
                            Violation(
                                rule="SHAPE",
                                reason=f"{ctx}.tier: invalid tier {tier!r}",
                                claim_ids=cid_tuple,
                            )
                        )

                if "premises" in claim:
                    p_list = _validate_id_list(
                        claim["premises"],
                        f"{ctx}.premises",
                        violations,
                        claim_ids=cid_tuple,
                    )
                    if p_list is not None and cid_str is not None:
                        premises_to_check.append((cid_str, p_list))

                if "disputes" in claim:
                    _validate_id_list(
                        claim["disputes"],
                        f"{ctx}.disputes",
                        violations,
                        claim_ids=cid_tuple,
                    )

                if "defeaters" in claim:
                    defeaters = claim["defeaters"]
                    if not isinstance(defeaters, list):
                        violations.append(
                            Violation(
                                rule="SHAPE",
                                reason=f"{ctx}.defeaters: expected array, got {type(defeaters).__name__}",
                                claim_ids=cid_tuple,
                            )
                        )
                    else:
                        defeater_ids_on_claim: set[str] = set()
                        for d_idx, defeater in enumerate(defeaters):
                            d_ctx = f"{ctx}.defeaters[{d_idx}]"
                            if not isinstance(defeater, dict):
                                violations.append(
                                    Violation(
                                        rule="SHAPE",
                                        reason=f"{d_ctx}: expected object, got {type(defeater).__name__}",
                                        claim_ids=cid_tuple,
                                    )
                                )
                                continue

                            raw_did = defeater.get("id")
                            did_tuple: tuple[str, ...] = ()
                            did_str: str | None = None
                            if "id" in defeater:
                                if not _is_valid_id(raw_did):
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{d_ctx}.id: expected non-empty trimmed string id",
                                            claim_ids=cid_tuple,
                                        )
                                    )
                                else:
                                    did_str = raw_did
                                    did_tuple = (did_str,)
                                    if did_str in defeater_ids_on_claim:
                                        violations.append(
                                            Violation(
                                                rule="SHAPE",
                                                reason=f"{ctx}.defeaters: duplicate defeater id {did_str!r}",
                                                claim_ids=cid_tuple,
                                                defeater_ids=did_tuple,
                                            )
                                        )
                                    else:
                                        defeater_ids_on_claim.add(did_str)

                            _check_exact_keys(
                                defeater,
                                DEFEATER_KEYS,
                                d_ctx,
                                violations,
                                claim_ids=cid_tuple,
                                defeater_ids=did_tuple,
                            )

                            br_ok = False
                            bc_ok = False
                            br_val: str | None = None
                            bc_val: str | None = None
                            if "basisResult" in defeater:
                                br = defeater["basisResult"]
                                if br is not None and not _is_valid_id(br):
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{d_ctx}.basisResult: expected string id or null",
                                            claim_ids=cid_tuple,
                                            defeater_ids=did_tuple,
                                        )
                                    )
                                else:
                                    br_ok = True
                                    br_val = br
                            if "basisClaim" in defeater:
                                bc = defeater["basisClaim"]
                                if bc is not None and not _is_valid_id(bc):
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{d_ctx}.basisClaim: expected string id or null",
                                            claim_ids=cid_tuple,
                                            defeater_ids=did_tuple,
                                        )
                                    )
                                else:
                                    bc_ok = True
                                    bc_val = bc

                            if br_ok and bc_ok:
                                if br_val is not None and bc_val is not None:
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{d_ctx}: defeater cannot set both basisResult and basisClaim",
                                            claim_ids=cid_tuple,
                                            result_ids=(br_val,),
                                            defeater_ids=did_tuple,
                                        )
                                    )
                                if did_str is not None:
                                    sig = (br_val, bc_val)
                                    prev_sig = global_defeater_defs.get(did_str)
                                    if prev_sig is None:
                                        global_defeater_defs[did_str] = sig
                                    elif prev_sig != sig:
                                        violations.append(
                                            Violation(
                                                rule="SHAPE",
                                                reason=f"{d_ctx}: defeater id {did_str!r} appears across claims with conflicting bases",
                                                claim_ids=cid_tuple,
                                                defeater_ids=did_tuple,
                                            )
                                        )
                                if bc_val is not None:
                                    basis_claims_to_check.append(
                                        (cid_str or f"claims[{idx}]", did_str or f"defeaters[{d_idx}]", bc_val)
                                    )

                if "refuters" in claim:
                    refuters = claim["refuters"]
                    if not isinstance(refuters, list):
                        violations.append(
                            Violation(
                                rule="SHAPE",
                                reason=f"{ctx}.refuters: expected array, got {type(refuters).__name__}",
                                claim_ids=cid_tuple,
                            )
                        )
                    else:
                        refuter_results_seen: set[str] = set()
                        for r_idx, refuter in enumerate(refuters):
                            r_ctx = f"{ctx}.refuters[{r_idx}]"
                            if not isinstance(refuter, dict):
                                violations.append(
                                    Violation(
                                        rule="SHAPE",
                                        reason=f"{r_ctx}: expected object, got {type(refuter).__name__}",
                                        claim_ids=cid_tuple,
                                    )
                                )
                                continue

                            _check_exact_keys(
                                refuter,
                                REFUTER_KEYS,
                                r_ctx,
                                violations,
                                claim_ids=cid_tuple,
                            )

                            rid_tuple: tuple[str, ...] = ()
                            if "result" in refuter:
                                res = refuter["result"]
                                if not _is_valid_id(res):
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{r_ctx}.result: expected non-empty trimmed string id",
                                            claim_ids=cid_tuple,
                                        )
                                    )
                                else:
                                    rid_tuple = (res,)
                                    if res in refuter_results_seen:
                                        violations.append(
                                            Violation(
                                                rule="SHAPE",
                                                reason=f"{ctx}.refuters: duplicate refuter result id {res!r}",
                                                claim_ids=cid_tuple,
                                                result_ids=rid_tuple,
                                            )
                                        )
                                    else:
                                        refuter_results_seen.add(res)

                            if "relation" in refuter:
                                rel = refuter["relation"]
                                if not isinstance(rel, str) or rel not in VALID_RELATIONS:
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{r_ctx}.relation: invalid relation {rel!r}",
                                            claim_ids=cid_tuple,
                                            result_ids=rid_tuple,
                                        )
                                    )

                            if "harder" in refuter:
                                if not isinstance(refuter["harder"], bool):
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{r_ctx}.harder: expected boolean",
                                            claim_ids=cid_tuple,
                                            result_ids=rid_tuple,
                                        )
                                    )

                            if "gaps" in refuter:
                                gaps = refuter["gaps"]
                                if not isinstance(gaps, list):
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{r_ctx}.gaps: expected array, got {type(gaps).__name__}",
                                            claim_ids=cid_tuple,
                                            result_ids=rid_tuple,
                                        )
                                    )
                                else:
                                    gaps_seen: set[str] = set()
                                    for g_idx, gap in enumerate(gaps):
                                        if not isinstance(gap, str) or gap not in VALID_GAPS:
                                            violations.append(
                                                Violation(
                                                    rule="SHAPE",
                                                    reason=f"{r_ctx}.gaps[{g_idx}]: invalid gap {gap!r}",
                                                    claim_ids=cid_tuple,
                                                    result_ids=rid_tuple,
                                                )
                                            )
                                        elif gap in gaps_seen:
                                            violations.append(
                                                Violation(
                                                    rule="SHAPE",
                                                    reason=f"{r_ctx}.gaps: duplicate gap {gap!r}",
                                                    claim_ids=cid_tuple,
                                                    result_ids=rid_tuple,
                                                )
                                            )
                                        else:
                                            gaps_seen.add(gap)

                            if "kernelAnswered" in refuter:
                                if not isinstance(refuter["kernelAnswered"], bool):
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{r_ctx}.kernelAnswered: expected boolean",
                                            claim_ids=cid_tuple,
                                            result_ids=rid_tuple,
                                        )
                                    )

                if "kernelStatus" in claim:
                    ks = claim["kernelStatus"]
                    if ks is not None and (
                        not isinstance(ks, str) or ks not in VALID_KERNEL_STATUSES
                    ):
                        violations.append(
                            Violation(
                                rule="SHAPE",
                                reason=f"{ctx}.kernelStatus: invalid kernelStatus {ks!r}",
                                claim_ids=cid_tuple,
                            )
                        )

    args_for_to_check: list[tuple[str, list[str]]] = []
    if "options" in data:
        options = data["options"]
        if not isinstance(options, list):
            violations.append(
                Violation(
                    rule="SHAPE",
                    reason=f"options: expected array, got {type(options).__name__}",
                )
            )
        else:
            option_ids_seen: set[str] = set()
            for o_idx, option in enumerate(options):
                o_ctx = f"options[{o_idx}]"
                if not isinstance(option, dict):
                    violations.append(
                        Violation(
                            rule="SHAPE",
                            reason=f"{o_ctx}: expected object, got {type(option).__name__}",
                        )
                    )
                    continue

                raw_oid = option.get("id")
                oid_tuple: tuple[str, ...] = ()
                oid_str: str | None = None
                if "id" in option:
                    if not _is_valid_id(raw_oid):
                        violations.append(
                            Violation(
                                rule="SHAPE",
                                reason=f"{o_ctx}.id: expected non-empty trimmed string id",
                            )
                        )
                    else:
                        oid_str = raw_oid
                        oid_tuple = (oid_str,)
                        if oid_str in option_ids_seen:
                            violations.append(
                                Violation(
                                    rule="SHAPE",
                                    reason=f"options: duplicate option id {oid_str!r}",
                                    option_ids=oid_tuple,
                                )
                            )
                        else:
                            option_ids_seen.add(oid_str)

                _check_exact_keys(
                    option,
                    OPTION_KEYS,
                    o_ctx,
                    violations,
                    option_ids=oid_tuple,
                )

                if "argumentsFor" in option:
                    af_list = _validate_id_list(
                        option["argumentsFor"],
                        f"{o_ctx}.argumentsFor",
                        violations,
                        option_ids=oid_tuple,
                    )
                    if af_list is not None and oid_str is not None:
                        args_for_to_check.append((oid_str, af_list))

                if "branches" in option:
                    branches = option["branches"]
                    if not isinstance(branches, list) or not branches:
                        violations.append(
                            Violation(
                                rule="SHAPE",
                                reason=f"{o_ctx}.branches: expected nonempty array, got {type(branches).__name__}",
                                option_ids=oid_tuple,
                            )
                        )
                    else:
                        parsed_indices: list[int] = []
                        indices_ok = True
                        for b_idx, branch in enumerate(branches):
                            b_ctx = f"{o_ctx}.branches[{b_idx}]"
                            if not isinstance(branch, dict):
                                indices_ok = False
                                violations.append(
                                    Violation(
                                        rule="SHAPE",
                                        reason=f"{b_ctx}: expected object, got {type(branch).__name__}",
                                        option_ids=oid_tuple,
                                    )
                                )
                                continue

                            _check_exact_keys(
                                branch,
                                BRANCH_KEYS,
                                b_ctx,
                                violations,
                                option_ids=oid_tuple,
                            )

                            if "index" in branch:
                                idx_val = branch["index"]
                                if not _is_strict_int(idx_val) or idx_val < 0:
                                    indices_ok = False
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{b_ctx}.index: expected non-negative integer, got {idx_val!r}",
                                            option_ids=oid_tuple,
                                        )
                                    )
                                else:
                                    parsed_indices.append(idx_val)
                            else:
                                indices_ok = False

                            if "verdict" in branch:
                                verdict = branch["verdict"]
                                if (
                                    not isinstance(verdict, str)
                                    or verdict not in VALID_VERDICTS
                                ):
                                    violations.append(
                                        Violation(
                                            rule="SHAPE",
                                            reason=f"{b_ctx}.verdict: invalid verdict {verdict!r}",
                                            option_ids=oid_tuple,
                                        )
                                    )

                        if indices_ok and parsed_indices != list(range(len(branches))):
                            violations.append(
                                Violation(
                                    rule="SHAPE",
                                    reason=f"{o_ctx}.branches: expected contiguous 0-based branch indices 0..{len(branches) - 1}, got {parsed_indices}",
                                    option_ids=oid_tuple,
                                )
                            )

    # Cross-field referential integrity under strict contract reading
    if isinstance(data.get("claims"), list):
        for cid, p_list in premises_to_check:
            for pid in p_list:
                if pid not in claim_ids_seen:
                    violations.append(
                        Violation(
                            rule="SHAPE",
                            reason=f"claim {cid!r} references premise {pid!r} not present in claims",
                            claim_ids=(cid, pid),
                        )
                    )

        for oid, af_list in args_for_to_check:
            for cid in af_list:
                if cid not in claim_ids_seen:
                    violations.append(
                        Violation(
                            rule="SHAPE",
                            reason=f"option {oid!r} argumentsFor references claim {cid!r} not present in claims",
                            claim_ids=(cid,),
                            option_ids=(oid,),
                        )
                    )

    if supports_valid:
        for cid, did, bc_id in basis_claims_to_check:
            if bc_id not in supports_keys:
                violations.append(
                    Violation(
                        rule="SHAPE",
                        reason=f"defeater {did!r} on claim {cid!r} references basisClaim {bc_id!r} missing from supports",
                        claim_ids=(cid, bc_id),
                        defeater_ids=(did,),
                    )
                )

    return violations, model_id


def compute_r1_tier(refuter: dict[str, Any]) -> str:
    """R1 tier of a refuter: indirect if harder; else direct if gaps is empty; else scoped."""
    if refuter["harder"]:
        return "indirect"
    if len(refuter["gaps"]) == 0:
        return "direct"
    return "scoped"


def compute_r2_answered(
    claim: dict[str, Any],
    refuter: dict[str, Any],
    supports_sets: dict[str, set[str]],
) -> bool:
    """R2 answered: r in c.disputes, or some defeater has basisResult == r,
    or some defeater has basisClaim == k and r in supports[k].
    """
    r: str = refuter["result"]
    if r in claim["_disputes_set"]:
        return True
    for defeater in claim["defeaters"]:
        if defeater["basisResult"] == r:
            return True
        k = defeater["basisClaim"]
        if k is not None and r in supports_sets.get(k, set()):
            return True
    return False


def compute_premise_closure(
    seed_claim_ids: list[str],
    claims_by_id: dict[str, dict[str, Any]],
) -> list[str]:
    """Cycle-safe transitive closure of seed_claim_ids over claim.premises."""
    visited: set[str] = set()
    stack: list[str] = list(seed_claim_ids)
    while stack:
        cid = stack.pop()
        if cid in visited:
            continue
        visited.add(cid)
        claim = claims_by_id.get(cid)
        if claim is not None:
            for pid in claim["premises"]:
                if pid not in visited:
                    stack.append(pid)
    return sorted(visited)


def evaluate_rules(
    data: dict[str, Any],
) -> tuple[list[Violation], dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """Evaluate R1-R6 from the validated certificate document alone.

    Never uses kernelAnswered or kernelStatus for anything except rule R4.
    """
    violations: list[Violation] = []

    supports_sets: dict[str, set[str]] = {
        k: set(v) for k, v in data["supports"].items()
    }

    claims_by_id: dict[str, dict[str, Any]] = {}
    for raw_claim in data["claims"]:
        claim_copy = dict(raw_claim)
        claim_copy["_disputes_set"] = set(raw_claim["disputes"])
        claims_by_id[raw_claim["id"]] = claim_copy

    # Recompute R1, R2, R3 for every claim and refuter
    contradicted_by_claim: dict[str, bool] = {}
    refuter_facts_by_claim: dict[str, dict[str, dict[str, Any]]] = {}

    for cid in sorted(claims_by_id.keys()):
        claim = claims_by_id[cid]
        refuter_facts: dict[str, dict[str, Any]] = {}
        has_direct_unanswered = False

        for refuter in sorted(claim["refuters"], key=lambda r: r["result"]):
            rid = refuter["result"]
            r1_tier = compute_r1_tier(refuter)
            r2_answered = compute_r2_answered(claim, refuter, supports_sets)
            refuter_facts[rid] = {
                "tier": r1_tier,
                "answered": r2_answered,
            }
            if r1_tier == "direct" and not r2_answered:
                has_direct_unanswered = True

        contradicted_by_claim[cid] = has_direct_unanswered
        refuter_facts_by_claim[cid] = refuter_facts

    # R4: agreement with the kernel (ONLY place kernelAnswered / kernelStatus are read)
    for claim in data["claims"]:
        cid = claim["id"]
        refuter_facts = refuter_facts_by_claim[cid]
        for refuter in claim["refuters"]:
            rid = refuter["result"]
            recomputed_answered = refuter_facts[rid]["answered"]
            kernel_answered = refuter["kernelAnswered"]
            if recomputed_answered != kernel_answered:
                violations.append(
                    Violation(
                        rule="R4",
                        reason=(
                            f"refuter {rid!r} on claim {cid!r}: recomputed R2 answered="
                            f"{recomputed_answered} != kernelAnswered={kernel_answered}"
                        ),
                        claim_ids=(cid,),
                        result_ids=(rid,),
                    )
                )

        recomputed_contradicted = contradicted_by_claim[cid]
        kernel_status = claim["kernelStatus"]
        kernel_is_contradicted = kernel_status == "contradicted"
        if recomputed_contradicted != kernel_is_contradicted:
            violations.append(
                Violation(
                    rule="R4",
                    reason=(
                        f"claim {cid!r}: recomputed R3 contradicted={recomputed_contradicted} "
                        f"disagrees with kernelStatus={kernel_status!r}"
                    ),
                    claim_ids=(cid,),
                )
            )

        if kernel_status is None and len(claim["refuters"]) > 0:
            ref_ids = tuple(r["result"] for r in claim["refuters"])
            violations.append(
                Violation(
                    rule="R4",
                    reason=(
                        f"claim {cid!r} has kernelStatus=null but has "
                        f"{len(claim['refuters'])} refuter(s)"
                    ),
                    claim_ids=(cid,),
                    result_ids=ref_ids,
                )
            )

    # R5: veto over premise closure of argumentsFor for any option supported on ANY branch
    options_recomputed: dict[str, dict[str, Any]] = {}
    options_by_id = {opt["id"]: opt for opt in data["options"]}

    for oid in sorted(options_by_id.keys()):
        option = options_by_id[oid]
        supported_branches = [
            b["index"] for b in option["branches"] if b["verdict"] == "supported"
        ]
        supported_any = len(supported_branches) > 0
        closure = compute_premise_closure(option["argumentsFor"], claims_by_id)
        options_recomputed[oid] = {
            "supportedOnAnyBranch": supported_any,
            "premiseClosure": closure,
        }

    for option in data["options"]:
        oid = option["id"]
        opt_facts = options_recomputed[oid]
        if opt_facts["supportedOnAnyBranch"]:
            supported_branches = [
                b["index"] for b in option["branches"] if b["verdict"] == "supported"
            ]
            for cid in opt_facts["premiseClosure"]:
                if contradicted_by_claim.get(cid, False):
                    violations.append(
                        Violation(
                            rule="R5",
                            reason=(
                                f"option {oid!r} (supported on branch index {supported_branches}) "
                                f"has contradicted claim {cid!r} in premise closure"
                            ),
                            claim_ids=(cid,),
                            option_ids=(oid,),
                        )
                    )

    # R6: weakest premise
    for claim in data["claims"]:
        cid = claim["id"]
        c_tier = claim["tier"]
        if c_tier == "untested":
            continue
        c_rank = TIER_CERTAINTY[c_tier]
        for pid in claim["premises"]:
            premise = claims_by_id.get(pid)
            if premise is None:
                continue
            p_tier = premise["tier"]
            if p_tier == "untested":
                continue
            p_rank = TIER_CERTAINTY[p_tier]
            if c_rank > p_rank:
                violations.append(
                    Violation(
                        rule="R6",
                        reason=(
                            f"claim {cid!r} (tier={c_tier!r}) is more certain than "
                            f"premise {pid!r} (tier={p_tier!r})"
                        ),
                        claim_ids=(cid, pid),
                    )
                )

    claims_recomputed: dict[str, dict[str, Any]] = {}
    for cid in sorted(claims_by_id.keys()):
        claims_recomputed[cid] = {
            "contradicted": contradicted_by_claim[cid],
            "refuters": refuter_facts_by_claim[cid],
        }

    return violations, claims_recomputed, options_recomputed


def check_derivation(doc, ext, facts):
    """Independent replay. Rank zero is strongest. Check predecessor order in a single pass."""
    rank = ["high", "moderate", "low", "very-low", "untested"].index
    claims = {c["id"]: c for c in doc["claims"]}
    grades = ext["grades"]
    for cid, c in claims.items():
        g = grades[cid]
        start = rank(g["start"])
        steps = sum(g["steps"])
        if (start == 4 and steps) or rank(c["tier"]) != (4 if start == 4 else min(3, start + steps)):
            yield Violation(rule="R7", reason=f"ledger mismatch {cid}")
        if g["withoutSearch"] != c["tier"]:
            yield Violation(rule="R8", reason=f"search affected grade {cid}")
    def is_checked_safety(g):
        sp = g["safetyProfile"]
        return g["kind"] == "safety" and sp is not None and sp["trust"] == "checked" and sp["lostCount"] == 0

    for o in doc["options"]:
        case = ext["cases"][o["id"]]
        roots = o["argumentsFor"]
        def best(ids):
            return min((rank(claims[k]["tier"]) for k in ids), default=4)
        for branch, b in zip(o["branches"], case["branches"]):
            b_roots = b.get("argumentsFor", roots)
            b_against = b.get("against", case["against"])
            benefit_against = [k for k in b_against if not is_checked_safety(grades[k])]
            veto = any(facts[k]["contradicted"] for k in compute_premise_closure(b_roots, claims))
            sg = bool(b.get("survivalGuardTriggered", False))
            supported = (b["eligibility"] == "applies" and not b["open"] and not veto and not sg
                         and best(k for k in b_roots if grades[k]["effect"]) <= 1
                         and best(b_roots) < best(benefit_against))
            if supported != (branch["verdict"] == "supported"):
                yield Violation(rule="R9", reason=f"{o['id']} branch {branch['index']}")
            if b["eligibility"] == "applies" and sg and branch["verdict"] != "not-supported":
                yield Violation(rule="R9", reason=f"{o['id']} branch {branch['index']} survival guard")
            witnessed = {frozenset((x, y)) for x, y, ids in b["comparisons"] if any(grades[i]["effect"] for i in ids)}
            for x, y in b["dominance"]:
                if frozenset((x, y)) not in witnessed:
                    yield Violation(rule="R10", reason=f"unwitnessed dominance {x} over {y}")
    seen = set()
    links = dict(ext["cuts"] or [])
    for node, pred in links.items():
        if pred is not None and pred not in seen:
            yield Violation(rule="R11", reason=f"invalid cut order at {node}")
        seen.add(node)


def check_document(
    data: Any,
    *,
    display_name: str = "<memory>",
    path: str = "<memory>",
    duplicate_key_errors: list[str] | None = None,
) -> FileCheckResult:
    """Validate shape and evaluate R1-R6 on an already-parsed JSON document."""
    result = FileCheckResult(display_name=display_name, path=path)
    if duplicate_key_errors:
        for err in duplicate_key_errors:
            result.violations.append(Violation(rule="SHAPE", reason=err))

    try:
        data, ext = unpack(data)
    except ValueError as exc:
        result.violations.append(Violation(rule="SHAPE", reason=str(exc)))
        return result
    shape_violations, model_id = validate_shape(data)
    result.model = model_id
    result.violations.extend(shape_violations)

    if result.violations:
        result.certified = False
        return result

    rule_violations, claims_recomputed, options_recomputed = evaluate_rules(data)
    result.violations.extend(rule_violations)
    if ext is not None:
        try:
            validate_extension(data, ext)
            result.violations.extend(check_derivation(data, ext, claims_recomputed))
        except ValueError as exc:
            result.violations.append(Violation(rule="SHAPE", reason=str(exc)))
    result.claims_recomputed = claims_recomputed
    result.options_recomputed = options_recomputed
    result.certified = len(result.violations) == 0
    return result


def check_file(file_path: Path, *, display_name: str | None = None) -> FileCheckResult:
    """Read, parse, and check a single JSON certificate file."""
    shown_name = display_name if display_name is not None else file_path.name
    try:
        raw_text = file_path.read_text(encoding="utf-8")
    except OSError as exc:
        return FileCheckResult(
            display_name=shown_name,
            path=str(file_path),
            certified=False,
            violations=[Violation(rule="SHAPE", reason=f"cannot read file: {exc}")],
        )
    except UnicodeDecodeError as exc:
        return FileCheckResult(
            display_name=shown_name,
            path=str(file_path),
            certified=False,
            violations=[Violation(rule="SHAPE", reason=f"invalid UTF-8 encoding: {exc}")],
        )

    try:
        data, dup_errors = _parse_json_strict(raw_text)
    except (json.JSONDecodeError, ValueError) as exc:
        return FileCheckResult(
            display_name=shown_name,
            path=str(file_path),
            certified=False,
            violations=[Violation(rule="SHAPE", reason=f"invalid JSON: {exc}")],
        )

    return check_document(
        data,
        display_name=shown_name,
        path=str(file_path),
        duplicate_key_errors=dup_errors,
    )


def collect_target_files(target: Path, json_out: Path | None = None) -> list[Path]:
    """Collect input JSON file(s) from a file or directory target."""
    resolved_out = json_out.resolve() if json_out is not None else None
    if target.is_file():
        return [target]
    if target.is_dir():
        files = sorted(
            (
                p
                for p in target.iterdir()
                if p.is_file()
                and p.suffix == ".json"
                and (resolved_out is None or p.resolve() != resolved_out)
            ),
            key=lambda p: p.name,
        )
        return files
    raise FileNotFoundError(f"target not found: {target}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Independent checker for onco-cert-input-v1 files."
    )
    parser.add_argument(
        "target",
        help="Path to an input JSON file or a directory of input JSON files.",
    )
    parser.add_argument(
        "--json",
        dest="json_out",
        default=None,
        help="Write machine-readable results and recomputed facts to this JSON path.",
    )
    args = parser.parse_args(argv)

    target_path = Path(args.target)
    json_out_path = Path(args.json_out) if args.json_out is not None else None

    try:
        files = collect_target_files(target_path, json_out_path)
    except FileNotFoundError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2

    if not files:
        print(f"ERROR: no .json files found in {target_path}", file=sys.stderr)
        return 2

    results: list[FileCheckResult] = []
    all_certified = True

    for fpath in files:
        res = check_file(fpath, display_name=fpath.name)
        results.append(res)
        if res.certified:
            print(f"{res.display_name} CERTIFIED")
        else:
            all_certified = False
            print(f"{res.display_name} VIOLATIONS {len(res.violations)}")
            for v in res.violations:
                print(v.format_line())

    if json_out_path is not None:
        payload = {
            "allCertified": all_certified,
            "files": [r.to_dict() for r in results],
        }
        json_out_path.parent.mkdir(parents=True, exist_ok=True)
        json_out_path.write_text(
            json.dumps(payload, indent=2) + "\n",
            encoding="utf-8",
        )

    return 0 if all_certified else 1


if __name__ == "__main__":
    sys.exit(main())
