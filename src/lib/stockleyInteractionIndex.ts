/**
 * Structured interaction index extracted at runtime from the embedded
 * Stockley's Drug Interactions Pocket Companion 2015 vault book.
 *
 * The book's monographs are organised as explicit "Drug A + Drug B"
 * headings (printed pp. 1-602). Only those headings become index
 * entries — a mere co-mention of two drugs in narrative text never
 * creates an interaction verdict. Each entry keeps the monograph
 * heading, the printed page, and a short excerpt of the book's own
 * text so the pharmacist reviews the source, not a paraphrase.
 *
 * The book's rating symbols are images and did not survive text
 * extraction, so NO severity is derived here. A matched entry means
 * "Stockley 2015 has a monograph for this pair — review it"; it is
 * never labelled with an invented severity, and an unmatched pair
 * stays Unknown (never "safe"), because the 2015 pocket edition
 * cannot cover newer drugs.
 */

export interface StockleyChapterLike {
  title: string;
  sections: Array<{
    body?: string;
    originalPageNumber?: number;
  }>;
}

export interface StockleyInteractionEntry {
  /** Monograph heading exactly as extracted, e.g. "Amiodarone + Digoxin". */
  heading: string;
  left: string;
  right: string;
  /** Printed page in Pocket Companion 2015 (PDF page - 13). */
  printedPage: number;
  /** Short excerpt of the book text following the heading. */
  excerpt: string;
}

/** PDF page of printed p.1 in the embedded pack. */
const PDF_PAGE_OFFSET = 13;
/** Monographs run printed pp.1-602; the index after that is excluded. */
const LAST_MONOGRAPH_PDF_PAGE = 602 + PDF_PAGE_OFFSET;

const HEADING_RE =
  /^([A-Z][A-Za-z0-9 ,\-/()']{1,55}?) \+ ([A-Z][A-Za-z0-9 ,\-/()']{1,70})$/;

function cleanExcerpt(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/\b\d{1,3} n\b/g, " ")
    .trim()
    .slice(0, 700);
}

