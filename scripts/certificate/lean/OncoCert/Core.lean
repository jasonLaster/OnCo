/-! Edition certificate core, onco-cert-input-v1 (rules R1 to R6 of CONTRACT-v1.md).
    No Mathlib, no dependencies, no `sorry`, no `native_decide`.
    All ids are Nat indices into the generated id table (see Data.lean).

    Layout: raw records; the specification as `Prop`s over raw fields; Bool checkers;
    proofs that the checkers imply the specification. -/
namespace OncoCert

/-! ## Raw records -/

/-- A measured grade. `untested` is not a grade: it is `none` in `ClaimRec.tier`. -/
inductive Grade | veryLow | low | moderate | high
  deriving DecidableEq, Repr

def Grade.rank : Grade → Nat
  | .veryLow => 0 | .low => 1 | .moderate => 2 | .high => 3

inductive Gap
  | population | endpoint | comparison | clock | assay | sameStudy | design | analysis
  deriving DecidableEq, Repr

inductive Relation | opposes | excludes
  deriving DecidableEq, Repr

inductive Status
  | contradicted | answered | qualified | corroborated | unconfirmed | searched | unchallenged
  deriving DecidableEq, Repr

inductive Verdict | supported | uncertain | contested | notSupported | undetermined | ineligible
  deriving DecidableEq, Repr

structure Defeater where
  id          : Nat
  basisResult : Option Nat
  basisClaim  : Option Nat
  deriving Repr

structure Refuter where
  result         : Nat
  relation       : Relation
  harder         : Bool
  gaps           : List Gap
  kernelAnswered : Bool          -- comparison only: used by `Agrees`
  deriving Repr

structure ClaimRec where
  id           : Nat
  tier         : Option Grade    -- none = untested
  premises     : List Nat
  disputes     : List Nat
  defeaters    : List Defeater
  refuters     : List Refuter
  kernelStatus : Option Status   -- comparison only: used by `Agrees`
  deriving Repr

structure Branch where
  index   : Nat
  verdict : Verdict
  deriving Repr

structure OptionRec where
  id           : Nat
  argumentsFor : List Nat
  branches     : List Branch
  deriving Repr

structure Model where
  claims   : List ClaimRec
  supports : List (Nat × List Nat)   -- basis claim ↦ results it cites in support
  options  : List OptionRec
  deriving Repr

/-! ## Specification (stated over raw fields only) -/

/-- R1. -/
inductive RTier | indirect | direct | scoped
  deriving DecidableEq, Repr

def Refuter.tier (r : Refuter) : RTier :=
  if r.harder then .indirect else if r.gaps.isEmpty then .direct else .scoped

/-- R2: the result `x` is answered on claim `c`. -/
def Answered (m : Model) (c : ClaimRec) (x : Nat) : Prop :=
  x ∈ c.disputes ∨
  (∃ d ∈ c.defeaters, d.basisResult = some x) ∨
  (∃ d ∈ c.defeaters, ∃ e ∈ m.supports, d.basisClaim = some e.1 ∧ x ∈ e.2)

/-- R3. -/
def Contradicted (m : Model) (c : ClaimRec) : Prop :=
  ∃ r ∈ c.refuters, r.tier = .direct ∧ ¬ Answered m c r.result

/-- R4. The only place where `kernelAnswered` and `kernelStatus` are read. -/
def Agrees (m : Model) : Prop :=
  ∀ c ∈ m.claims,
    (∀ r ∈ c.refuters, Answered m c r.result ↔ r.kernelAnswered = true) ∧
    (Contradicted m c ↔ c.kernelStatus = some .contradicted) ∧
    (c.kernelStatus = none → c.refuters = [])

/-- The premise closure: `a` itself and everything reachable through premise edges. -/
inductive Reach (m : Model) : Nat → Nat → Prop
  | refl (a : Nat) : Reach m a a
  | step {a p b : Nat} (c : ClaimRec) : c ∈ m.claims → c.id = a → p ∈ c.premises →
      Reach m p b → Reach m a b

def SupportedSomewhere (o : OptionRec) : Prop :=
  ∃ b ∈ o.branches, b.verdict = .supported

/-- R5. -/
def VerdictSound (m : Model) : Prop :=
  ∀ o ∈ m.options, SupportedSomewhere o →
    ∀ a ∈ o.argumentsFor, ∀ d, Reach m a d →
      ∀ c ∈ m.claims, c.id = d → ¬ Contradicted m c

