/-! Why a contrary study does or does not count against a claim, derived from the recorded facts.

`derive` reads `Facts` and nothing else. `Facts` holds records as published: printed ratios and intervals,
populations, arms, cohorts, citations. The engine's reading is a separate type, `Reading`, which `derive` never
receives, so it cannot be copied into the derivation. The two meet only in `matches`.

The rulebook (endpoint families, exhaustive dimensions, definitions between dimensions) is written here by hand from
docs/REFUTATION.md. `Rulebook.agrees` compares it with the engine's tables so that a later change to either is seen.

No Mathlib, no `sorry`, no `native_decide`. Every function is structurally recursive so that the kernel can run it. -/
namespace OncoRefutation

/-- A name is its UTF-8 bytes read as one number, which the kernel compares quickly. -/
abbrev Name := Nat

def encode (s : String) : Nat := s.toUTF8.foldl (fun n b => n * 256 + b.toNat) 0

open Lean in
macro:max "nm!" s:str : term => return Syntax.mkNumLit (toString (encode s.getString))

/-- Exact printed decimal, `num / den`. -/
structure Q where
  num : Int
  den : Nat
  deriving DecidableEq, Repr

def Q.lt (a b : Q) : Bool := decide (a.num * b.den < b.num * a.den)
def Q.one : Q := ⟨1, 1⟩
def Q.zero : Q := ⟨0, 1⟩
/-- Read only for a positive ratio. -/
def Q.inv (a : Q) : Q := ⟨a.den, a.num.toNat⟩

/-! ## Facts, as recorded -/

structure Item where
  kind : Name
  id : Name
  qualifier : Option Name
  deriving DecidableEq

structure Dim where
  dim : Name
  values : List Name

structure Situation where
  cancer : Name
  dims : List Dim

structure Test where
  p : Option Q
  sidedness : Option Name
  type : Option Name
  relation : Option Name

structure Result where
  id : Name
  pmid : Name
  kind : Name
  perUnit : Bool
  referenceGroup : Option Name
  measure : Option Name
  estimate : Option Q
  interval : Option (Q × Q)
  test : Option Test
  groupBasis : Option Name
  analysisMethod : Option Name
  subgroup : Bool
  analysis : Option Name
  timeOrigin : Option Name
  cohort : Option Name
  supersedes : Option Name
  landmark : Option Name

structure Binding where
  result : Name
  population : List Situation
  endpoint : Name
  intervention : List Item
  comparator : List Item
  background : List Item
  comparatorKind : Option Name
  regimen : Option Name
  assay : Option Name

structure Cohort where
  id : Name
  parents : List Name
  trial : Option Name
  overlaps : List Name

structure Citation where
  result : Name
  claim : Name
  direction : Name
  inference : Name

structure Doubt where
  id : Name
  targetClaim : Option Name
  targetResult : Option Name
  basisResult : Option Name
  basisClaim : Option Name

structure Line where
  result : Name
  direction : Name
  inference : Name

structure Claim where
  id : Name
  kind : Name
  endpoint : Option Name
  timeOrigin : Option Name
  intervention : List Item
  comparator : List Item
  situation : Situation
  regimen : Option Name
  assay : Option Name
  searches : Nat
  lines : List Line

structure Facts where
  claim : Claim
  results : List Result
  bindings : List Binding
  cohorts : List Cohort
  citations : List Citation
  doubts : List Doubt
  parents : List (Name × Name)

/-! ## The rulebook -/

inductive Family | death | event | response
  deriving DecidableEq, Repr

def deathEndpoints : List Name := [nm!"overall-survival", nm!"breast-cancer-mortality", nm!"prostate-cancer-mortality",
  nm!"disease-specific-survival", nm!"early-death",
  nm!"all-cause-mortality", nm!"cancer-mortality", nm!"other-cause-mortality"]
def eventEndpoints : List Name := [nm!"progression-free-survival", nm!"event-free-survival", nm!"disease-free-survival",
  nm!"invasive-disease-free-survival", nm!"distant-disease-free-survival", nm!"recurrence-free-survival",
  nm!"radiographic-progression-free-survival", nm!"local-recurrence", nm!"cns-recurrence", nm!"time-to-recurrence",
  nm!"distant-metastasis", nm!"clinical-progression", nm!"axillary-recurrence", nm!"locoregional-recurrence",
  nm!"invasive-breast-cancer-recurrence-free-interval", nm!"nipple-areola-recurrence", nm!"contralateral-breast-cancer",
  nm!"ipsilateral-breast-tumour-recurrence", nm!"locoregional-recurrence-free", nm!"breast-cancer-free-interval",
  nm!"biochemical-or-clinical-failure", nm!"disease-related-treatment-failure", nm!"tme-free-survival",
  nm!"local-regrowth", nm!"local-treatment-failure", nm!"local-treatment-success", nm!"second-primary",
  nm!"port-site-metastasis",
  nm!"distant-recurrence-free-survival", nm!"metastasis-free-survival", nm!"time-to-progression",
  nm!"time-to-first-subsequent-therapy", nm!"recurrence", nm!"cancer-incidence",
  nm!"local-control", nm!"psa-progression", nm!"time-to-psa-progression"]
