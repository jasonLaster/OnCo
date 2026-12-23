import Lean
open Lean

namespace PatientCert
structure Input where
  name : String
  source : String
  trust : String
  factTrust : String
  replaced : Bool
  permitted : Bool
  deriving FromJson

def valid (s : String) : Bool := s == "checked" || s == "authored-judgement"
def usable (i : Input) : Bool :=
  !i.name.isEmpty && (!i.source.isEmpty && !i.permitted) && valid i.trust && valid i.factTrust && !i.replaced

structure Evidence where
  input : Input
  ok : usable input = true

-- Nonempty witnesses by construction. A negation changes polarity, not provenance.
structure Witness where
  first : Evidence
  rest : List Evidence := []

def merge (a b : Witness) : Witness := ⟨a.first, a.rest ++ b.first :: b.rest⟩
inductive Answer where
  | yes (w : Witness)
  | no (w : Witness)
  | pending
open Answer

def tag : Answer → Option Bool
  | yes _ => some true
  | no _ => some false
  | pending => none

def negate : Answer → Answer
  | yes w => no w
  | no w => yes w
  | pending => pending

def both : Answer → Answer → Answer
  | no w, _ => no w
  | _, no w => no w
  | yes a, yes b => yes (merge a b)
  | _, _ => pending

def evidence : Answer → List Evidence
  | yes w | no w => w.first :: w.rest
  | pending => []

theorem trusted (a : Answer) (e : Evidence) (_ : e ∈ evidence a) :
    valid e.input.trust = true ∧ valid e.input.factTrust = true ∧ e.input.replaced = false := by
  have h := e.ok
  simp [usable] at h
  exact ⟨h.1.1.2, h.1.2, h.2⟩

theorem failingRule (a : Answer) (h : tag a = some false) :
    ∃ e ∈ evidence a, e.input.name ≠ "" := by
  cases a with
  | no w =>
    have ok := w.first.ok
    simp [usable] at ok
    exact ⟨w.first, by simp [evidence], ok.1.1.1.1⟩
  | _ => simp [tag] at h

-- Each leaf admits one or both truth values. Empty is invalid and fails closed.
def decideLeaf (i : Input) (s : List Bool) : Answer :=
  if h : usable i = true then
    let w : Witness := ⟨⟨i,h⟩,[]⟩
    if s = [] then pending else if s.all id then yes w
    else if s.all (!·) then no w else pending
  else pending

inductive Tree where
  | leaf (i : Input) (key : Nat)
  | conj (l r : Tree)
  | neg (t : Tree)

abbrev Facts := Nat → List Bool
def eval (p : Facts) : Tree → Answer
  | .leaf i k => decideLeaf i (p k)
  | .conj l r => both (eval p l) (eval p r)
  | .neg t => negate (eval p t)

def Keeps (a b : Answer) := tag a ≠ none → tag b = tag a

theorem keepBoth {a b c d : Answer} (h : Keeps a b) (g : Keeps c d) :
    Keeps (both a c) (both b d) := by
  cases a <;> cases b <;> cases c <;> cases d <;> simp_all [Keeps, tag, both]