/-- R6. An `untested` claim or premise (`tier = none`) places no constraint. -/
def WeakestPremise (m : Model) : Prop :=
  ∀ c ∈ m.claims, ∀ p ∈ c.premises, ∀ pc ∈ m.claims, pc.id = p →
    ∀ g h, c.tier = some g → pc.tier = some h → g.rank ≤ h.rank

/-! ## Executable checkers -/

def answeredB (m : Model) (c : ClaimRec) (x : Nat) : Bool :=
  c.disputes.contains x ||
  c.defeaters.any (fun d => d.basisResult == some x) ||
  c.defeaters.any (fun d => m.supports.any fun e => d.basisClaim == some e.1 && e.2.contains x)

def contradictedB (m : Model) (c : ClaimRec) : Bool :=
  c.refuters.any fun r => decide (r.tier = .direct) && !answeredB m c r.result

def checkAgrees (m : Model) : Bool :=
  m.claims.all fun c =>
    (c.refuters.all fun r => answeredB m c r.result == r.kernelAnswered) &&
    (contradictedB m c == decide (c.kernelStatus = some .contradicted)) &&
    (!decide (c.kernelStatus = none) || c.refuters.isEmpty)

def OptionRec.supportedB (o : OptionRec) : Bool :=
  o.branches.any fun b => decide (b.verdict = .supported)

/-- Arguments of every option supported on some branch. -/
def Model.roots (m : Model) : List Nat :=
  m.options.flatMap fun o => if o.supportedB then o.argumentsFor else []

def Model.premisesOf (m : Model) (i : Nat) : List Nat :=
  m.claims.flatMap fun c => if c.id == i then c.premises else []

/-- Worklist traversal, one unit of fuel per pop. The visited list stops re-expansion (cycles).
    The result is NOT trusted by the proof: `checkVerdict` re-verifies that it contains the roots
    and is closed under premises, so running out of fuel can only make the check fail. -/
def closureAux (m : Model) : Nat → List Nat → List Nat → List Nat
  | 0, _, acc => acc
  | _+1, [], acc => acc
  | n+1, i :: rest, acc =>
      if acc.contains i then closureAux m n rest acc
      else closureAux m n (m.premisesOf i ++ rest) (i :: acc)

def Model.fuel (m : Model) (start : List Nat) : Nat :=
  1 + start.length + (m.claims.map fun c => c.premises.length).foldl (· + ·) 0

def Model.closure (m : Model) (start : List Nat) : List Nat :=
  closureAux m (m.fuel start) start []

/-- `s` contains the roots, is closed under premises, and holds no contradicted claim. -/
def vetoFree (m : Model) (s : List Nat) : Bool :=
  (m.roots.all fun a => s.contains a) &&
  m.claims.all fun c =>
    !s.contains c.id || ((c.premises.all fun p => s.contains p) && !contradictedB m c)

def checkVerdict (m : Model) : Bool := vetoFree m (m.closure m.roots)

def premiseOk (c pc : ClaimRec) : Bool :=
  match c.tier, pc.tier with
  | some g, some h => decide (g.rank ≤ h.rank)
  | _, _ => true

def checkWeakest (m : Model) : Bool :=
  m.claims.all fun c => c.premises.all fun p =>
    m.claims.all fun pc => !(pc.id == p) || premiseOk c pc

def check (m : Model) : Bool := checkAgrees m && checkVerdict m && checkWeakest m

/-! ## Soundness -/

theorem answeredB_iff (m : Model) (c : ClaimRec) (x : Nat) :
    answeredB m c x = true ↔ Answered m c x := by
  simp [answeredB, Answered, or_assoc]

