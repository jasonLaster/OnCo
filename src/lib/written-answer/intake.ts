/** What is checked before a visitor's question goes anywhere. Runs in the page and again on the server. No model is involved. */

export const QUESTION_MIN = 15;
/** Room for a question and its key facts, not for a pasted record. */
export const QUESTION_MAX = 700;

const PERSONAL: [label: string, re: RegExp][] = [
  ["an email address", /[^\s@]+@[^\s@]+\.[a-z]{2,}/i],
  ["a phone number", /(?<!\d)(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?!\d)/],
  ["an ID number", /\b(?:\d{3}-\d{2}-\d{4}|(?:MRN|SSN|NHS|medical record|patient id|accession|policy)\s*(?:no\.?|number|#|:)*\s*[:#]?\s*[A-Z]*\d{4,}[\w-]*)/i],
  ["a date of birth", /\b(?:DOB|date of birth|born on|birth ?date)\b/i],
  ["a full date", /\b(?:\d{1,2}[/.]\d{1,2}[/.](?:19|20)?\d{2}|(?:19|20)\d{2}-\d{2}-\d{2})\b/],
  ["a name", /\b(?:my (?:full )?name is|patient(?:'s)? name|name:)\s*\S+/i],
  ["a street address", /\b\d{1,5}\s+(?:[A-Z][a-z]+\s){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Boulevard|Blvd)\b/],
];
const RECORD = /\b(?:chief complaint|history of present illness|\bHPI\b|specimen (?:type|received)|gross description|electronically signed|findings:|impression:|final diagnosis:|vital signs:)/i;

export type Intake = { ok: true; question: string } | { ok: false; code: "too-short" | "too-long" | "personal"; message: string };

export function checkQuestion(raw: unknown): Intake {
  const question = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  if (question.length < QUESTION_MIN) return { ok: false, code: "too-short", message: "Please ask a full question, for example which treatment and which cancer you mean." };
  if (question.length > QUESTION_MAX) return { ok: false, code: "too-long", message: `Please keep the question under ${QUESTION_MAX} characters. Do not paste records or letters: describe the situation in general terms.` };
  const found = PERSONAL.find(([, re]) => re.test(question))?.[0] ?? (RECORD.test(question) ? "text copied from a medical record" : undefined);
  if (found) return { ok: false, code: "personal", message: `This looks like it contains ${found}. Please remove it and describe the situation in general terms. It was not sent to the model or kept.` };
  return { ok: true, question };
}

/**
 * Words that can mean an emergency. A match never blocks the answer: it puts the urgent-care notice above it, before
 * any model is asked, so the notice does not depend on one. Broad on purpose: a needless notice costs a line of text.
 */
const URGENT = new RegExp([
  String.raw`chest (?:pain|pressure|tight)`, String.raw`(?:can'?t|cannot|trouble|hard to|struggling to|difficulty) (?:breath|catch)`, String.raw`short(?:ness)? of breath`, "breathless",
  String.raw`(?:fever|temperature|temp|chills|shivering|3[89](?:\.\d)?\s*°?\s*c\b|10[0-5](?:\.\d)?\s*°?\s*f\b)`,
  String.raw`(?:cough\w*|vomit\w*|throw\w* up|pass\w*|pee\w*|poo\w*) (?:up )?(?:\w+ )?blood`, String.raw`(?:heavy|won'?t stop|black|tarry) (?:bleeding|stools?|poo)`, String.raw`bleeding (?:that )?(?:won'?t|does ?n.t|will not) stop`,
  "seizure", String.raw`\bfits?\b(?= (?:last|this|yesterday|today))`, "passed out", "faint(?:ed|ing)", "collapsed", "unconscious", String.raw`(?:suddenly |very |new )?confus(?:ed|ion)`,
  String.raw`(?:can'?t|cannot|unable to) (?:move|feel|walk|stand|pee|urinate|swallow|keep (?:anything|fluids|water))`, String.raw`(?:numb|weak)\w* (?:in )?(?:my |his |her |their |both )?(?:legs?|arms?|face|groin|saddle)`, String.raw`legs? (?:are|is|went|have gone|feel|gone)? ?(?:weak|numb)`,
  String.raw`(?:loss of|lost|losing) (?:control of )?(?:bladder|bowel)`, String.raw`(?:face|tongue|lips?|throat) (?:is |are )?(?:swell|swollen)`, String.raw`worst headache`, String.raw`(?:suicid|kill myself|end my life|don'?t want to live|want to die)`,
  "overdos", String.raw`took too (?:many|much)`, String.raw`(?:leg|calf|arm) (?:is |has )?(?:swollen|swelling|swelled)`,
].map(s => `(?:${s})`).join("|"), "i");

export const mentionsUrgentSign = (question: string) => URGENT.test(question);

/** Shown with every answer, and above it when the question mentions one of the signs. The last sentence is the site's own footer wording. */
export const URGENT_NOTICE = "Do not wait for this page if you are on cancer treatment and have a fever, trouble breathing, chest pain, new confusion, bleeding that will not stop, or new weakness or numbness in the legs. Call your cancer team's 24-hour line now. In an emergency, call your local emergency services.";

/** "Call the same day" and "call sooner" can cost hours that a sign such as leg weakness, bleeding or a spreading rash does not leave. A call is always for now. */
export const raiseUrgency = (answer: string) => answer
  .replace(/\b((?:get|seek|need|needs)) (?:urgent )?same-day (help|care|medical care|medical help|attention|advice)\b/gi, "$1 $2 right away")
  .replace(/\b((?:call|phone|ring|contact|tell|report|get help|seek help|seek care)\b[^.:;\n]{0,70}?) (?:(?:on|that) )?(?:the )?same day\b/gi, "$1 right away")
  .replace(/\bcall sooner (for|if|about|with)\b/gi, m => (m[0] === "C" ? "Call" : "call") + " right away " + m.split(" ").at(-1));