def responseEndpoints : List Name := [nm!"objective-response", nm!"complete-response", nm!"complete-response-or-better",
  nm!"stringent-complete-response", nm!"pathologic-complete-response", nm!"major-pathologic-response",
  nm!"clinical-complete-response", nm!"mrd-negativity", nm!"mrd-negative-complete-response", nm!"hcg-normalisation",
  nm!"psa-response", nm!"ctdna-detection",
  nm!"tumour-shrinkage", nm!"disease-control", nm!"clinical-benefit",
  nm!"best-overall-response", nm!"duration-of-response", nm!"partial-response",
  nm!"stable-disease", nm!"progressive-disease", nm!"very-good-partial-response-or-better",
  nm!"major-molecular-response", nm!"ctdna-clearance", nm!"time-to-response",
  nm!"transfusion-independence", nm!"spleen-volume-response"]

/-- Endpoints that name one event. A harm, a function or care received does not, and has no family here. -/
def family (e : Name) : Option Family :=
  if deathEndpoints.contains e then some .death
  else if eventEndpoints.contains e then some .event
  else if responseEndpoints.contains e then some .response
  else none

/-- `b` is a harder outcome than `a`: response, then event, then death. -/
def harderThan : Family → Family → Bool
  | .response, .event | .response, .death | .event, .death => true
  | _, _ => false

/-- Dimensions on which nobody is unclassified: leaving one open and listing every value are the same people. -/
def exhaustiveDims : List Dim := [⟨nm!"ageBand", [nm!"under-70", nm!"70-or-older"]⟩,
  ⟨nm!"axillaryNodes", [nm!"none", nm!"1-3", nm!"4-or-more"]⟩,
  ⟨nm!"polypSizeBand", [nm!"le5", nm!"6to9", nm!"ge10"]⟩,
  ⟨nm!"gbmAgeGroup", [nm!"under-65", nm!"65-or-older"]⟩]

/-- In these cancers, people within `within` on `source` are within `values` on `target`. -/
structure Definition where
  cancer : Name
  source : Name
  within : List Name
  target : Name
  values : List Name
  all : List Name

/-- Pancreatic cancer: metastatic on the staging scan and stage IV are the same people, read in all four directions.
    GTN: FIGO stage IV implies high-risk/non-low-risk setting (and its contrapositive: low-risk settings exclude stage IV). -/
def definitions : List Definition :=
  let scan := nm!"resectability"; let stage := nm!"clinicalStage"; let cancer := nm!"pancreatic"
  let scans := [nm!"resectable", nm!"borderline", nm!"locally-advanced", nm!"metastatic"]
  let stages := [nm!"I", nm!"II", nm!"III", nm!"IV"]
  let local' := [nm!"resectable", nm!"borderline", nm!"locally-advanced"]; let early := [nm!"I", nm!"II", nm!"III"]
  let gtnCancer := nm!"gestational-trophoblastic"; let gtn := nm!"gtnSetting"
  let gtnAll := [nm!"low", nm!"upper-low", nm!"adverse", nm!"high", nm!"induction", nm!"pstt-local", nm!"pstt-spread", nm!"other"]
  let gtnHigh := [nm!"high", nm!"induction", nm!"pstt-local", nm!"pstt-spread", nm!"other"]
  let gtnLow := [nm!"low", nm!"upper-low", nm!"adverse"]
  [⟨cancer, scan, [nm!"metastatic"], stage, [nm!"IV"], stages⟩, ⟨cancer, stage, early, scan, local', scans⟩,
   ⟨cancer, stage, [nm!"IV"], scan, [nm!"metastatic"], scans⟩, ⟨cancer, scan, local', stage, early, stages⟩,
   ⟨gtnCancer, stage, [nm!"IV"], gtn, gtnHigh, gtnAll⟩, ⟨gtnCancer, gtn, gtnLow, stage, early, stages⟩]

/-! ## Populations -/

/-- Strict ancestors by the recorded parent links. -/
def ancestorsAux (parents : List (Name × Name)) (start : Name) : Nat → Name → List Name → List Name
  | 0, _, acc => acc
  | n+1, x, acc =>
    match parents.find? (·.1 == x) with
    | none => acc
    | some (_, up) => if up == start || acc.contains up then acc else ancestorsAux parents start n up (up :: acc)
def ancestors (parents : List (Name × Name)) (x : Name) : List Name := ancestorsAux parents x parents.length x []

inductive How | broader | narrower | partly | differs
  deriving DecidableEq, Repr

/-- How `b`'s people stand to `a`'s. `none`: the same. -/
def relateLists (a b : List Name) : Option How :=
  let inside := b.filter a.contains
  if inside.isEmpty then some .differs
  else if b.all a.contains then (if a.all b.contains then none else some .narrower)
  else if a.all b.contains then some .broader else some .partly

/-- The values a dimension admits. `none`: open, which also holds the people nobody classified. -/
abbrev Admitted := Option (List Name)

/-- An open dimension is strictly wider than any list of its values. -/
def relate : Admitted → Admitted → Option How
  | none, none => none
  | none, some _ => some .narrower
  | some _, none => some .broader
  | some a, some b => relateLists a b

def Situation.at (s : Situation) (d : Name) : Option (List Name) := (s.dims.find? (·.dim == d)).map (·.values)

def admits (s : Situation) (d : Name) : Admitted :=
  match s.at d with
  | some v => some v
  | none => (exhaustiveDims.find? (·.dim == d)).map (·.values)

def Situation.put (s : Situation) (d : Name) (v : List Name) : Situation :=
  { s with dims := if s.dims.any (·.dim == d) then s.dims.map (fun x => if x.dim == d then ⟨d, v⟩ else x) else s.dims ++ [⟨d, v⟩] }