export function extractStockleyInteractions(
  chapters: StockleyChapterLike[]
): StockleyInteractionEntry[] {
  const entries: StockleyInteractionEntry[] = [];
  const seen = new Set<string>();

  for (const chapter of chapters) {
    for (const section of chapter.sections) {
      const pdfPage = section.originalPageNumber;
      if (
        !section.body ||
        pdfPage === undefined ||
        pdfPage <= PDF_PAGE_OFFSET ||
        pdfPage > LAST_MONOGRAPH_PDF_PAGE
      ) {
        continue;
      }
      const lines = section.body.split("\n");
      for (let i = 0; i < lines.length; i++) {
        let line = lines[i].trim();
        // Wrapped heading: "Aspirin + Warfarin and related oral" /
        // "anticoagulants" — join a lowercase continuation line.
        const next = (lines[i + 1] || "").trim();
        if (
          line.includes(" + ") &&
          /^[a-z][a-z\-]{2,20}$/.test(next) &&
          !/[.!?:;]$/.test(line)
        ) {
          line = `${line} ${next}`;
        }
        const match = HEADING_RE.exec(line);
        if (!match) continue;
        const left = match[1].trim();
        const right = match[2].trim();
        if (left.split(/\s+/).length > 6 || right.split(/\s+/).length > 8) {
          continue;
        }
        const heading = `${left} + ${right}`;
        const key = `${heading.toLowerCase()}|${pdfPage}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const excerpt = cleanExcerpt(
          lines.slice(i + 1, i + 14).join(" ")
        );
        entries.push({
          heading,
          left,
          right,
          printedPage: pdfPage - PDF_PAGE_OFFSET,
          excerpt,
        });
      }
    }
  }
  return entries;
}

/**
 * Limited, well-established class membership used only to expand a
 * user's specific drug to the class heading Stockley uses
 * (e.g. lisinopril -> "ACE inhibitors"). Membership is standard
 * pharmacology, not a dose or severity claim; the verdict shown is
 * still the book's own monograph text.
 */
const CLASS_MEMBERS: Record<string, string[]> = {
  "ace inhibitors": [
    "lisinopril", "ramipril", "enalapril", "captopril", "perindopril",
    "benazepril", "fosinopril", "quinapril", "trandolapril",
  ],
  "angiotensin ii receptor antagonists": [
    "valsartan", "losartan", "irbesartan", "candesartan", "olmesartan",
    "telmisartan", "azilsartan",
  ],
  nsaids: [
    "ibuprofen", "naproxen", "diclofenac", "ketorolac", "indometacin",
    "indomethacin", "meloxicam", "celecoxib", "etoricoxib", "piroxicam",
  ],
  "beta blockers": [
    "metoprolol", "atenolol", "bisoprolol", "carvedilol", "propranolol",
    "sotalol", "nebivolol", "labetalol", "esmolol",
  ],
  statins: [
    "atorvastatin", "rosuvastatin", "simvastatin", "pravastatin",
    "fluvastatin", "pitavastatin",
  ],
  "calcium-channel blockers": [
    "amlodipine", "diltiazem", "verapamil", "nifedipine", "felodipine",
    "lercanidipine",
  ],
  quinolones: [
    "ciprofloxacin", "levofloxacin", "moxifloxacin", "ofloxacin",
    "norfloxacin",
  ],
  macrolides: ["clarithromycin", "erythromycin", "azithromycin"],
  azoles: ["fluconazole", "itraconazole", "voriconazole", "posaconazole", "ketoconazole"],
  ssris: [
    "sertraline", "fluoxetine", "paroxetine", "citalopram",
    "escitalopram", "fluvoxamine",
  ],
  benzodiazepines: [
    "diazepam", "lorazepam", "midazolam", "clonazepam", "alprazolam",
    "temazepam",
  ],
  corticosteroids: [
    "prednisolone", "prednisone", "dexamethasone", "hydrocortisone",
    "methylprednisolone",
  ],
  diuretics: [
    "furosemide", "bumetanide", "hydrochlorothiazide", "bendroflumethiazide",
    "indapamide", "chlortalidone", "spironolactone", "eplerenone",
    "amiloride",
  ],
  aminoglycosides: ["gentamicin", "amikacin", "tobramycin", "streptomycin"],
  "h2-receptor antagonists": ["cimetidine", "famotidine", "ranitidine", "nizatidine"],
  "warfarin and related oral anticoagulants": ["warfarin", "acenocoumarol", "phenprocoumon"],
};

const SYNONYMS: Record<string, string[]> = {
  rifampin: ["rifampicin"],
  rifampicin: ["rifampin"],
  cyclosporine: ["ciclosporin"],
  ciclosporin: ["cyclosporine"],
  acetaminophen: ["paracetamol"],
  paracetamol: ["acetaminophen"],
  epinephrine: ["adrenaline"],
  adrenaline: ["epinephrine"],
  albuterol: ["salbutamol"],
  salbutamol: ["albuterol"],
  valproic: ["valproate"],
  valproate: ["valproic"],
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** All names a user-entered drug can match under: itself, synonyms, classes. */
export function expandDrugNames(drug: string): Set<string> {
  const names = new Set<string>();
  const tokens = normalize(drug).split(/\s+/).filter((t) => t.length >= 3);
  for (const token of tokens) {
    names.add(token);
    for (const syn of SYNONYMS[token] || []) names.add(syn);
    for (const [className, members] of Object.entries(CLASS_MEMBERS)) {
      if (members.includes(token)) names.add(className);
    }
  }
  // Whole-string class name typed directly, e.g. "ACE inhibitors".
  names.add(normalize(drug));
  return names;
}

function sideMatches(side: string, expanded: Set<string>): boolean {
  const sideNorm = normalize(side);
  if (expanded.has(sideNorm)) return true;
  // Heading side may carry qualifiers: "Herbal medicines or Dietary
  // supplements", "Potassium" vs user "potassium chloride" (token).
  const sideTokens = sideNorm.split(/\s+/).filter((t) => t.length >= 4);
  return sideTokens.some((t) => expanded.has(t));
}

export function findStockleyInteractions(
  entries: StockleyInteractionEntry[],
  drugA: string,
  drugB: string
): StockleyInteractionEntry[] {
  const namesA = expandDrugNames(drugA);
  const namesB = expandDrugNames(drugB);
  const seen = new Set<string>();
  const matches: StockleyInteractionEntry[] = [];
  for (const entry of entries) {
    const hit =
      (sideMatches(entry.left, namesA) && sideMatches(entry.right, namesB)) ||
      (sideMatches(entry.left, namesB) && sideMatches(entry.right, namesA));
    if (!hit) continue;
    const key = entry.heading.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    matches.push(entry);
  }
  return matches;
}
