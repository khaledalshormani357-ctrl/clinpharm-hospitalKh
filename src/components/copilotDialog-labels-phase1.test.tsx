// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CopilotDialog } from './CopilotDialog';

/**
 * Phase 1 (C2) — Stockley's attribution labels in CopilotDialog.
 *
 * Proves the user-facing DDI labels that present SEED-TABLE content name
 * the local preliminary seed table, never Stockley's:
 * - the greeting's [1] reference line (both languages),
 * - the DDI/PK specialist tab label (TDM part kept as-is),
 * - the DDI quick-action button label.
 *
 * Scope notes (deliberate, mirroring the AlertsPanel precedent):
 * - The greeting's "Connected Accredited References" chips render titles
 *   from PRIMARY_CLINICAL_REFERENCES in src/lib/clinicalReferences.ts
 *   (out of scope for this fix), whose last entry still badges the real
 *   Stockley's book. This test therefore asserts on the message-body text
 *   (`.leading-relaxed`) and the labels this file owns — NOT a
 *   document-wide absence of "Stockley".
 * - The DDI quick-action's *prompt text* names Stockley's with the local
 *   bookId 'stockleys-drug-interactions' (717 pp, verified_complete in
 *   public/books-vault/index.json), not the seed table. Drive sync was
 *   removed (2026-12-15), so no Drive file ID appears in the prompt.
 */

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  // jsdom does not implement Element.scrollIntoView, which CopilotDialog
  // calls on mount to scroll to the latest message. Stub it (no-op).
  if (typeof Element.prototype.scrollIntoView !== 'function') {
    Element.prototype.scrollIntoView = () => {};
  }
});

function renderDialog(lang: 'ar' | 'en') {
  return render(<CopilotDialog isOpen onClose={() => {}} lang={lang} />);
}

function greetingBodyText(container: HTMLElement): string {
  // The message-text div carries className exactly "leading-relaxed";
  // the bubble wrapper also contains "leading-relaxed" among other
  // classes but wraps the citation chips too, so match the exact class.
  const body = container.querySelector('div[class="leading-relaxed"]');
  expect(body).not.toBeNull();
  return body!.textContent ?? '';
}

describe('CopilotDialog Phase 1 — local seed-table DDI labels', () => {
  it('greeting [1] names the local preliminary seed table, not Stockley (English)', () => {
    const { container } = renderDialog('en');
    const body = greetingBodyText(container);
    expect(body).toMatch(/\[1\] Local preliminary seed table/);
    expect(body).not.toMatch(/Stockley/);
  });

  it('greeting [1] names the local preliminary seed table, not Stockley (Arabic)', () => {
    const { container } = renderDialog('ar');
    const body = greetingBodyText(container);
    expect(body).toMatch(/\[1\] جدول البذور المحلي الأولي/);
    expect(body).not.toMatch(/Stockley/);
  });

  it('DDI specialist tab names the local seed table and keeps TDM (both languages)', () => {
    const { container: enContainer } = renderDialog('en');
    expect(screen.getByText('Local seed-table DDI & PK/TDM')).toBeTruthy();
    expect(enContainer.textContent).not.toMatch(/Stockley DDI/);
    cleanup();

    renderDialog('ar');
    expect(
      screen.getByText('تداخلات وحركية دوائية (جدول البذور المحلي/TDM)')
    ).toBeTruthy();
  });

  it('DDI quick-action button names the local seed table (both languages)', () => {
    renderDialog('en');
    expect(screen.getByText('Local seed-table DDI Check')).toBeTruthy();
    cleanup();

    renderDialog('ar');
    expect(screen.getByText('فحص تداخلات جدول البذور المحلي')).toBeTruthy();
  });

  it('DDI quick-action prompt targets the local Stockley book by bookId (no Drive ID)', () => {
    const { container } = renderDialog('en');
    fireEvent.click(screen.getByText('Local seed-table DDI Check'));
    const input = container.querySelector(
      'input[type="text"]'
    ) as HTMLInputElement;
    expect(input.value).toContain("Stockley's Drug Interactions");
    expect(input.value).toContain('stockleys-drug-interactions');
    expect(input.value).not.toContain('1eg07NXxWYgJq0NxLf0Vim1JlV7KTu16S');
    cleanup();

    const { container: arContainer } = renderDialog('ar');
    fireEvent.click(screen.getByText('فحص تداخلات جدول البذور المحلي'));
    const arInput = arContainer.querySelector(
      'input[type="text"]'
    ) as HTMLInputElement;
    expect(arInput.value).toContain('Stockley’s Drug Interactions');
    expect(arInput.value).toContain('stockleys-drug-interactions');
    expect(arInput.value).not.toContain('1eg07NXxWYgJq0NxLf0Vim1JlV7KTu16S');
  });
});