/-- One definition applied. A definition that would leave nobody is not applied. -/
def applyDefinition (s : Situation) (r : Definition) : Situation :=
  match s.at r.source with
  | none => s
  | some v =>
    if !v.all r.within.contains then s
    else
      let next := ((s.at r.target).getD r.all).filter r.values.contains
      if next.isEmpty then s else s.put r.target next

/-- The same people with every definition written out. Each round can only narrow, and two dimensions of four values
    settle within eight rounds. -/
def writeOut (parents : List (Name × Name)) (s : Situation) : Situation :=
  let mine := definitions.filter fun r => r.cancer == s.cancer || (ancestors parents s.cancer).contains r.cancer
  if mine.isEmpty then s else (List.range 8).foldl (fun s _ => mine.foldl applyDefinition s) s

/-- `none`: the same cancer. -/
def relateCancer (parents : List (Name × Name)) (claim result : Name) : Option How :=
  if claim == result then none
  else if (ancestors parents claim).contains result then some .broader
  else if (ancestors parents result).contains claim then some .narrower
  else some .differs

def cancerGap (parents : List (Name × Name)) (claim : Situation) (branches : List Situation) : Option How :=
  let kinds := branches.map fun b => relateCancer parents claim.cancer b.cancer
  if kinds.all (· == none) then none
  else if kinds.contains (some .broader) then some .broader
  else if kinds.contains (some .differs) then
    (if kinds.contains none || kinds.contains (some .narrower) then some .partly else some .differs)
  else some .narrower

/-- All a union of populations admits on one dimension. -/
def admitsAny (branches : List Situation) (d : Name) : Admitted :=
  branches.foldl (fun acc b => match acc, admits b d with
    | some xs, some ys => some (xs ++ ys)
    | _, _ => none) (some [])

/-- Departures on the cancer and on each dimension the claim states. -/
def statedGaps (parents : List (Name × Name)) (claim : Situation) (branches : List Situation) : List (Name × How) :=
  let wide := branches.map (writeOut parents)
  let c := writeOut parents claim
  ((cancerGap parents claim branches).map fun h => (nm!"cancer", h)).toList ++
  claim.dims.filterMap fun d => (relate (admits c d.dim) (admitsAny wide d.dim)).map fun h => (d.dim, h)

/-- Somebody the claim speaks for could be in this branch. -/
def touches (parents : List (Name × Name)) (claim branch : Situation) : Bool :=
  let c := writeOut parents claim; let b := writeOut parents branch
  relateCancer parents claim.cancer branch.cancer != some .differs &&
  (c.dims ++ b.dims).all fun d => relate (admits c d.dim) (admits b d.dim) != some .differs

/-- The result counted nobody the claim speaks for: apart on one dimension, or a union with no branch that touches it. -/
def otherPeople (parents : List (Name × Name)) (claim : Situation) (branches : List Situation) : Bool :=
  (statedGaps parents claim branches).any (·.2 == .differs) ||
  (decide (branches.length ≥ 2) && branches.all fun b => !touches parents claim b)

/-- Restrictions only the result states, on every branch: it measured part of the claim's people. -/
def unstatedGaps (parents : List (Name × Name)) (claim : Situation) (branches : List Situation) : List (Name × How) :=
  match branches with
  | [] => []
  | b :: rest => b.dims.filterMap fun d =>
    if (claim.at d.dim).isSome || !rest.all (fun x => (x.at d.dim).isSome) then none
    else if branches.all fun x => relate (admits (writeOut parents x) d.dim) (admits (writeOut parents claim) d.dim) != none
      then some (d.dim, .narrower) else none

/-! ## Reading a ratio against no effect -/

inductive Side | below | neither | above
  deriving DecidableEq, Repr

def Side.other : Side → Side
  | .below => .above | .neither => .neither | .above => .below

structure Ratio where
  measure : Option Name
  interval : Option (Q × Q)
  establishes : Side

def sideOf (x : Q) : Side := if x.lt .one then .below else if Q.one.lt x then .above else .neither

def superiority (t : Test) : Bool := t.type.getD nm!"superiority" == nm!"superiority"
def twoSided (t : Test) : Bool := t.sidedness != some nm!"one-sided"
def isMore (r : Name) : Bool := r == nm!"greater-than" || r == nm!"greater-than-or-equal"
def isLess (r : Name) : Bool := r == nm!"less-than" || r == nm!"less-than-or-equal"

/-- A two-sided superiority test printed below 0.05. -/
def testShows (t : Test) : Bool :=
  match t.p with
  | none => false
  | some p => p.lt ⟨5, 100⟩ && twoSided t && superiority t && !isMore (t.relation.getD nm!"equal")

/-- A ratio of two named groups. `swap` reads it with the arms exchanged, which a ratio of zero does not allow. -/
def readRatio (r : Result) (swap : Bool) : Option Ratio :=
  if r.kind != nm!"relative-effect" || r.perUnit || r.referenceGroup == none || r.referenceGroup == some nm!"not-stated" then none
  else match r.estimate with
    | none => none
    | some e =>
      if swap && !Q.zero.lt e then none
      else
        let est := if swap then e.inv else e
        let interval := match r.interval with
          | none => none
          | some (l, u) => if !swap then some (l, u) else if Q.zero.lt l then some (u.inv, l.inv) else none
        let establishes := match interval, r.test with
          | some (l, u), _ => if u.lt .one then .below else if Q.one.lt l then .above else .neither
          | none, some t => if testShows t then sideOf est else .neither
          | none, none => .neither
        some ⟨r.measure, interval, establishes⟩

