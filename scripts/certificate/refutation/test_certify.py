"""test_certify.py INPUT.json [--rules]: the check must fail when an answer, a link or a rule is wrong.

Uses the exported input, cut to the claims with a contrary finding and the altered copies. Planted answers must be
refused by the kernel. With --rules, which takes minutes, each rule changed in Refutation.lean must be noticed by at least one
altered copy, which is what shows that the copies reach that rule. Run it after changing a rule or a copy."""
import copy
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from reconcile import refutations

EVERY_RULE = "--rules" in sys.argv
if EVERY_RULE:
    sys.argv.remove("--rules")
SOURCE = Path(sys.argv.pop(1)).resolve()
# One changed rule each: text in Refutation.lean, and what replaces it.
RULES = {
    "response is not softer than death": ("| .response, .event | .response, .death | .event, .death => true", "| .response, .event => true"),
    "disease-specific survival is an event": ('  nm!"disease-specific-survival", nm!"early-death"]', '  nm!"early-death"]'),
    "open is the same as every value": ("| some _, none => some .broader", "| some a, none => if a.length > 1 then none else some .broader"),
    "exhaustive dimensions ignored": ("| none => (exhaustiveDims.find? (·.dim == d)).map (·.values)", "| none => none"),
    "partial overlap is broader": ("then some .broader else some .partly", "then some .broader else some .broader"),
    "definitions ignored": ("if mine.isEmpty then s else", "if true then s else"),
    "definitions apply to every cancer": ("r.cancer == s.cancer ||", "true ||"),
    "cancer parents ignored": ("if (ancestors parents claim).contains result then some .broader", "if false then some .broader"),
    "restrictions only the result states ignored": ("then some (d.dim, .narrower) else none", "then none else none"),
    "disjoint unions counted": ("(decide (branches.length ≥ 2) &&", "(false &&"),
    "other people counted": ("(statedGaps parents claim branches).any (·.2 == .differs) ||", "false ||"),
    "swapped ratio not inverted": ("let est := if swap then e.inv else e", "let est := e"),
    "swapped interval not inverted": ("then some (u.inv, l.inv) else none", "then some (l, u) else none"),
    "one-sided tests settle": ('t.sidedness != some nm!"one-sided"', "true"),
    "0.05 is below 0.05": ("p.lt ⟨5, 100⟩ && twoSided t", "!(Q.lt ⟨5, 100⟩ p) && twoSided t"),
    "per-unit ratios read": ("|| r.perUnit ||", "||"),
    "later cuts ignored": ("r.landmark == none || later.landmark == none || r.landmark == later.landmark", "r.landmark == later.landmark && later.id == r.id"),
    "landmarks ignored": ("| some later => r.landmark == none", "| some later => true || r.landmark == none"),
    "background not shared": ("(b.background ++ b.intervention, b.background ++ b.comparator)", "(b.intervention, b.comparator)"),
    "arm order matters": ("a.isPerm b\n\ndef Facts.cohort", "a == b\n\ndef Facts.cohort"),
    "same paper is independent": ("a.id == b.id || a.pmid == b.pmid ||", "a.id == b.id ||"),
    "containment ignored": ("ca.contains b || cb.contains a ||", "a == b ||"),
    "declared overlap ignored": ("|| declared ca cb || declared cb ca", ""),
    "roots ignored": ("&& meet (roots ca) (roots cb)", ""),
    "trials ignored": ("|| sameTrialAndRoot f x y", ""),
    "model-based is randomized": ('== some nm!"assigned-treatment" && !modelled r', '== some nm!"assigned-treatment"'),
    "unassigned is randomized": ('r.groupBasis == some nm!"assigned-treatment" && !modelled r', "!modelled r"),
    "reading not needed for design": ("&& randomizedReading c.inference", ""),
    "exploratory analyses are primary": ('r.analysis == some nm!"post-hoc" || r.analysis == some nm!"exploratory"', 'r.analysis == some nm!"post-hoc"'),
    "analysis gap even against a subgroup": ("note (a.strength % 2 == 0)", "note true"),
    "design gap even against an observational claim": ("decide (a.strength < 2) && !randomized", "true && !randomized"),
    "overlap is enough to exclude": ("def apart (a b : Q × Q) : Bool := a.2.lt b.1 || b.2.lt a.1", "def apart (_ _ : Q × Q) : Bool := true"),
    "touching intervals are apart": ("def apart (a b : Q × Q) : Bool := a.2.lt b.1 || b.2.lt a.1", "def apart (a b : Q × Q) : Bool := !b.1.lt a.2 || !a.1.lt b.2"),
    "measures ignored": ("if w.ratio.measure == x.measure then w.ratio.interval else none", "w.ratio.interval"),
    "null claims refuted by any effect": ("| .neither, _ => if setApart a x then .opposes else .compatible", "| .neither, _ => .opposes"),
    "regimen read from the claim only": ("c.regimen <|> a.witnesses.findSome? (·.binding.regimen)", "c.regimen"),
    "clock gap when the claim states none": ("note (!clocks.isEmpty && !clocks.contains t)", "note (!clocks.contains t)"),
    "assay gap ignored": ("note (x != y) (.assay x y)", "note false (.assay x y)"),
    "control gap ignored": ("&& !controls.contains k) .control", "&& false) .control"),
    "disputing lines ignored": ('l.direction == nm!"disputes" && l.result == result', "false && l.result == result"),
    "doubts on other claims answer": ("| some t, _ => t == c.id", "| some _, _ => true"),
    "doubts on a cited result ignored": ("| none, some r => c.lines.any (·.result == r)", "| none, some _ => false"),
    "a disputing citation is support": ('c.result == result && c.direction == nm!"supports")', "c.result == result)"),
    "softer endpoints counted": ("else if !harder && fam != a.family then", "else if false then"),
    "a null on a harder endpoint counts": ("!opposesBenefit f a b.endpoint x then", "x.establishes != .neither && !opposesBenefit f a b.endpoint x then"),
    "searches ignored": ("if f.claim.searches != 0 then .searched else .unchallenged", ".unchallenged"),
    "corroboration on any endpoint": ("| .weighed .agrees true true true x => some x.result", "| .weighed .agrees true _ true x => some x.result"),
    "mixed sides read as below": ("else if below && above then .error .mixedSides", ""),
    "unsettled is no difference": ("else if ws.all fun w => settles w.result w.ratio then", "else if true then"),
}


