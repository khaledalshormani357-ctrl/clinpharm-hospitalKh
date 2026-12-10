-- =============================================================================
-- Migration 0006 (H6, D5 — evidence-gate server/DB backstop; PR #12 review).
-- SQL ONLY — DO NOT APPLY to any live project without approval
-- (owner decision D3: live backend still required).
--
-- What it does:
--  1. Adds the H6 evidence-gate columns PR #12's app code already writes
--     (`source_verified`, `severity`, `insufficient_evidence_acknowledged`
--     on `clinical_interventions` and `clinical_cases`, plus
--     `evidence_url` / `evidence_level` on `clinical_cases` — the
--     interventions table already has those two in `schema.sql`).
--     All adds are `IF NOT EXISTS`, so the migration is safe on a database
--     built from any baseline. Pre-existing rows keep NULL severity (the
--     app reads that as non-high-risk) and source_verified false.
--  2. CHECK constraint on each table (VALIDATED — safe: the `severity`
--     column is new, so no existing row has severity = 'high'): a
--     high-severity row must have a valid traceable source AND
--     `source_verified = true`. Acknowledging insufficient evidence is
--     NEVER enough for high-severity work — that is the D5 rule.
--  3. A BEFORE INSERT OR UPDATE trigger on each table enforces the FULL
--     gate from `enforceRecommendationGate` (src/lib/clinical.ts) for
--     future writes, so a direct Supabase write can no longer bypass the
--     client-side checkbox: high-severity needs a valid source +
--     verification; non-high-severity needs a valid source OR an explicit
--     insufficient-evidence acknowledgement. The trigger fires only on
--     INSERT and on UPDATEs that touch an evidence column, so a
--     status-only update of a legacy row is not blocked.
--
-- What "valid source" means here mirrors `isValidEvidenceReference`
-- (src/lib/clinical.ts) exactly, via
-- `public.is_valid_evidence_reference`: a non-empty evidence level AND
-- either an in-app local reference URI (`local://ref/...`, `app://ref/...`,
-- `#ref/...`) with a target path of >= 2 characters, or an http(s) URL
-- whose host contains a dot and is not one of the placeholder hosts
-- (example.com/.org/.net, localhost, test.com, foo.com).
--
-- What it does NOT do:
--  - It does NOT backfill evidence fields on pre-existing rows. Legacy
--    rows (severity NULL, no source) stay as they are; the CHECK is
--    validated only because no legacy row can be high-severity yet.
--    NOTE: a sync-queue payload created by a pre-H6 app version (no
--    evidence fields at all) will be refused by the trigger on replay
--    after this migration is applied — such a payload must be re-saved
--    through the app, which enforces the gate first. Payloads created
--    by the current app are always gated before they are queued.
--  - It does NOT replace the client gate — the app still refuses the save
--    first (`enforceRecommendationGate`); this is the backstop for writes
--    that bypass the app.
--  - RLS / audit_log insert-only / ward enforcement remain D3 follow-ups.
--
-- Engineering guarantees (as in migration 0005):
--  1. 100% additive: no existing table, column, or policy is dropped or
--     altered. Column adds use IF NOT EXISTS; constraints and triggers
--     are guarded by pg_catalog checks.
--  2. Idempotent: safe to run more than once.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- A. Evidence-gate columns on both clinical record tables
-- -----------------------------------------------------------------------------
alter table public.clinical_interventions
  add column if not exists evidence_url text,
  add column if not exists evidence_level text,
  add column if not exists source_verified boolean not null default false,
  add column if not exists severity text,
  add column if not exists insufficient_evidence_acknowledged boolean not null default false;

alter table public.clinical_cases
  add column if not exists evidence_url text,
  add column if not exists evidence_level text,
  add column if not exists source_verified boolean not null default false,
  add column if not exists severity text,
  add column if not exists insufficient_evidence_acknowledged boolean not null default false;

-- -----------------------------------------------------------------------------
-- B. Shared "valid traceable source" predicate (mirrors
--    isValidEvidenceReference in src/lib/clinical.ts)
-- -----------------------------------------------------------------------------
create or replace function public.is_valid_evidence_reference(
  p_source_url text,
  p_evidence_level text
)
returns boolean
language plpgsql
immutable
as $$
declare
  v_url text := btrim(coalesce(p_source_url, ''));
  v_level text := btrim(coalesce(p_evidence_level, ''));
begin
  -- A source is only usable with an evidence level attached.
  if v_level = '' then
    return false;
  end if;

  -- In-app local reference URIs with a target path of >= 2 characters.
  if v_url ~ '^(local://ref/|app://ref/|#ref/).{2,}' then
    return true;
  end if;

  -- http(s) URL on a real host (host contains a dot), excluding the
  -- placeholder hosts listed in src/lib/clinical.ts PLACEHOLDER_HOSTS.
  if v_url ~ '^https?://[^/]*\.[^/]+'
     and v_url !~* '^https?://([^/]*\.)?(example\.com|example\.org|example\.net|localhost|test\.com|foo\.com)([:/?#]|$)' then
    return true;
  end if;

  return false;
end;
$$;

-- -----------------------------------------------------------------------------
-- C. Severity domain + high-severity CHECK (validated) on both tables
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'clinical_interventions_severity_domain') then
    alter table public.clinical_interventions
      add constraint clinical_interventions_severity_domain
      check (severity is null or severity in ('high', 'medium', 'low'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'clinical_cases_severity_domain') then
    alter table public.clinical_cases
      add constraint clinical_cases_severity_domain
      check (severity is null or severity in ('high', 'medium', 'low'));
  end if;

  -- D5 backstop (validated — no existing row can be high-severity yet,
  -- because the severity column is new): high-severity rows must have a
  -- valid traceable source AND source_verified = true. Insufficient
  -- evidence acknowledgement alone never satisfies this constraint.
  if not exists (select 1 from pg_constraint where conname = 'clinical_interventions_high_severity_gate') then
    alter table public.clinical_interventions
      add constraint clinical_interventions_high_severity_gate
      check (
        severity is distinct from 'high'
        or (
          source_verified is true
          and public.is_valid_evidence_reference(evidence_url, evidence_level)
        )
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'clinical_cases_high_severity_gate') then
    alter table public.clinical_cases
      add constraint clinical_cases_high_severity_gate
      check (
        severity is distinct from 'high'
        or (
          source_verified is true
          and public.is_valid_evidence_reference(evidence_url, evidence_level)
        )
      );
  end if;
end $$;

-- -----------------------------------------------------------------------------
-- D. Full-gate trigger (mirrors enforceRecommendationGate): high-severity
--    needs a valid source + verification; anything else needs a valid
--    source OR an explicit insufficient-evidence acknowledgement.
--    Fires on INSERT and on UPDATEs that touch an evidence column, so
--    status-only updates of legacy rows are not blocked.
-- -----------------------------------------------------------------------------
create or replace function public.enforce_evidence_gate()
returns trigger
language plpgsql
as $$
begin
  if new.severity = 'high' then
    if not (new.source_verified is true
            and public.is_valid_evidence_reference(new.evidence_url, new.evidence_level)) then
      raise exception 'Evidence gate refused: a high-risk recommendation requires a valid traceable source and verification of the original source (owner decision D5). Acknowledging insufficient evidence does not finalize high-risk work.';
    end if;
  else
    if not (public.is_valid_evidence_reference(new.evidence_url, new.evidence_level)
            or new.insufficient_evidence_acknowledged is true) then
      raise exception 'Evidence gate refused: provide a traceable source + evidence level, or explicitly acknowledge insufficient evidence.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists clinical_interventions_evidence_gate_trigger on public.clinical_interventions;
create trigger clinical_interventions_evidence_gate_trigger
  before insert or update of evidence_url, evidence_level, severity, source_verified, insufficient_evidence_acknowledged
  on public.clinical_interventions
  for each row execute function public.enforce_evidence_gate();

drop trigger if exists clinical_cases_evidence_gate_trigger on public.clinical_cases;
create trigger clinical_cases_evidence_gate_trigger
  before insert or update of evidence_url, evidence_level, severity, source_verified, insufficient_evidence_acknowledged
  on public.clinical_cases
  for each row execute function public.enforce_evidence_gate();

-- -----------------------------------------------------------------------------
-- Verification (run in Supabase SQL Editor after applying; expect the
-- stated counts). These queries are also appended to supabase/verify.sql.
-- -----------------------------------------------------------------------------
-- -- 1. Gate columns exist on both tables (expect 10 rows):
-- --    select table_name, column_name, data_type from information_schema.columns
-- --    where table_schema = 'public'
-- --      and table_name in ('clinical_interventions','clinical_cases')
-- --      and column_name in ('evidence_url','evidence_level','source_verified','severity','insufficient_evidence_acknowledged')
-- --    order by table_name, column_name;
-- -- 2. High-severity CHECK + severity domain exist (expect 4 rows):
-- --    select conname from pg_constraint
-- --    where conname in ('clinical_interventions_high_severity_gate','clinical_cases_high_severity_gate','clinical_interventions_severity_domain','clinical_cases_severity_domain');
-- -- 3. Gate triggers exist (expect 2 rows):
-- --    select tgname from pg_trigger where tgname like '%_evidence_gate_trigger' and not tgisinternal;
-- -- 4. Gate refuses a high-severity row without a verified source:
-- --    insert into public.clinical_interventions
-- --      (owner_id, patient_id, intervention_type, severity, source_verified)
-- --      values ('00000000-0000-0000-0000-000000000000', null, 'test', 'high', false);
-- --    -- expect ERROR: Evidence gate refused: a high-risk recommendation ...
-- -- 5. Gate accepts a high-severity row with a verified traceable source
-- --    (then delete the test row):
-- --    insert into public.clinical_interventions
-- --      (owner_id, patient_id, intervention_type, severity, source_verified, evidence_url, evidence_level)
-- --      values ('00000000-0000-0000-0000-000000000000', null, 'test', 'high', true, 'local://ref/chapter/accp-2026-v2-c7', 'high');
-- --    -- expect 1 row inserted; delete it afterwards.
-- -- 6. Gate accepts a non-high row with insufficient-evidence acknowledgement
-- --    and no source:
-- --    insert into public.clinical_cases
-- --      (owner_id, patient_id, title, severity, insufficient_evidence_acknowledged)
-- --      values ('00000000-0000-0000-0000-000000000000', null, 'test', 'low', true);
-- --    -- expect 1 row inserted; delete it afterwards.