/-- Whether a supporting ratio can show that there is no difference, and not only fail to show one. -/
def settles (r : Result) (x : Ratio) : Bool :=
  x.interval.isSome || match r.test with
    | none => false
    | some t => match t.p with
      | none => false
      | some p => twoSided t && superiority t &&
          !(if p.lt ⟨5, 100⟩ then isMore (t.relation.getD nm!"equal") else isLess (t.relation.getD nm!"equal"))

/-! ## Looking records up -/

def Facts.result (f : Facts) (id : Name) : Option Result := f.results.find? (·.id == id)
def Facts.binding (f : Facts) (id : Name) : Option Binding := f.bindings.find? (·.result == id)

/-- A later cut of the same estimate replaces this one. Rates at two landmarks are two estimates. -/
def replaced (f : Facts) (r : Result) : Bool :=
  match (f.results.filter (·.supersedes == some r.id)).getLast? with
  | none => false
  | some later => r.landmark == none || later.landmark == none || r.landmark == later.landmark

def armsOf (b : Binding) : List Item × List Item := (b.background ++ b.intervention, b.background ++ b.comparator)
def sameItems (a b : List Item) : Bool := a.isPerm b

def Facts.cohort (f : Facts) (id : Name) : Option Cohort := f.cohorts.find? (·.id == id)
def Facts.parentsOf (f : Facts) (id : Name) : List Name := ((f.cohort id).map (·.parents)).getD []

/-- A cohort and every cohort it lies inside. -/
def chainAux (f : Facts) : Nat → List Name → List Name → List Name
  | 0, _, acc => acc
  | _+1, [], acc => acc
  | n+1, x :: rest, acc => if acc.contains x then chainAux f n rest acc else chainAux f n (f.parentsOf x ++ rest) (x :: acc)
def chain (f : Facts) (x : Name) : List Name :=
  chainAux f (2 + (f.cohorts.map (·.parents.length)).sum) [x] []

def meet (a b : List Name) : Bool := a.any b.contains

def shareCohort (f : Facts) (a b : Name) : Bool :=
  let ca := chain f a; let cb := chain f b
  let declared := fun (xs ys : List Name) => xs.any fun x => meet (((f.cohort x).map (·.overlaps)).getD []) ys
  ca.contains b || cb.contains a || declared ca cb || declared cb ca

def sameTrialAndRoot (f : Facts) (a b : Name) : Bool :=
  let ca := chain f a; let cb := chain f b
  let trials := fun (xs : List Name) => xs.filterMap fun x => (f.cohort x).bind (·.trial)
  let roots := fun (xs : List Name) => xs.filter fun x => (f.parentsOf x).isEmpty
  meet (trials ca) (trials cb) && meet (roots ca) (roots cb)

/-- The two results may count some of the same people. -/
def samePeople (f : Facts) (a b : Result) : Bool :=
  a.id == b.id || a.pmid == b.pmid || match a.cohort, b.cohort with
    | some x, some y => shareCohort f x y || sameTrialAndRoot f x y
    | _, _ => false

/-! ## What the claim asserts -/

def randomizedReading (i : Name) : Bool := i == nm!"randomized-comparison" || i == nm!"randomized-subgroup"
def modelled (r : Result) : Bool :=
  match r.analysisMethod with
  | none => false
  | some m => m == nm!"ipcw" || m == nm!"rpsft" || m == nm!"two-stage"
/-- Its groups are the arms assigned, and it is the trial and not a model of it. -/
def assigned (r : Result) : Bool := r.groupBasis == some nm!"assigned-treatment" && !modelled r
/-- A subgroup, or a look after the fact. -/
def lesserAnalysis (r : Result) : Option Name :=
  if r.subgroup then some nm!"subgroup"
  else if r.analysis == some nm!"post-hoc" || r.analysis == some nm!"exploratory" then r.analysis else none

structure Witness where
  result : Result
  binding : Binding
  ratio : Ratio
  randomized : Bool

def witnessOf (f : Facts) (endpoint : Name) (l : Line) : Option Witness :=
  if l.direction != nm!"supports" then none
  else match f.result l.result, f.binding l.result with
    | some r, some b =>
      if replaced f r || b.endpoint != endpoint || b.comparatorKind == some nm!"none"
        || !sameItems (armsOf b).1 f.claim.intervention || !sameItems (armsOf b).2 f.claim.comparator then none
      else (readRatio r false).map fun x => ⟨r, b, x, randomizedReading l.inference && assigned r⟩
    | _, _ => none

/-- One per result, at its first supporting line. -/
def witnesses (f : Facts) (endpoint : Name) : List Witness :=
  (f.claim.lines.filterMap (witnessOf f endpoint)).foldl
    (fun acc w => if acc.any (·.result.id == w.result.id) then acc else acc ++ [w]) []

inductive Silent | notComparative | endpointNotComparable | noOrientedEstimate | mixedSides | directionUnknown
  deriving DecidableEq, Repr

/-- `side = .neither`: the claim is of no difference. -/
structure Assertion where
  endpoint : Name
  family : Family
  side : Side
  witnesses : List Witness