theorem contradictedB_iff (m : Model) (c : ClaimRec) :
    contradictedB m c = true ↔ Contradicted m c := by
  simp only [contradictedB, Contradicted, List.any_eq_true, Bool.and_eq_true,
    decide_eq_true_eq, Bool.not_eq_true', ← answeredB_iff, Bool.not_eq_true]

theorem checkAgrees_sound {m : Model} (h : checkAgrees m = true) : Agrees m := by
  intro c hc
  simp only [checkAgrees, List.all_eq_true] at h
  have h1 := h c hc
  simp only [Bool.and_eq_true, List.all_eq_true, beq_iff_eq] at h1
  obtain ⟨⟨hr, hs⟩, hn⟩ := h1
  refine ⟨?_, ?_, ?_⟩
  · intro r hrm
    rw [← answeredB_iff, hr r hrm]
  · rw [← contradictedB_iff, hs, decide_eq_true_eq]
  · intro hnone
    simpa [hnone] using hn

theorem checkVerdict_sound {m : Model} (h : checkVerdict m = true) : VerdictSound m := by
  unfold checkVerdict at h
  generalize m.closure m.roots = s at h
  simp only [vetoFree, Bool.and_eq_true, List.all_eq_true] at h
  obtain ⟨hroots, hclaims⟩ := h
  have closed : ∀ a d, Reach m a d → a ∈ s → d ∈ s := by
    intro a d hr
    induction hr with
    | refl => exact id
    | step c hc hid hp _ ih =>
      intro ha
      have h1 := hclaims c hc
      have hs : s.contains c.id = true := by simpa [hid] using ha
      simp only [hs, Bool.not_true, Bool.false_or, Bool.and_eq_true, List.all_eq_true] at h1
      exact ih (by simpa using h1.1 _ hp)
  intro o ho hsup a ha d hr c hc hid hcontra
  have hmem : a ∈ m.roots := by
    have hb : o.supportedB = true := by
      simpa [OptionRec.supportedB, SupportedSomewhere] using hsup
    simp only [Model.roots, List.mem_flatMap]
    exact ⟨o, ho, by simp [hb, ha]⟩
  have hd : d ∈ s := closed a d hr (by simpa using hroots a hmem)
  have h1 := hclaims c hc
  have hs : s.contains c.id = true := by simpa [hid] using hd
  simp only [hs, Bool.not_true, Bool.false_or, Bool.and_eq_true, Bool.not_eq_true'] at h1
  rw [← contradictedB_iff, h1.2] at hcontra
  cases hcontra

theorem checkWeakest_sound {m : Model} (h : checkWeakest m = true) : WeakestPremise m := by
  intro c hc p hp pc hpc hid g k hg hk
  simp only [checkWeakest, List.all_eq_true] at h
  have h1 := h c hc p hp pc hpc
  simpa [hid, premiseOk, hg, hk] using h1

theorem check_sound {m : Model} (h : check m = true) :
    Agrees m ∧ VerdictSound m ∧ WeakestPremise m := by
  simp only [check, Bool.and_eq_true] at h
  exact ⟨checkAgrees_sound h.1.1, checkVerdict_sound h.1.2, checkWeakest_sound h.2⟩

/-! ## General lemma (not about data) -/

/-- Adding a disputed result never turns a claim that is not contradicted into a contradicted one.
    `Contradicted` reads the claim's own disputes, so this holds for any model. -/
theorem dispute_monotone (m : Model) (c : ClaimRec) (x : Nat) (h : ¬ Contradicted m c) :
    ¬ Contradicted m { c with disputes := x :: c.disputes } := by
  intro ⟨r, hr, hd, hna⟩
  refine h ⟨r, hr, hd, fun ha => hna ?_⟩
  rcases ha with ha | ha | ha
  · exact Or.inl (List.mem_cons_of_mem _ ha)
  · exact Or.inr (Or.inl ha)
  · exact Or.inr (Or.inr ha)

/-! ## Diagnostics (unproved; used only to explain a failed build) -/

def violations (m : Model) (name : Nat → String) : List String :=
  (m.claims.flatMap fun c =>
    (c.refuters.filterMap fun r =>
      if answeredB m c r.result == r.kernelAnswered then none
      else some s!"R4 claim {name c.id} result {name r.result}: recomputed answered={answeredB m c r.result}, kernel={r.kernelAnswered}") ++
    (if contradictedB m c == decide (c.kernelStatus = some .contradicted) then []
     else [s!"R4 claim {name c.id}: recomputed contradicted={contradictedB m c}, kernelStatus={reprStr c.kernelStatus}"]) ++
    (if decide (c.kernelStatus = none) && !c.refuters.isEmpty then
      [s!"R4 claim {name c.id}: kernelStatus null but has refuters"] else [])) ++
  (m.options.flatMap fun o =>
    if o.supportedB then
      (m.closure o.argumentsFor).flatMap fun d => m.claims.filterMap fun c =>
        if c.id == d && contradictedB m c then
          some s!"R5 option {name o.id}: contradicted claim {name c.id}" else none
    else []) ++
  (m.claims.flatMap fun c => c.premises.flatMap fun p => m.claims.filterMap fun pc =>
    if pc.id == p && !premiseOk c pc then
      some s!"R6 claim {name c.id} is more certain than premise {name pc.id}" else none)

end OncoCert