class Certify(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        doc = json.loads(SOURCE.read_bytes())
        doc["claims"] = [c for c in doc["claims"] if c["engine"].get("refuters")]
        cls.doc = doc

    def run_check(self, doc, rules=None):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            (tmp / "certify.py").write_bytes((HERE / "certify.py").read_bytes())
            (tmp / "Refutation.lean").write_text(rules or (HERE / "Refutation.lean").read_text())
            (tmp / "in.json").write_text(json.dumps(doc))
            run = subprocess.run([sys.executable, "-I", tmp / "certify.py", tmp / "in.json", tmp / "out"], capture_output=True, text=True)
            summary = tmp / "out/summary.json"
            return run, json.loads(summary.read_text()) if summary.exists() else None

    def test_planted_answers(self):
        first = lambda d: next(c for c in d["claims"] if c["engine"]["refuters"][0]["gaps"])["engine"]["refuters"]
        faults = {
            "a gap dropped": lambda d: first(d)[0]["gaps"].pop(),
            "a finding dropped": lambda d: first(d).pop(),
            "a finding repeated": lambda d: first(d).append(copy.deepcopy(first(d)[0])),
            "called direct": lambda d: first(d)[0].update(tier="direct"),
            "named by a doubt that is not there": lambda d: first(d)[0].update(answer={"defeater": "nowhere"}),
            "another status": lambda d: next(c for c in d["claims"] if c["engine"]["status"] == "answered")["engine"].update(status="contradicted"),
            "a copy's facts changed under its answer": lambda d: d["altered"][0]["facts"]["claim"].update(kind="rate"),
            "a stale answer that still holds": lambda d: d["altered"][0].update(before=d["altered"][0]["engine"]),
            "a family changed in the engine": lambda d: d["rulebook"]["families"].update({"local-recurrence": "death"}),
        }
        for name, plant in faults.items():
            with self.subTest(name):
                doc = copy.deepcopy({**self.doc, "altered": self.doc["altered"][:10]})
                plant(doc)
                run, summary = self.run_check(doc)
                self.assertEqual(run.returncode, 1, run.stdout[-2000:] + run.stderr)
                self.assertFalse(summary["certified"])
        run, summary = self.run_check(self.doc)
        self.assertEqual(run.returncode, 0, run.stdout[-3000:] + run.stderr)
        for bad in ({**self.doc, "format": "x"}, {**self.doc, "claims": []}, {**self.doc, "altered": []}):
            self.assertEqual(self.run_check(bad)[0].returncode, 2)

    @unittest.skipUnless(EVERY_RULE, "needs --rules")
    def test_every_rule_is_reached(self):
        text = (HERE / "Refutation.lean").read_text()
        # The theorems would refuse some of these on their own. Only the copies are on trial here.
        start, end = text.index("/-! ## What the derivation guarantees"), text.index("/-! ## Printing a derived reading")
        plain = text[:start] + text[end:]

        def attempt(change):
            old, new = change
            self.assertEqual(plain.count(old), 1, old)
            return self.run_check({**self.doc, "claims": self.doc["claims"][:1]}, plain.replace(old, new))

        with ThreadPoolExecutor(4) as pool:
            for name, (run, summary) in zip(RULES, pool.map(attempt, RULES.values())):
                with self.subTest(name):
                    self.assertIsNotNone(summary, run.stdout[-2000:] + run.stderr)
                    print(f"{name}: {summary['altered'] - summary['alteredMatched']} copies notice")
                    self.assertEqual(summary["altered"], len(self.doc["altered"]))
                    self.assertLess(summary["alteredMatched"], summary["altered"])

    def test_reconcile(self):
        """The refuters each model certificate relies on are the ones derived here."""
        r = {"result": "r", "relation": "opposes", "tier": "scoped", "gaps": [["population", "phase", "broader"], ["same-study"]], "answer": None}
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            (out / "inputs").mkdir()
            (out / "refutation").mkdir()
            source = {"edition": {"seq": 1, "manifestSha256": "0"}, "claims": [
                {"name": "a", "engine": {"unassertable": None, "status": "qualified", "refuters": [r]}}, {"name": "b", "engine": {"unassertable": "mixed-sides"}}]}
            raw = json.dumps(source).encode()
            (out / "refutation-inputs.json").write_bytes(raw)
            receipt = {"certified": True, "edition": source["edition"], "inputSha256": hashlib.sha256(raw).hexdigest(), "claims": 2, "claimsMatched": 2,
                       "findings": 1, "findingsMatched": 1, "altered": 2, "alteredMatched": 2, "staleRefused": 2}
            model = {"claims": [{"id": "a", "kernelStatus": "qualified", "refuters": [
                {"result": "r", "relation": "opposes", "harder": False, "gaps": ["population", "same-study"], "kernelAnswered": False}]},
                {"id": "b", "kernelStatus": None, "refuters": []}]}

            def check(receipt, model):
                (out / "refutation/summary.json").write_text(json.dumps(receipt))
                (out / "inputs/cert-m.json").write_text(json.dumps(model))
                return refutations(out, source["edition"])

            self.assertEqual(check(receipt, model)["findings"], 1)
            for bad in ({"certified": False}, {"inputSha256": "0"}, {"alteredMatched": 1}, {"edition": {"seq": 2, "manifestSha256": "0"}}):
                with self.assertRaises(ValueError):
                    check({**receipt, **bad}, model)
            for change in (lambda m: m["claims"][0]["refuters"][0].update(gaps=["population"]), lambda m: m["claims"][0]["refuters"][0].update(harder=True),
                           lambda m: m["claims"][0]["refuters"][0].update(kernelAnswered=True), lambda m: m["claims"][0].update(refuters=[]),
                           lambda m: m["claims"][0].update(kernelStatus="answered"), lambda m: m["claims"][1].update(id="c")):
                altered = copy.deepcopy(model)
                change(altered)
                with self.assertRaises(ValueError):
                    check(receipt, altered)


if __name__ == "__main__":
    unittest.main()