def Witness.strength (w : Witness) : Nat :=
  (if w.randomized then 0 else 2) + (if (lesserAnalysis w.result).isSome then 1 else 0)
def Assertion.strength (a : Assertion) : Nat := a.witnesses.foldl (fun n w => min n w.strength) 3

def assertion (f : Facts) : Except Silent Assertion :=
  match f.claim.endpoint with
  | none => .error .notComparative
  | some e =>
    if f.claim.kind != nm!"effect" || f.claim.intervention.isEmpty then .error .notComparative
    else match family e with
      | none => .error .endpointNotComparable
      | some fam =>
        let ws := witnesses f e
        let below := ws.any (·.ratio.establishes == .below); let above := ws.any (·.ratio.establishes == .above)
        if ws.isEmpty then .error .noOrientedEstimate
        else if below && above then .error .mixedSides
        else if below then .ok ⟨e, fam, .below, ws⟩
        else if above then .ok ⟨e, fam, .above, ws⟩
        else if ws.all fun w => settles w.result w.ratio then .ok ⟨e, fam, .neither, ws⟩
        else .error .directionUnknown

/-! ## Why a result does or does not count -/

inductive Gap
  | population (dim : Name) (how : How)
  | endpoint (claim result : Name)
  | regimen
  | control
  | clock (result : Name)
  | assay (claim result : Name)
  | sameStudy
  | analysis (what : Name)
  | design
  deriving DecidableEq, Repr

/-- How a readable result stands to what the claim asserts. Only the first two count against it. -/
inductive Relation | opposes | excludes | compatible | agrees
  deriving DecidableEq, Repr

def apart (a b : Q × Q) : Bool := a.2.lt b.1 || b.2.lt a.1

/-- Wholly apart from every interval the claim rests on, on the same measure, with at least one to be apart from. -/
def setApart (a : Assertion) (x : Ratio) : Bool :=
  match x.interval with
  | none => false
  | some i =>
    let own := a.witnesses.filterMap fun w => if w.ratio.measure == x.measure then w.ratio.interval else none
    !own.isEmpty && own.all (apart · i)

def relation (a : Assertion) (x : Ratio) : Relation :=
  if x.establishes == a.side then .agrees
  else match a.side, x.establishes with
    | .neither, _ => if setApart a x then .opposes else .compatible
    | _, .neither => if setApart a x then .excludes else .compatible
    | _, _ => .opposes

/-- A claim reads it as a randomized comparison, and its groups are the arms assigned. -/
def randomized (f : Facts) (r : Result) : Bool :=
  assigned r && f.citations.any fun c => c.result == r.id && randomizedReading c.inference

def note (b : Bool) (g : Gap) : List Gap := if b then [g] else []

/-- Every departure of the result from the claim's own terms. -/
def gaps (f : Facts) (a : Assertion) (r : Result) (b : Binding) (independent : Bool) : List Gap :=
  let c := f.claim
  let regimen := c.regimen <|> a.witnesses.findSome? (·.binding.regimen)
  let assay := c.assay <|> a.witnesses.findSome? (·.binding.assay)
  let controls := a.witnesses.filterMap (·.binding.comparatorKind)
  let clocks := c.timeOrigin.toList ++ a.witnesses.filterMap (·.result.timeOrigin)
  (statedGaps f.parents c.situation b.population ++ unstatedGaps f.parents c.situation b.population).map (fun (d, h) => .population d h) ++
  note (b.endpoint != a.endpoint) (.endpoint a.endpoint b.endpoint) ++
  note (regimen != b.regimen) .regimen ++
  (match b.comparatorKind with
    | some k => note (c.comparator.isEmpty && !controls.isEmpty && !controls.contains k) .control
    | none => []) ++
  (match r.timeOrigin with
    | some t => note (!clocks.isEmpty && !clocks.contains t) (.clock t)
    | none => []) ++
  (match assay, b.assay with
    | some x, some y => note (x != y) (.assay x y)
    | _, _ => []) ++
  note (!independent) .sameStudy ++
  (match lesserAnalysis r with
    | some what => note (a.strength % 2 == 0) (.analysis what)
    | none => []) ++
  note (decide (a.strength < 2) && !randomized f r) .design

inductive Reply | line | doubt (id : Name)
  deriving DecidableEq, Repr

/-- A doubt sits on the claim, or on a result the claim cites. -/
def onClaim (c : Claim) (d : Doubt) : Bool :=
  match d.targetClaim, d.targetResult with
  | some t, _ => t == c.id
  | none, some r => c.lines.any (·.result == r)
  | none, none => false

/-- How the claim already names the result: a disputing line, or a doubt resting on it or on a claim it supports. -/
def reply (f : Facts) (result : Name) : Option Reply :=
  if f.claim.lines.any fun l => l.direction == nm!"disputes" && l.result == result then some .line
  else (f.doubts.find? fun d => onClaim f.claim d && (d.basisResult == some result ||
      f.citations.any fun c => d.basisClaim == some c.claim && c.result == result && c.direction == nm!"supports")).map (.doubt ·.id)

inductive Tier | direct | scoped | indirect
  deriving DecidableEq, Repr

structure Finding where
  result : Name
  relation : Relation
  tier : Tier
  gaps : List Gap
  independent : Bool
  randomized : Bool
  reply : Option Reply
  citedBy : List Name
  deriving DecidableEq

/-- Why a result on the claim's treatments is not counted against it. -/
inductive Unused
  | citedAsSupport | noComparison | otherTreatments | endpointOutside | otherPeople | notARatio | replaced | harderButNotOpposite
  deriving DecidableEq, Repr

