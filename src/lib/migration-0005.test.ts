import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// H1 review items 4–6, server mirror (supabase/migrations/0005_h1_model_a.sql).
// The migration is SQL only and is never applied live from here, so the
// assertions read the file from disk — the same pattern as
// capacitor-config.test.ts — and check the text the database would see.
const migration = readFileSync(
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../supabase/migrations/0005_h1_model_a.sql',
  ),
  'utf8',
);

describe('migration 0005 (H1 review items 4–6)', () => {
  it('item 4: patient_id is nullable with on delete set null — no contradiction', () => {
    expect(migration).toContain('on delete set null');
    expect(migration).not.toContain('patient_id text not null');
    expect(migration).toMatch(/patient_id text references public\.clinical_patients\(id\) on delete set null/);
  });

  it('item 4: the idempotent correction drops the old not null on an existing table', () => {
    expect(migration).toContain('alter column patient_id drop not null');
  });

  it('item 6: the handovers table carries a ward column', () => {
    expect(migration).toContain('ward text');
    expect(migration).toContain('alter table public.handovers add column ward text');
    expect(migration).toContain('handovers_ward_created_idx');
  });

  it('item 5: the acknowledgement policy requires the designated receiver and forbids the author', () => {
    expect(migration).toContain('acknowledged_by_user_id <> from_user_id');
    expect(migration).toContain(
      '(to_user_id is null or acknowledged_by_user_id = to_user_id)',
    );
  });

  it('the acknowledgement-only trigger still compares patient_id null-safely', () => {
    expect(migration).toContain(
      'old.patient_id is distinct from new.patient_id',
    );
  });
});
