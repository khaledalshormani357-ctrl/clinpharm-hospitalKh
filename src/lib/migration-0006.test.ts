import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// PR #12 review fix 5 — evidence-gate server/DB backstop
// (supabase/migrations/0006_h6_evidence_gate.sql). The migration is SQL
// only and is never applied live from here, so the assertions read the
// file from disk — the same pattern as migration-0005.test.ts — and check
// the text the database would see.
const migration = readFileSync(
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../supabase/migrations/0006_h6_evidence_gate.sql',
  ),
  'utf8',
);

const verifySql = readFileSync(
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../supabase/verify.sql',
  ),
  'utf8',
);

describe('migration 0006 (H6 evidence-gate backstop)', () => {
  it('adds the H6 gate columns to both clinical tables, idempotently', () => {
    for (const table of ['clinical_interventions', 'clinical_cases']) {
      expect(migration).toContain(`alter table public.${table}`);
      for (const column of [
        'evidence_url',
        'evidence_level',
        'source_verified',
        'severity',
        'insufficient_evidence_acknowledged',
      ]) {
        expect(migration).toContain(`add column if not exists ${column}`);
      }
    }
    expect(migration).toContain('source_verified boolean not null default false');
    expect(migration).toContain('insufficient_evidence_acknowledged boolean not null default false');
  });

  it('defines a valid-source predicate mirroring isValidEvidenceReference', () => {
    expect(migration).toContain('is_valid_evidence_reference');
    expect(migration).toContain('local://ref/');
    expect(migration).toContain('app://ref/');
    expect(migration).toContain('#ref/');
    expect(migration).toContain('example.com');
    expect(migration).toContain('^https?://');
    // An evidence level is required alongside the source.
    expect(migration).toContain("if v_level = '' then");
  });

  it('high-severity CHECK requires a valid source AND source_verified on both tables', () => {
    expect(migration).toContain('clinical_interventions_high_severity_gate');
    expect(migration).toContain('clinical_cases_high_severity_gate');
    expect(migration).toContain(
      "severity is distinct from 'high'",
    );
    expect(migration).toContain('source_verified is true');
    expect(migration).toContain(
      'public.is_valid_evidence_reference(evidence_url, evidence_level)',
    );
    // Acknowledgement alone must never satisfy the high-severity rule:
    // the CHECK text must not mention insufficient_evidence_acknowledged.
    const checkSection = migration.slice(
      migration.indexOf('clinical_interventions_high_severity_gate'),
      migration.indexOf('clinical_cases_high_severity_gate'),
    );
    expect(checkSection).not.toContain('insufficient_evidence_acknowledged');
  });

  it('severity is restricted to the app domain on both tables', () => {
    expect(migration).toContain('clinical_interventions_severity_domain');
    expect(migration).toContain('clinical_cases_severity_domain');
    expect(migration).toContain("severity in ('high', 'medium', 'low')");
  });

  it('a trigger enforces the full gate on INSERT and on evidence-column UPDATEs', () => {
    expect(migration).toContain('enforce_evidence_gate');
    expect(migration).toContain('clinical_interventions_evidence_gate_trigger');
    expect(migration).toContain('clinical_cases_evidence_gate_trigger');
    expect(migration).toContain(
      'before insert or update of evidence_url, evidence_level, severity, source_verified, insufficient_evidence_acknowledged',
    );
    // Non-high rows need a valid source OR an explicit acknowledgement.
    expect(migration).toContain('insufficient_evidence_acknowledged is true');
    expect(migration).toContain('Evidence gate refused: a high-risk recommendation requires');
    expect(migration).toContain('Evidence gate refused: provide a traceable source');
  });

  it('never applies live: the header forbids live application without D3 approval', () => {
    expect(migration).toContain('DO NOT APPLY to any live project without approval');
    expect(migration).toContain('owner decision D3');
  });

  it('verify.sql covers the 0006 columns, constraints, triggers and function', () => {
    expect(verifySql).toContain('migration 0006 gate columns');
    expect(verifySql).toContain('migration 0006 gate constraints');
    expect(verifySql).toContain('migration 0006 gate triggers');
    expect(verifySql).toContain('migration 0006 gate function');
    expect(verifySql).toContain('clinical_interventions_high_severity_gate');
    expect(verifySql).toContain('clinical_interventions_evidence_gate_trigger');
    expect(verifySql).toContain('is_valid_evidence_reference');
  });
});