inductive Outcome
  | unused (why : Unused)
  | weighed (relation : Relation) (independent sameEndpoint establishes : Bool) (finding : Finding)

def comparesArms (f : Facts) (b : Binding) (swap : Bool) : Bool :=
  let (i, k) := armsOf b
  if swap then !k.isEmpty && sameItems k f.claim.intervention && sameItems i f.claim.comparator
  else sameItems i f.claim.intervention && sameItems k f.claim.comparator

/-- A hazard measures the terminating event. For other ratios a duration alone
does not specify whether the numerator counts events or event-free people. -/
def failureTimes : List Name := [
  nm!"overall-survival", nm!"disease-specific-survival", nm!"progression-free-survival",
  nm!"radiographic-progression-free-survival", nm!"disease-free-survival", nm!"invasive-disease-free-survival",
  nm!"distant-disease-free-survival", nm!"event-free-survival", nm!"recurrence-free-survival",
  nm!"distant-recurrence-free-survival", nm!"locoregional-recurrence-free", nm!"metastasis-free-survival",
  nm!"time-to-progression", nm!"time-to-recurrence", nm!"time-to-first-subsequent-therapy",
  nm!"time-to-psa-progression", nm!"invasive-breast-cancer-recurrence-free-interval", nm!"breast-cancer-free-interval",
  nm!"tme-free-survival", nm!"duration-of-response"]
def neutralEndpoints : List Name := [
  nm!"tumour-shrinkage", nm!"best-overall-response", nm!"partial-response",
  nm!"stable-disease", nm!"time-to-response"]
def higherOutcomes : List Name := [
  nm!"local-treatment-success", nm!"local-control", nm!"pathologic-complete-response",
  nm!"major-pathologic-response", nm!"objective-response", nm!"complete-response",
  nm!"disease-control", nm!"clinical-benefit", nm!"very-good-partial-response-or-better",
  nm!"complete-response-or-better", nm!"stringent-complete-response", nm!"mrd-negativity",
  nm!"mrd-negative-complete-response", nm!"major-molecular-response", nm!"hcg-normalisation",
  nm!"clinical-complete-response", nm!"psa-response", nm!"ctdna-clearance",
  nm!"transfusion-independence", nm!"spleen-volume-response"]

/-- Above means benefit, below harm, neither also covers an ambiguous quantity. -/
def benefitSide (e : Name) (x : Ratio) : Side :=
  if neutralEndpoints.contains e then .neither
  else if x.measure == some nm!"hazard-ratio" then
    if higherOutcomes.contains e then .neither else x.establishes.other
  else if failureTimes.contains e || ![nm!"risk-ratio", nm!"odds-ratio", nm!"rate-ratio"].contains (x.measure.getD 0) then .neither
  else if higherOutcomes.contains e then x.establishes else x.establishes.other

def opposesBenefit (f : Facts) (a : Assertion) (e : Name) (x : Ratio) : Bool :=
  let other := benefitSide e x
  a.side != .neither && !sameItems f.claim.intervention f.claim.comparator && other != .neither &&
    a.witnesses.all fun w => w.ratio.establishes == .neither || benefitSide a.endpoint w.ratio == other.other

def judge (f : Facts) (a : Assertion) (b : Binding) (swap : Bool) : Outcome :=
  match f.result b.result, family b.endpoint with
  | none, _ => .unused .notARatio
  | _, none => .unused .endpointOutside
  | some r, some fam =>
    let harder := harderThan a.family fam
    if f.claim.lines.any fun l => l.direction == nm!"supports" && l.result == b.result then .unused .citedAsSupport
    else if b.comparatorKind == some nm!"none" then .unused .noComparison
    else if !comparesArms f b swap then .unused .otherTreatments
    else if !harder && fam != a.family then .unused .endpointOutside
    else if otherPeople f.parents f.claim.situation b.population then .unused .otherPeople
    else match readRatio r swap with
      | none => .unused .notARatio
      | some x =>
        if replaced f r then .unused .replaced
        else if harder && !opposesBenefit f a b.endpoint x then .unused .harderButNotOpposite
        else
          let rel := if harder then .opposes else relation a x
          let independent := a.witnesses.all fun w => !samePeople f w.result r
          let gs := gaps f a r b independent
          .weighed rel independent (b.endpoint == a.endpoint) (x.establishes != .neither)
            { result := r.id, relation := rel, tier := if harder then .indirect else if gs.isEmpty then .direct else .scoped
              gaps := gs, independent, randomized := randomized f r, reply := reply f r.id
              citedBy := f.citations.filterMap fun c => if c.result == r.id && c.direction == nm!"supports" then some c.claim else none }

def outcomes (f : Facts) (a : Assertion) : List Outcome :=
  f.bindings.flatMap fun b => [judge f a b false, judge f a b true]

inductive Status | contradicted | answered | qualified | corroborated | unconfirmed | searched | unchallenged
  deriving DecidableEq, Repr

def against : Relation → Bool
  | .opposes | .excludes => true
  | _ => false

def Outcome.finding? : Outcome → Option Finding
  | .weighed rel _ _ _ x => if against rel then some x else none
  | .unused _ => none
def findings (f : Facts) (a : Assertion) : List Finding := (outcomes f a).filterMap Outcome.finding?

