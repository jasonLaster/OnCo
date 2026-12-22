import OncoCert.Core
import OncoCert.Checked
namespace OncoCert
open Data

/-- Certificate for the edition in Data.lean. `model_check` is proved in Checked.lean. -/
theorem edition_certified : Agrees model ∧ VerdictSound model ∧ WeakestPremise model :=
  check_sound model_check

#print axioms edition_certified
#print axioms check_sound
#print axioms dispute_monotone

/-! ## Sanity theorems on tiny hand-written models -/
namespace Sanity

def direct : Refuter :=
  { result := 9, relation := .excludes, harder := false, gaps := [], kernelAnswered := false }
def claim (id : Nat) : ClaimRec :=
  { id, tier := some .moderate, premises := [], disputes := [], defeaters := [], refuters := [],
    kernelStatus := some .unchallenged }
def opt (args : List Nat) (vs : List Verdict := [.supported]) : OptionRec :=
  { id := 100, argumentsFor := args, branches := vs.map fun v => { index := 0, verdict := v } }
def one (c : ClaimRec) (supports : List (Nat × List Nat) := []) : Model :=
  { claims := [c], supports, options := [opt [c.id]] }

/-! R1: only a direct refuter contradicts. -/
def refuted : ClaimRec := { claim 0 with refuters := [direct], kernelStatus := some .contradicted }
def scopedRef : ClaimRec :=
  { claim 0 with refuters := [{ direct with gaps := [.population] }], kernelStatus := some .qualified }
def harderRef : ClaimRec :=
  { claim 0 with refuters := [{ direct with harder := true }], kernelStatus := some .qualified }
theorem r1_direct_rejected : check (one refuted) = false := by decide
theorem r1_scoped_accepted : check (one scopedRef) = true := by decide
theorem r1_indirect_accepted : check (one harderRef) = true := by decide

/-! R2/R5: an unanswered direct refuter under a supported option is rejected by R5 alone;
    the same refuter answered in each of the three ways is accepted. -/
theorem r5_unanswered_rejected :
    checkVerdict (one refuted) = false ∧ checkAgrees (one refuted) = true := by decide
def answeredRef : ClaimRec :=
  { claim 0 with refuters := [{ direct with kernelAnswered := true }], kernelStatus := some .answered }
def byDispute : ClaimRec := { answeredRef with disputes := [9] }
def byResult : ClaimRec :=
  { answeredRef with defeaters := [{ id := 50, basisResult := some 9, basisClaim := none }] }
def byClaim : ClaimRec :=
  { answeredRef with defeaters := [{ id := 50, basisResult := none, basisClaim := some 7 }] }
theorem r2_dispute_accepted : check (one byDispute) = true := by decide
theorem r2_basisResult_accepted : check (one byResult) = true := by decide
theorem r2_basisClaim_accepted : check (one byClaim [(7, [9])]) = true := by decide
theorem r2_basisClaim_without_support_rejected : check (one byClaim [(7, [8])]) = false := by decide

/-! R3: one unanswered direct refuter is enough beside an answered one. -/
def mixed : ClaimRec :=
  { byDispute with
    refuters := [{ direct with kernelAnswered := true }, { direct with result := 8 }]
    kernelStatus := some .contradicted }
theorem r3_one_open_rejected : checkVerdict (one mixed) = false := by decide
theorem r3_all_answered_accepted :
    check (one { mixed with disputes := [9, 8], kernelStatus := some .answered
                            refuters := [{ direct with kernelAnswered := true },
                                         { direct with result := 8, kernelAnswered := true }] }) = true := by
  decide

/-! R4: disagreement with the kernel is rejected. -/
theorem r4_kernelAnswered_disagrees_rejected :
    checkAgrees (one { byDispute with refuters := [direct] }) = false := by decide
theorem r4_qualified_with_open_direct_rejected :
    checkAgrees (one { refuted with kernelStatus := some .qualified }) = false := by decide
theorem r4_null_status_with_refuter_rejected :
    checkAgrees (one { scopedRef with kernelStatus := none }) = false := by decide
theorem r4_null_status_without_refuter_accepted :
    check (one { claim 0 with kernelStatus := none }) = true := by decide

/-! R5: the veto reaches premises and any branch. -/
def viaPremise (vs : List Verdict) : Model :=
  { claims := [{ claim 0 with premises := [1] },
               { claim 1 with refuters := [direct], kernelStatus := some .contradicted }]
    supports := [], options := [opt [0] vs] }
theorem r5_via_premise_rejected : checkVerdict (viaPremise [.supported]) = false := by decide
theorem r5_second_branch_rejected :
    checkVerdict (viaPremise [.contested, .supported]) = false := by decide
theorem r5_never_supported_accepted :
    check (viaPremise [.contested, .uncertain]) = true := by decide

/-! R6: weakest premise, with the `untested` exemption. -/
def premised (top bottom : Option Grade) : Model :=
  { claims := [{ claim 0 with tier := top, premises := [1] }, { claim 1 with tier := bottom }]
    supports := [], options := [] }
theorem r6_above_premise_rejected : checkWeakest (premised (some .high) (some .low)) = false := by decide
theorem r6_at_premise_accepted : check (premised (some .low) (some .low)) = true := by decide
theorem r6_untested_premise_accepted : check (premised (some .high) none) = true := by decide
theorem r6_untested_claim_accepted : check (premised none (some .veryLow)) = true := by decide

/-! A premise cycle terminates. -/
def cyc : Model :=
  { claims := [{ claim 0 with premises := [1] }, { claim 1 with premises := [0] }]
    supports := [], options := [opt [0]] }
theorem cycle_accepted : check cyc = true := by decide

end Sanity
end OncoCert