theorem keepLeaf (i : Input) {p q : List Bool} (ne : q ≠ []) (sub : q ⊆ p) :
    Keeps (decideLeaf i p) (decideLeaf i q) := by
  unfold decideLeaf
  by_cases ok : usable i = true
  · simp only [ok, ↓reduceDIte, ne, ↓reduceIte]
    by_cases empty : p = []
    · simp [empty, Keeps, tag]
    simp only [empty, ↓reduceIte]
    by_cases y : p.all id = true
    · have y' := List.all_eq_true.mpr (fun x hx => List.all_eq_true.mp y x (sub hx) : ∀ x ∈ q, id x = true)
      simp [y, y', Keeps]
    by_cases n : p.all (!·) = true
    · have n' : q.all (!·) = true := List.all_eq_true.mpr (fun x hx => List.all_eq_true.mp n x (sub hx))
      have ny : q.all id ≠ true := by
        intro yesQ
        obtain ⟨x,hx⟩ := List.exists_mem_of_ne_nil _ ne
        have a := List.all_eq_true.mp yesQ x hx
        have b := List.all_eq_true.mp n' x hx
        cases x <;> contradiction
      simp [y, ny, n, n', Keeps]
    simp [y,n,Keeps,tag]
  · simp [ok,Keeps]

theorem stable (t : Tree) (p q : Facts) (refines : ∀ k, q k ≠ [] ∧ q k ⊆ p k) :
    Keeps (eval p t) (eval q t) := by
  induction t with
  | leaf i k => exact keepLeaf i (refines k).1 (refines k).2
  | conj l r hl hr => exact keepBoth hl hr
  | neg t ih =>
    simp only [eval]
    cases h : eval p t <;> cases g : eval q t <;> simp_all [Keeps,tag,negate]

-- Any fixed predicate maps a nonempty subset to a nonempty subset of outcomes.
theorem stableSets {α : Type} (t : Tree) (p q : Nat → List α) (allowed : Nat → α → Bool)
    (h : ∀ k, q k ≠ [] ∧ q k ⊆ p k) :
    Keeps (eval (fun k => (p k).map (allowed k)) t) (eval (fun k => (q k).map (allowed k)) t) := by
  apply stable
  intro k
  constructor
  · simpa using (h k).1
  · intro v hv
    obtain ⟨x,hx,rfl⟩ := List.mem_map.mp hv
    exact List.mem_map.mpr ⟨x,(h k).2 hx,rfl⟩

-- Even changing every untrusted value cannot change the result or its witness.
def Agrees (p q : Facts) : Tree → Prop
  | .leaf i k => usable i = true → p k = q k
  | .conj l r => Agrees p q l ∧ Agrees p q r
  | .neg t => Agrees p q t

theorem independent (t : Tree) (p q : Facts) (h : Agrees p q t) : eval p t = eval q t := by
  induction t with
  | leaf i k =>
    by_cases ok : usable i = true
    · simp only [Agrees] at h
      simp [eval,h ok]
    · simp [eval,decideLeaf,ok]
  | conj l r hl hr => simp [eval,hl h.1,hr h.2]
  | neg t ih => simp [eval,ih h]

#print axioms independent
#print axioms stableSets
#print axioms stable
#print axioms failingRule
#print axioms trusted
end PatientCert

namespace PatientCert
structure Bounds where
  lo : Int
  hi : Int
  lower : Option Int
  upper : Option Int
  strictLo : Bool
  strictHi : Bool
  deriving FromJson

def alternatives (b : Bounds) : List Bool :=
  let below := fun v => b.lower.any (fun m => if b.strictLo then v ≤ m else v < m)
  let above := fun v => b.upper.any (fun m => if b.strictHi then v ≥ m else v > m)
  if b.hi < b.lo then [false,true]
  else if below b.hi || above b.lo then [false]
  else if below b.lo || above b.hi then [false,true]
  else [true]

structure Leaf where
  input : Input
  possible : List String
  allowed : List String
  bounds : Option Bounds
  gtnOmitted : Bool
  deriving FromJson

def outcomes (l : Leaf) : List Bool :=
  if l.gtnOmitted then [true]
  else match l.bounds with
  | some b => alternatives b
  | none => l.possible.map fun x => l.allowed.contains x

structure Row where
  name : String
  expected : String
  tokens : List Json
  deriving FromJson

def check (r : Row) : Except String Answer := do
  let mut stack : List Tree := []
  let mut facts : Array (List Bool) := #[]
  for token in r.tokens do
    match token, stack with
    | .str "not", a :: tail => stack := .neg a :: tail
    | .str "all", b :: a :: tail => stack := .conj a b :: tail
    | .str "any", b :: a :: tail => stack := .neg (.conj (.neg a) (.neg b)) :: tail
    | _, _ =>
      let l : Leaf ← fromJson? token
      stack := .leaf l.input facts.size :: stack
      facts := facts.push (outcomes l)
  let [t] := stack | throw "bad expression"
  return eval (fun k => facts[k]?.getD [true,false]) t

def label : Answer → String
  | .yes _ => "met"
  | .no _ => "not-met"
  | .pending => "unknown"
end PatientCert

open PatientCert
def main : IO Unit := do
  let stdin ← IO.getStdin
  let mut count := 0
  let mut errors := 0
  repeat
    let line ← stdin.getLine
    if line.isEmpty then break
    let row : Row ← IO.ofExcept (Json.parse line >>= fromJson?)
    let a ← IO.ofExcept (check row)
    count := count + 1
    let names := (evidence a).map fun e => (e.input.name, e.input.source)
    IO.println (toJson (row.name, label a, names)).compress
    if label a != row.expected then
      errors := errors + 1
      IO.eprintln s!"mismatch {row.name} {label a} expected {row.expected}"
  IO.eprintln s!"{errors} mismatches of {count}"
  if count == 0 || errors != 0 then throw (IO.userError "differential failed")