def Outcome.confirms : Outcome → Option Name
  | .weighed .agrees true true true x => some x.result
  | _ => none
def Outcome.isIndependent : Outcome → Bool
  | .weighed _ i _ _ _ => i
  | .unused _ => false
def Outcome.isCompatible : Outcome → Bool
  | .weighed .compatible _ _ _ _ => true
  | _ => false

def status (f : Facts) (a : Assertion) : Status :=
  let fs := findings f a; let os := outcomes f a
  if fs.any fun x => x.tier == .direct && x.reply == none then .contradicted
  else if fs.any (·.tier == .direct) then .answered
  else if !fs.isEmpty then .qualified
  else if os.any (·.confirms.isSome) then .corroborated
  else if os.any (·.isIndependent) then .unconfirmed
  else if f.claim.searches != 0 then .searched else .unchallenged

/-- A reading of one claim: what `derive` returns, and the shape the engine's answer is compiled to. -/
inductive Reading
  | silent (why : Silent)
  | read (side : Side) (strength : Nat) (status : Status) (compatible : Nat) (corroborations : List Name) (findings : List Finding)

def derive (f : Facts) : Reading :=
  match assertion f with
  | .error why => .silent why
  | .ok a => .read a.side a.strength (status f a) ((outcomes f a).filter (·.isCompatible)).length
      ((outcomes f a).filterMap (·.confirms)) (findings f a)

/-! ## Meeting the engine's answer -/

/-- The same finding for the same reasons. Only the order of a list may differ. -/
def Finding.same (a b : Finding) : Bool :=
  { a with gaps := [], citedBy := [] } == { b with gaps := [], citedBy := [] } && a.gaps.isPerm b.gaps && a.citedBy.isPerm b.citedBy

def sameFindings : List Finding → List Finding → Bool
  | [], ys => ys.isEmpty
  | x :: xs, ys => ys.any x.same && sameFindings xs (ys.eraseP x.same)

def Reading.matches : Reading → Reading → Bool
  | .silent a, .silent b => a == b
  | .read s n t k cs fs, .read s' n' t' k' cs' fs' =>
    s == s' && n == n' && t == t' && k == k' && cs.isPerm cs' && sameFindings fs fs'
  | _, _ => false

structure Case where
  facts : Facts
  engine : Reading

def Case.ok (c : Case) : Bool := (derive c.facts).matches c.engine
def Reading.count : Reading → Nat
  | .silent _ => 0
  | .read _ _ _ _ _ fs => fs.length

structure Rulebook where
  families : List (Name × Name)
  exhaustive : List (Name × List Name)
  /-- cancers, source, within, target, values, every source value, every target value -/
  implications : List (List Name × Name × List Name × Name × List Name × List Name × List Name)

def sameNames (a b : List Name) : Bool := a.isPerm b

/-- The engine's tables say what this file says. -/
def Rulebook.agrees (b : Rulebook) : Bool :=
  (b.families.all fun (e, fam) => family e ==
    (if fam == nm!"death" then some .death else if fam == nm!"event" then some .event else if fam == nm!"response" then some .response else none)) &&
  ((deathEndpoints ++ eventEndpoints ++ responseEndpoints).all fun e => b.families.any (·.1 == e)) &&
  b.exhaustive.length == exhaustiveDims.length &&
  (exhaustiveDims.all fun d => b.exhaustive.any fun (n, vs) => n == d.dim && sameNames vs d.values) &&
  2 * b.implications.length == definitions.length &&
  b.implications.all fun (cancers, src, within, tgt, vs, srcAll, tgtAll) =>
    match cancers with
    | [c] =>
      definitions.any (fun d => d.cancer == c && d.source == src && sameNames d.within within && d.target == tgt && sameNames d.values vs && sameNames d.all tgtAll) &&
      definitions.any (fun d => d.cancer == c && d.source == tgt && sameNames d.within (tgtAll.filter fun v => !vs.contains v) && d.target == src &&
        sameNames d.values (srcAll.filter fun v => !within.contains v) && sameNames d.all srcAll)
    | _ => false

/-! ## What the derivation guarantees, for any facts -/

theorem finding_of_judge {f : Facts} {a : Assertion} {b : Binding} {s : Bool} {x : Finding}
    (h : (judge f a b s).finding? = some x) :
    otherPeople f.parents f.claim.situation b.population = false ∧ against x.relation = true ∧
    (x.tier = .direct ↔ family b.endpoint = some a.family ∧ x.gaps = []) ∧
    (x.independent = false → Gap.sameStudy ∈ x.gaps) := by
  unfold judge at h
  split at h <;> try (simp [Outcome.finding?] at h; done)
  rename_i r fam hr hf
  simp only at h
  split at h <;> try (simp [Outcome.finding?] at h; done)
  split at h <;> try (simp [Outcome.finding?] at h; done)
  split at h <;> try (simp [Outcome.finding?] at h; done)
  split at h <;> try (simp [Outcome.finding?] at h; done)
  rename_i hfam
  split at h <;> try (simp [Outcome.finding?] at h; done)
  rename_i hp
  split at h <;> try (simp [Outcome.finding?] at h; done)
  split at h <;> try (simp [Outcome.finding?] at h; done)
  split at h <;> try (simp [Outcome.finding?] at h; done)
  simp only [Outcome.finding?, Option.ite_none_right_eq_some, Option.some.injEq] at h
  obtain ⟨hrel, rfl⟩ := h
  refine ⟨by simpa using hp, hrel, ?_, ?_⟩
  · have own : harderThan a.family a.family = false := by cases a.family <;> rfl
    simp only [hf, Option.some.injEq]
    cases hh : harderThan a.family fam
    · have : fam = a.family := by simpa [hh] using hfam
      simp [this]
    · have : fam ≠ a.family := by rintro rfl; simp [own] at hh
      simp [this]
  · intro hi
    simp only at hi
    simp [gaps, note, hi]

