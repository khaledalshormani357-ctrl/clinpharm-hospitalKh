// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BidiText, splitBidiRuns } from './bidiText';

/**
 * Bidi isolation for Arabic clinical text (unslop RTL pass, 2026-12-11):
 * `<`, `>`, `≤`, `≥` between Arabic words and numbers are mirrored by the
 * bidi algorithm, so a threshold renders inverted on screen — e.g. the DKA
 * statement "عندما ينخفض pH الشرياني إلى < 6.90" displayed as "> 6.90",
 * and the insulin high-alert note "بوتاسيوم المصل ≥ 3.3" displayed as "≤ 3.3".
 * Latin/digit/operator runs must be isolated with dir="ltr".
 */
describe('splitBidiRuns', () => {
  it('isolates the operator and number in "إلى < 6.90"', () => {
    const runs = splitBidiRuns('عندما ينخفض pH الشرياني إلى < 6.90.');
    expect(runs.filter(run => run.ltr).map(run => run.text)).toEqual(['pH', '< 6.90']);
    expect(runs.map(run => run.text).join('')).toBe('عندما ينخفض pH الشرياني إلى < 6.90.');
  });

  it('isolates "≥ 3.3" in the insulin high-alert note', () => {
    const runs = splitBidiRuns('يجب التأكد من أن بوتاسيوم المصل ≥ 3.3 مللي مكافئ/لتر');
    expect(runs.filter(run => run.ltr).map(run => run.text)).toEqual(['≥ 3.3']);
    expect(runs.map(run => run.text).join('')).toBe('يجب التأكد من أن بوتاسيوم المصل ≥ 3.3 مللي مكافئ/لتر');
  });

  it('isolates "≤ 10" in the potassium chloride note', () => {
    const runs = splitBidiRuns('الحد الأقصى للوريد الطرفي: سرعة ≤ 10 مللي مكافئ/ساعة');
    expect(runs.filter(run => run.ltr).map(run => run.text)).toEqual(['≤ 10']);
  });

  it('keeps a Latin abbreviation as one LTR run', () => {
    const runs = splitBidiRuns('الحماض الكيتوني السكري (DKA) والحماض');
    expect(runs.filter(run => run.ltr).map(run => run.text)).toEqual(['DKA']);
  });

  it('keeps a "pH >= 6.90–7.00" range as one LTR run', () => {
    const runs = splitBidiRuns('عندما يكون pH >= 6.90–7.00 لأنه لا يحسن النتائج');
    expect(runs.filter(run => run.ltr).map(run => run.text)).toEqual(['pH >= 6.90–7.00']);
  });

  it('treats pure English text as one LTR run (trailing sentence stop stays outside)', () => {
    const runs = splitBidiRuns('Confirm serum K+ >= 3.3 mEq/L before IV insulin.');
    expect(runs.filter(run => run.ltr).map(run => run.text)).toEqual(['Confirm serum K+ >= 3.3 mEq/L before IV insulin']);
    expect(runs.map(run => run.text).join('')).toBe('Confirm serum K+ >= 3.3 mEq/L before IV insulin.');
  });

  it('isolates ">= 50%" and "41–49%" in the HF topic summary (ASCII operators as stored)', () => {
    // Regression (2026-12-12 screenshot): the topic-header description
    // rendered "(HFpEF؛ >= 50%)" inverted as "≤50%" and the HFmrEF range
    // as "%49–41" because the summary text bypassed BidiText.
    const text = 'ومحفوظ الكسر القذفي (HFpEF؛ >= 50%)، ومتوسط الكسر القذفي (HFmrEF؛ 41–49%)';
    const runs = splitBidiRuns(text);
    expect(runs.filter(run => run.ltr).map(run => run.text)).toEqual(['HFpEF', '>= 50%', 'HFmrEF', '41–49%']);
    expect(runs.map(run => run.text).join('')).toBe(text);
  });

  it('treats pure Arabic text as a single RTL run', () => {
    const runs = splitBidiRuns('لا يوجد محتوى متاح في السجلات الحالية');
    expect(runs).toHaveLength(1);
    expect(runs[0]).toEqual({ text: 'لا يوجد محتوى متاح في السجلات الحالية', ltr: false });
  });
});

describe('BidiText', () => {
  it('renders the "< 6.90" run inside a dir="ltr" element', () => {
    render(<BidiText text="عندما ينخفض pH الشرياني إلى < 6.90." />);
    const isolated = screen.getByText('< 6.90');
    expect(isolated.getAttribute('dir')).toBe('ltr');
    expect(screen.getByText('pH').getAttribute('dir')).toBe('ltr');
  });

  it('renders the HF summary thresholds inside dir="ltr" elements', () => {
    render(<BidiText text="ومحفوظ الكسر القذفي (HFpEF؛ >= 50%)، ومتوسط الكسر القذفي (HFmrEF؛ 41–49%)" />);
    expect(screen.getByText('>= 50%').getAttribute('dir')).toBe('ltr');
    expect(screen.getByText('41–49%').getAttribute('dir')).toBe('ltr');
  });
});
