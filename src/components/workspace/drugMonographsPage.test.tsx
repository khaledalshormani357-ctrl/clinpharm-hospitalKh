// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  resolveCalculatorChipLabel,
  resolveLinkedTopicLabel,
  type LinkedTopicCatalogItem
} from './DrugMonographsPage';

/**
 * Linked-chip labels (UI polish, 2026-12-11): monograph chips used to show
 * raw ids ("dka", "sodium_freewater"). They must show real names instead.
 */
const catalog: LinkedTopicCatalogItem[] = [
  { id: 'topic-dka', slug: 'diabetic-ketoacidosis-dka', arabicName: 'الحماض الكيتوني السكري', englishName: 'Diabetic Ketoacidosis' },
  { id: 'topic-heart-failure', slug: 'heart-failure', arabicName: 'قصور القلب', englishName: 'Heart Failure' }
];

describe('resolveLinkedTopicLabel', () => {
  it('resolves a topic id to its Arabic name', () => {
    expect(resolveLinkedTopicLabel('topic-dka', catalog, 'ar')).toBe('الحماض الكيتوني السكري');
  });

  it('resolves a topic id to its English name', () => {
    expect(resolveLinkedTopicLabel('topic-heart-failure', catalog, 'en')).toBe('Heart Failure');
  });

  it('falls back to the cleaned id when the topic is unknown', () => {
    expect(resolveLinkedTopicLabel('topic-unknown-thing', catalog, 'ar')).toBe('unknown thing');
  });
});

describe('resolveCalculatorChipLabel', () => {
  it('shows the short calculator name, not the tab id', () => {
    expect(resolveCalculatorChipLabel('anion_gap', 'ar')).toBe('Anion Gap');
    expect(resolveCalculatorChipLabel('sodium_freewater', 'ar')).toBe('تصحيح الصوديوم');
    expect(resolveCalculatorChipLabel('crcl', 'en')).toBe('CrCl');
    expect(resolveCalculatorChipLabel('peds_dosing', 'ar')).toBe('جرعات الأطفال');
    expect(resolveCalculatorChipLabel('qtc_calc', 'en')).toBe('QTc');
  });

  it('falls back to the id with underscores replaced by spaces', () => {
    expect(resolveCalculatorChipLabel('some_future_calc', 'en')).toBe('some future calc');
  });
});