/-- Every finding comes from a recorded comparison in people the claim speaks for and goes against the claim. It is
    direct exactly when it measures the claim's own kind of outcome with no gap left. -/
theorem finding_sound {f : Facts} {a : Assertion} {x : Finding} (h : x ∈ findings f a) :
    ∃ b ∈ f.bindings, otherPeople f.parents f.claim.situation b.population = false ∧ against x.relation = true ∧
      (x.tier = .direct ↔ family b.endpoint = some a.family ∧ x.gaps = []) ∧
      (x.independent = false → Gap.sameStudy ∈ x.gaps) := by
  simp only [findings, outcomes, List.mem_filterMap, List.mem_flatMap] at h
  obtain ⟨o, ⟨b, hb, ho⟩, hx⟩ := h
  simp only [List.mem_cons, List.not_mem_nil, or_false] at ho
  rcases ho with rfl | rfl <;> exact ⟨b, hb, finding_of_judge hx⟩

/-- A contradiction is exactly a direct finding the claim does not name. -/
theorem contradicted_iff (f : Facts) (a : Assertion) :
    status f a = .contradicted ↔ ∃ x ∈ findings f a, x.tier = .direct ∧ x.reply = none := by
  have key : (findings f a).any (fun x => x.tier == .direct && x.reply == none) = true ↔
      ∃ x ∈ findings f a, x.tier = .direct ∧ x.reply = none := by simp [List.any_eq_true]
  rw [← key]
  show (if (findings f a).any (fun x => x.tier == .direct && x.reply == none) = true then Status.contradicted else _) = _ ↔ _
  by_cases h : (findings f a).any (fun x => x.tier == .direct && x.reply == none) = true
  · rw [if_pos h]
    exact ⟨fun _ => h, fun _ => rfl⟩
  · rw [if_neg h]
    refine ⟨fun hh => ?_, fun hh => absurd hh h⟩
    repeat' split at hh
    all_goals cases hh

/-- A finding from the claim's own study never contradicts it. -/
theorem same_study_not_direct {f : Facts} {a : Assertion} {x : Finding} (h : x ∈ findings f a)
    (hi : x.independent = false) : x.tier ≠ .direct := by
  obtain ⟨b, _, _, _, hd, hs⟩ := finding_sound h
  intro ht
  have hm := hs hi
  simp [(hd.mp ht).2] at hm

/-! ## Printing a derived reading (reports only, nothing below is proved or used in a proof) -/

partial def decode (n : Nat) : String :=
  let rec go (n : Nat) (acc : List UInt8) : List UInt8 := if n == 0 then acc else go (n / 256) (UInt8.ofNat (n % 256) :: acc)
  (String.fromUTF8? ⟨(go n []).toArray⟩).getD "?"

def last (s : String) : String := ((s.splitOn ".").getLast?).getD s
def show' {α} [Repr α] (x : α) : String := last (toString (repr x))
def js (s : String) : String := "\"" ++ (s.replace "\\" "\\\\").replace "\"" "\\\"" ++ "\""
def jl (xs : List String) : String := "[" ++ String.intercalate "," xs ++ "]"
def Gap.json : Gap → String
  | .population d h => jl [js "population", js (decode d), js (show' h)]
  | .endpoint a b => jl [js "endpoint", js (decode a), js (decode b)]
  | .regimen => jl [js "comparison", js "regimen"]
  | .control => jl [js "comparison", js "control"]
  | .clock t => jl [js "clock", js (decode t)]
  | .assay a b => jl [js "assay", js (decode a), js (decode b)]
  | .sameStudy => jl [js "same-study"]
  | .analysis w => jl [js "analysis", js (decode w)]
  | .design => jl [js "design"]
def Finding.json (x : Finding) : String :=
  let answer := match x.reply with
    | none => "null" | some .line => "{\"line\":true}" | some (.doubt d) => "{\"defeater\":" ++ js (decode d) ++ "}"
  "{\"result\":" ++ js (decode x.result) ++ ",\"relation\":" ++ js (show' x.relation) ++ ",\"tier\":" ++ js (show' x.tier) ++
  ",\"independent\":" ++ toString x.independent ++ ",\"randomized\":" ++ toString x.randomized ++ ",\"answer\":" ++ answer ++
  ",\"gaps\":" ++ jl (x.gaps.map Gap.json) ++ ",\"citedBy\":" ++ jl (x.citedBy.map (js ∘ decode)) ++ "}"
def Reading.json : Reading → String
  | .silent w => "{\"unassertable\":" ++ js (show' w) ++ "}"
  | .read s n t k cs fs => "{\"side\":" ++ js (show' s) ++ ",\"strength\":" ++ toString n ++ ",\"status\":" ++ js (show' t) ++
    ",\"insufficient\":" ++ toString k ++ ",\"corroborations\":" ++ jl (cs.map (js ∘ decode)) ++ ",\"refuters\":" ++ jl (fs.map Finding.json) ++ "}"

end OncoRefutation
