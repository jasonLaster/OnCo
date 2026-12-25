import OncoCert.Core
namespace OncoCert

inductive ClaimKind where
  | effect | prognosis | rate | safety | absence | practice | translation
  deriving DecidableEq, Repr

inductive SafetyTrust where
  | checked | quoted | inferred | rejected
  deriving DecidableEq, Repr

structure SafetyProfile where
  trust : SafetyTrust
  lostCount : Nat
  deriving DecidableEq, Repr

structure Ledger where
  start : Option Grade
  steps : List Nat
  withoutSearch : Option Grade
  effect : Bool
  kind : ClaimKind
  safetyProfile : Option SafetyProfile

def isCheckedSafety (g : Ledger) : Bool :=
  g.kind == .safety &&
  match g.safetyProfile with
  | some sp => sp.trust == .checked && sp.lostCount == 0
  | none => false

structure Context where
  applies : Bool
  openCount : Nat
  survivalGuardTriggered : Bool := false
  argumentsFor : Option (List Nat) := none
  against : Option (List Nat) := none
  dominance : List (Nat × Nat)
  comparisons : List (Nat × Nat × List Nat)

structure CaseData where
  against : List Nat
  contexts : List Context

structure Derivation where
  grades : List Ledger
  cases : List CaseData
  cuts : List (Nat × Nat)

def ledgerOK (c : ClaimRec) (g : Ledger) : Bool :=
  match g.start, c.tier with
  | none, none => g.steps.sum == 0
  | some initial, some actual => initial.rank - g.steps.sum == actual.rank
  | _, _ => false

def checkLedgers (m : Model) (d : Derivation) : Bool :=
  m.claims.length == d.grades.length &&
  (m.claims.zip d.grades).all fun (c, g) => ledgerOK c g

def checkSearch (m : Model) (d : Derivation) : Bool :=
  (m.claims.zip d.grades).all fun (c, g) => decide (c.tier = g.withoutSearch)

-- Absent and untested score zero. Very low through high score 1 through 4.
def bestRank (m : Model) (ids : List Nat) : Nat :=
  m.claims.foldl (fun best c =>
    if ids.contains c.id then max best (c.tier.elim 0 (fun t => t.rank + 1)) else best) 0

def checkSupport (m : Model) (d : Derivation) : Bool :=
  let effects := (m.claims.zip d.grades).filterMap fun (c,g) => if g.effect then some c.id else none
  let checkedSafety := (m.claims.zip d.grades).filterMap fun (c,g) => if isCheckedSafety g then some c.id else none
  m.options.length == d.cases.length &&
  (m.options.zip d.cases).all fun (o,k) =>
    o.branches.length == k.contexts.length &&
    (o.branches.zip k.contexts).all fun (b,x) =>
      let roots := x.argumentsFor.getD o.argumentsFor
      let againstIds := x.against.getD k.against
      let strength := bestRank m roots
      let comparative := bestRank m (roots.filter effects.contains)
      let benefitAgainst := againstIds.filter fun id => !checkedSafety.contains id
      let cited := m.closure roots
      let clean := m.claims.all fun c => !cited.contains c.id || !contradictedB m c
      let wins := decide (strength ≥ 3 ∧ comparative ≥ 3 ∧ strength > bestRank m benefitAgainst)
      (decide (b.verdict = .supported) == (x.applies && x.openCount == 0 && !x.survivalGuardTriggered && wins && clean)) &&
      (!x.applies || !x.survivalGuardTriggered || decide (b.verdict = .notSupported))

def checkDominance (m : Model) (d : Derivation) : Bool :=
  let effects := (m.claims.zip d.grades).filterMap fun (c,g) => if g.effect then some c.id else none
  d.cases.all fun k => k.contexts.all fun x =>
    x.dominance.all fun (a,b) => x.comparisons.any fun (i,j,cs) =>
      cs.any effects.contains && ((a == i && b == j) || (a == j && b == i))

def checkCuts (d : Derivation) : Bool :=
  d.cuts.all fun (a,b) => decide (a < b)

-- Each edge goes from an earlier to a later index in the unique cut table.
inductive CutPath (d : Derivation) : Nat → Nat → Prop
  | edge {i j} : (i,j) ∈ d.cuts → CutPath d i j
  | trans {i j k} : CutPath d i j → CutPath d j k → CutPath d i k

theorem cuts_acyclic {d : Derivation} (h : checkCuts d = true) (i : Nat) : ¬ CutPath d i i := by
  have inc : ∀ {a b}, CutPath d a b → a < b := by
    intro a b path
    induction path with
    | edge e => exact of_decide_eq_true (List.all_eq_true.mp h _ e)
    | trans _ _ left right => exact Nat.lt_trans left right
  exact fun path => Nat.lt_irrefl i (inc path)

def Derived (m : Model) (d : Derivation) : Prop :=
  checkLedgers m d = true ∧ checkSearch m d = true ∧ checkSupport m d = true ∧
  checkDominance m d = true ∧ ∀ i, ¬ CutPath d i i

end OncoCert
