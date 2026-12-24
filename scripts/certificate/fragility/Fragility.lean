import Lean
open Lean

namespace FragilityCert

/-- A graded supporting argument for an option: rank 0 = untested, 1 = very-low, 2 = low, 3 = moderate, 4 = high. -/
structure ClaimRank where
  id : String
  effect : Bool
  rank : Nat
  deriving FromJson, Repr

/-- Raw inputs to the support predicate for one option in one situation. -/
structure Snapshot where
  applies : Bool
  openCount : Nat
  clean : Bool
  againstRank : Nat
  forClaims : List ClaimRank
  deriving FromJson, Repr

/-- Re-graded state of the same option after removing one supporting study. -/
structure StudyRemoval where
  studyId : String
  after : Snapshot
  engineVerdict : String
  deriving FromJson, Repr

/-- One supported option branch exported for leave-one-study-out verification. -/
structure BranchRow where
  name : String
  expectedKind : String
  expectedCritical : List String
  baseline : Snapshot
  removals : List StudyRemoval
  deriving FromJson, Repr

def bestRank (cs : List ClaimRank) : Nat :=
  cs.foldl (fun acc c => max acc c.rank) 0

def bestComparativeRank (cs : List ClaimRank) : Nat :=
  (cs.filter (·.effect)).foldl (fun acc c => max acc c.rank) 0

/-- Independent Lean computation of whether an option snapshot satisfies the `supported` verdict rules. -/
def isSupported (s : Snapshot) : Bool :=
  let strong := bestRank s.forClaims
  let comp := bestComparativeRank s.forClaims
  s.applies && s.openCount == 0 && s.clean && strong ≥ 3 && comp ≥ 3 && strong > s.againstRank

/-- Studies whose removal causes Lean's own `isSupported` predicate to become `false`. -/
def criticalStudies (r : BranchRow) : List String :=
  (r.removals.filter (fun rem => !isSupported rem.after)).map (·.studyId)

def classify (crit : List String) : String :=
  match crit.length with
  | 0 => "multi-study"
  | 1 => "single-study"
  | _ => "joint-studies"

/-- Every study named in `criticalStudies r` genuinely causes `isSupported` to fall to `false` on removal. -/
theorem critical_means_verdict_falls (r : BranchRow) (s : String) (h : s ∈ criticalStudies r) :
    ∃ rem ∈ r.removals, rem.studyId = s ∧ isSupported rem.after = false := by
  unfold criticalStudies at h
  rw [List.mem_map] at h
  rcases h with ⟨rem, hmem, heq⟩
  rw [List.mem_filter] at hmem
  rcases hmem with ⟨hin, hnot⟩
  refine ⟨rem, hin, heq, ?_⟩
  cases hsup : isSupported rem.after
  · rfl
  · simp [hsup] at hnot

/-- A `multi-study` classification guarantees every single-study removal leaves the option supported. -/
theorem multi_study_resilient (r : BranchRow) (h : classify (criticalStudies r) = "multi-study") :
    ∀ rem ∈ r.removals, isSupported rem.after = true := by
  intro rem hmem
  cases hlen : (criticalStudies r).length with
  | zero =>
    have hempty : criticalStudies r = [] := List.eq_nil_of_length_eq_zero hlen
    cases hsup : isSupported rem.after with
    | true => rfl
    | false =>
      have hin : rem.studyId ∈ criticalStudies r := by
        unfold criticalStudies
        rw [List.mem_map]
        exact ⟨rem, List.mem_filter.mpr ⟨hmem, by simp [hsup]⟩, rfl⟩
      rw [hempty] at hin
      cases hin
  | succ n =>
    cases n with
    | zero => simp [classify, hlen] at h
    | succ m => simp [classify, hlen] at h

/-- A `single-study` classification guarantees exactly one critical study, and removing it causes the verdict to fall. -/
theorem single_study_has_unique_critical (r : BranchRow) (h : classify (criticalStudies r) = "single-study") :
    (criticalStudies r).length = 1 ∧
      ∀ s ∈ criticalStudies r, ∃ rem ∈ r.removals, rem.studyId = s ∧ isSupported rem.after = false := by
  cases hlen : (criticalStudies r).length with
  | zero => simp [classify, hlen] at h
  | succ n =>
    cases n with
    | zero => exact ⟨rfl, fun s hs => critical_means_verdict_falls r s hs⟩
    | succ m => simp [classify, hlen] at h

def checkRow (r : BranchRow) : Option String :=
  if !isSupported r.baseline then
    some "baseline not supported by Lean predicate"
  else if r.removals.isEmpty then
    some "no supporting studies to test"
  else
    let badRemoval := r.removals.find? fun rem =>
      isSupported rem.after != (rem.engineVerdict == "supported")
    match badRemoval with
    | some rem =>
      some s!"study {rem.studyId}: Lean supported={isSupported rem.after}, engine verdict={rem.engineVerdict}"
    | none =>
      let crit := criticalStudies r
      let kind := classify crit
      if crit != r.expectedCritical then
        some s!"critical studies mismatch: Lean={repr crit}, expected={repr r.expectedCritical}"
      else if kind != r.expectedKind then
        some s!"kind mismatch: Lean={kind}, expected={r.expectedKind}"
      else
        none

#print axioms critical_means_verdict_falls
#print axioms multi_study_resilient
#print axioms single_study_has_unique_critical

end FragilityCert

open FragilityCert

def main : IO Unit := do
  let stdin ← IO.getStdin
  let mut count := 0
  let mut errors := 0
  let mut singleCount := 0
  let mut jointCount := 0
  let mut multiCount := 0
  repeat
    let line ← stdin.getLine
    if line.isEmpty then break
    let row : BranchRow ← IO.ofExcept (Json.parse line >>= fromJson?)
    count := count + 1
    let crit := criticalStudies row
    let kind := classify crit
    match kind with
    | "single-study" => singleCount := singleCount + 1
    | "joint-studies" => jointCount := jointCount + 1
    | _ => multiCount := multiCount + 1
    match checkRow row with
    | none =>
      IO.println (toJson (row.name, kind, crit)).compress
    | some err =>
      errors := errors + 1
      IO.eprintln s!"mismatch {row.name}: {err}"
  IO.eprintln s!"{errors} mismatches of {count} (single={singleCount}, joint={jointCount}, multi={multiCount})"
  if count == 0 || errors != 0 then throw (IO.userError "fragility check failed")
