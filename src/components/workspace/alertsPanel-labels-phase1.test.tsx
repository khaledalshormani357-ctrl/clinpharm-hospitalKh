// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { AlertsPanel } from './AlertsPanel';
import type { Patient } from '../../types/clinical';

/**
 * Phase 1 (C2) — Stockley's attribution labels in AlertsPanel.
 *
 * Proves the user-facing DDI labels name the local table, never Stockley's,
 * and that the patient-scan empty state states "unknown" instead of implying
 * absence of a match means safe.
 *
 * NOTE on scope: the checker result cards also render `res.referenceSource`,
 * whose text comes from src/lib/drugInteractionCheck.ts (hardcoded rules
 * there still cite "Stockley's Drug Interactions"). That file is owned by
 * another worker, so this test asserts the labels this file owns (rating and
 * clinical-management labels) and deliberately does NOT assert a
 * document-wide absence of "Stockley" — the honest disclaimer in the seed
 * table browser ("this table is not the full Stockley's reference") also
 * keeps the word on purpose.
 */

// A patient with no alerts at all: one benign med, no allergies, normal CrCl.
function quietPatient(): Patient {
  return {
    id: 'test-quiet-1',
    mrn: 'TEST-001',
    name: 'مريض اختبار',
    nameEn: 'Test Patient',
    age: 40,
    gender: 'male',
    ward: 'InternalMedicine',
    room: '101',
    bed: '1',
    weight: 70,
    height: 175,
    allergies: [],
    diagnoses: ['Test diagnosis'],
    admissionDate: '2026-12-01',
    attendingPhysician: 'Dr. Test',
    clinicalPharmacist: 'Dr. Test',
    activeMedications: [
      {
        id: 'med-paracetamol',
        name: 'Paracetamol',
        genericName: 'Paracetamol',
        dose: '500 mg',
        route: 'PO',
        frequency: 'q6h PRN',
        startDate: '2026-12-01',
        indication: 'Fever',
      },
    ],
    homeMedications: [],
    labs: {
      date: '2026-12-01',
      serumCreatinine: 0.9,
      potassium: 4.0,
      sodium: 140,
      crcl: 90,
    },
    status: 'stable',
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('AlertsPanel Phase 1 — local-table DDI labels', () => {
  it('renders the patient-scan empty state as unknown, not safe (English)', () => {
    render(
      <AlertsPanel
        patients={[quietPatient()]}
        lang="en"
        onSelectPatientForIntervention={() => {}}
      />
    );

    expect(
      screen.getByText(
        'No matches in the local preliminary table (14 entries) — unlisted pairs are unknown, not safe'
      )
    ).toBeTruthy();
    expect(screen.queryByText('No critical interactions detected')).toBeNull();
    expect(screen.queryByText(/No High-Risk DRPs/)).toBeNull();
  });

  it('renders the patient-scan empty state as unknown, not safe (Arabic)', () => {
    render(
      <AlertsPanel
        patients={[quietPatient()]}
        lang="ar"
        onSelectPatientForIntervention={() => {}}
      />
    );

    expect(
      screen.getByText(
        'لا توجد مطابقات في الجدول المحلي الأولي (14 مدخلًا) — الأزواج غير المدرجة غير معروفة، وليست آمنة'
      )
    ).toBeTruthy();
    expect(
      screen.queryByText('لا توجد تداخلات حرجة مرصودة (No High-Risk DRPs)')
    ).toBeNull();
  });

  it('labels a hardcoded-rule checker result as local table, never Stockley (English)', () => {
    render(
      <AlertsPanel
        patients={[quietPatient()]}
        lang="en"
        onSelectPatientForIntervention={() => {}}
      />
    );

    // Redesign (2026-12-10): the panel is a stepped flow — the checker lives
    // on step 2 ("Interaction checker"). Navigate there first; the clinical
    // assertions below are unchanged.
    fireEvent.click(screen.getByText('Interaction checker'));

    // Warfarin + Fluconazole is a hardcoded rule only (source
    // "hardcoded-rule"): it matches no seed-table entry. (Warfarin +
    // Amiodarone would hit the seed table first, so it cannot exercise
    // the hardcoded-rule branch.)
    fireEvent.change(screen.getByPlaceholderText('Drug 1 (e.g., Warfarin)'), {
      target: { value: 'Warfarin' },
    });
    fireEvent.change(screen.getByPlaceholderText('Drug 2 (e.g., Amiodarone)'), {
      target: { value: 'Fluconazole' },
    });
    fireEvent.click(screen.getByText('Check interactions'));

    expect(
      screen.getByText('Warfarin + CYP2C9 Inhibitor (Amiodarone / Fluconazole)')
    ).toBeTruthy();

    const ratingLabel = screen.getByText(/Local table rating:/);
    expect(ratingLabel.textContent).not.toContain('Stockley');

    const managementLabel = screen.getByText(/Local Table Clinical Management:/);
    expect(managementLabel.textContent).not.toContain('Stockley');

    expect(screen.queryByText(/Stockley Rating:/)).toBeNull();
    expect(screen.queryByText(/Stockley Clinical Management:/)).toBeNull();
    expect(screen.queryByText(/Stockley Management/)).toBeNull();
  });

  it('labels a hardcoded-rule checker result as local table, never Stockley (Arabic)', () => {
    render(
      <AlertsPanel
        patients={[quietPatient()]}
        lang="ar"
        onSelectPatientForIntervention={() => {}}
      />
    );

    // Redesign (2026-12-10): the checker lives on step 2 ("فاحص التداخلات").
    // Navigate there first; the clinical assertions below are unchanged.
    fireEvent.click(screen.getByText('فاحص التداخلات'));

    fireEvent.change(screen.getByPlaceholderText('Drug 1 (e.g., Warfarin)'), {
      target: { value: 'Warfarin' },
    });
    fireEvent.change(screen.getByPlaceholderText('Drug 2 (e.g., Amiodarone)'), {
      target: { value: 'Fluconazole' },
    });
    fireEvent.click(screen.getByText('فحص التداخلات'));

    const managementLabel = screen.getByText(/التدبير السريري \(جدول البذور المحلي\):/);
    expect(managementLabel.textContent).not.toContain('Stockley');

    expect(screen.queryByText(/Stockley Management/)).toBeNull();
    expect(screen.queryByText(/التدبير السريري \(Stockley Management\)/)).toBeNull();
  });

  it('renders seed-table browser ratings as bare values with no Stockley label', () => {
    render(
      <AlertsPanel
        patients={[quietPatient()]}
        lang="en"
        onSelectPatientForIntervention={() => {}}
      />
    );

    // Redesign (2026-12-10): the seed-table browser lives on step 3
    // ("Interaction table"). Navigate there first; the clinical assertions
    // below are unchanged.
    fireEvent.click(screen.getByText('Interaction table'));

    // A known de-branded seed-table rating value is shown as a bare value.
    expect(
      screen.getByText('Severe — Adjust Dose & Monitor INR')
    ).toBeTruthy();
    expect(screen.queryByText(/Stockley Rating:/)).toBeNull();

    // The disclaimer that the table is NOT the full Stockley's reference is
    // honest, not attribution, and is intentionally kept.
    expect(
      screen.getByText(/this table is not the full Stockley’s reference/)
    ).toBeTruthy();
  });
});
