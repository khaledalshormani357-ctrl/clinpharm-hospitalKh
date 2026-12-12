import type { ReactNode } from 'react';

/**
 * Bidi isolation for Arabic clinical text (unslop RTL pass, 2026-12-11).
 *
 * The Unicode bidi algorithm mirrors `<`, `>`, `≤`, `≥` when they sit
 * between Arabic words and numbers, so a clinical threshold renders
 * inverted on screen: the DKA statement "عندما ينخفض pH الشرياني إلى < 6.90"
 * displayed as "> 6.90", and the insulin high-alert note "بوتاسيوم المصل
 * ≥ 3.3" displayed as "≤ 3.3". The fix (unslop references/rtl.md) is to
 * isolate Latin/digit/operator runs with dir="ltr" — the same technique
 * the app already uses for emails, phone numbers and metric values.
 *
 * Pure Latin text comes out as one LTR run (rendering unchanged); pure
 * Arabic text comes out as one RTL run. The split is lossless: joining
 * the run texts reproduces the input exactly.
 */
const LATIN_RUN_RE =
  /(?:(<=|>=|≤|≥|<|>)\s*)?[A-Za-z0-9][A-Za-z0-9\s.,:;()%+\-–—/'"<>=&\u2264\u2265]*[A-Za-z0-9%+]|[A-Za-z0-9]/g;

export interface BidiRun {
  text: string;
  ltr: boolean;
}

export function splitBidiRuns(text: string): BidiRun[] {
  const runs: BidiRun[] = [];
  let last = 0;
  for (const match of text.matchAll(LATIN_RUN_RE)) {
    const start = match.index ?? 0;
    if (start > last) runs.push({ text: text.slice(last, start), ltr: false });
    runs.push({ text: match[0], ltr: true });
    last = start + match[0].length;
  }
  if (last < text.length) runs.push({ text: text.slice(last), ltr: false });
  return runs.filter(run => run.text.length > 0);
}

export function BidiText({ text }: { text: string }): ReactNode {
  const runs = splitBidiRuns(text);
  return (
    <>
      {runs.map((run, index) =>
        run.ltr ? (
          <span key={index} dir="ltr">
            {run.text}
          </span>
        ) : (
          <span key={index}>{run.text}</span>
        )
      )}
    </>
  );
}
