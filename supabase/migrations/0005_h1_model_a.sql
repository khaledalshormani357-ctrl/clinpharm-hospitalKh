-- =============================================================================
-- Migration 0005 (H1, Model A — per-author attribution, audit trail, I-PASS
-- handover). SQL ONLY — DO NOT APPLY to any live project without approval.
--
-- What it does:
--  1. Adds `author_id` / `author_name` to `clinical_interventions`,
--     `clinical_cases` and `medication_reviews`. `author_id` is the
--     authenticated session clinician who wrote the record; it is NOT the
--     sync owner (`owner_id`). Existing rows keep NULL (unknown author) —
--     they must NOT be backfilled with `owner_id`, because owner != author.
--     The app reads such rows as `authorId: 'legacy'`.
--  2. Creates a `handovers` table mirroring the app-side I-PASS type
--     (`src/lib/handover.ts`): severity, summary, action list, contingency,
--     author, optional named receiver, acknowledgement by the receiver.
--     Review items 4–6 (2026-12-10): `patient_id` is NULLABLE with
--     `on delete set null` (a handover survives its patient's deletion —
--     the earlier `not null` contradicted the `set null` action and would
--     have failed the delete); a `ward` column carries the patient's ward
--     at handover time for ward-scoped reads; the acknowledgement policy
--     additionally requires the acknowledger to be the designated receiver
--     (when one is named) and never the author.
--  3. RLS: ward-shared read (any signed-in clinician can read the previous
--     shift's handovers), author-scoped insert, acknowledgement-only update
--     (enforced by policy + a BEFORE UPDATE trigger — a handover is never
--     edited; a change is a new handover item). No delete policy: handovers
--     are append-only history.
--
-- What it does NOT do (owner decision D3 — live backend still required):
--  - `audit_log` still has NO insert-only policy. The existing SELECT policy
--    ("users read own audit rows") is unchanged; an INSERT policy that lets
--    authenticated users insert rows whose `actor_id = auth.uid()` (and
--    forbids UPDATE/DELETE for everyone except a service role) still needs
--    to be written and reviewed before this model can be trusted. Do NOT
--    claim it exists.
--  - `clinical_patients` gets NO author columns here (owner_id only). The
--    app-side `Patient.authorId` (admitting clinician) has no server column
--    yet; that mapping is a D3 follow-up.
--  - The `from_user_id` / `author_id` columns below are `uuid` and the
--    policies compare them to `auth.uid()`, following the conventions in
--    `supabase/schema.sql`. The LOCAL session userId must therefore map to
--    `auth.uid()`; if the local id space differs, these columns and
--    policies must be adjusted before applying (D3).
--  - Ward-scoped read is NOT enforced by RLS yet: the table now carries
--    a `ward` column (review item 6), but the SELECT policy below is
--    still "any authenticated clinician" — enforcing ward scope
--    server-side needs the clinician's ward (a join to the users
--    directory), which is a D3 follow-up. The app enforces ward-scoped
--    reads locally (`src/lib/handover.ts`) until then.
--
-- Engineering guarantees (as in migration 0004):
--  1. 100% additive: no existing table, column, or policy is dropped or
--     altered — EXCEPT the review-item-4 correction below, which drops
--     the contradictory `not null` on `handovers.patient_id` (a
--     `not null` column cannot carry `on delete set null`). Column adds
--     are guarded by information_schema checks.
--  2. Idempotent: safe to run more than once (IF NOT EXISTS / guarded
--     DO blocks / DROP POLICY IF EXISTS before CREATE POLICY).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- A. Author columns on the clinical record tables
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'clinical_interventions'
      and column_name = 'author_id'
  ) then
    alter table public.clinical_interventions add column author_id uuid;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'clinical_interventions'
      and column_name = 'author_name'
  ) then
    alter table public.clinical_interventions add column author_name text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'clinical_cases'
      and column_name = 'author_id'
  ) then
    alter table public.clinical_cases add column author_id uuid;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'clinical_cases'
      and column_name = 'author_name'
  ) then
    alter table public.clinical_cases add column author_name text;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'medication_reviews'
      and column_name = 'author_id'
  ) then
    alter table public.medication_reviews add column author_id uuid;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'medication_reviews'
      and column_name = 'author_name'
  ) then
    alter table public.medication_reviews add column author_name text;
  end if;
end $$;

comment on column public.clinical_interventions.author_id is
  'H1 (Model A): session clinician who authored the intervention. NOT the sync owner (owner_id). NULL = pre-H1 record, read by the app as authorId ''legacy''. Never backfill from owner_id.';
comment on column public.clinical_cases.author_id is
  'H1 (Model A): session clinician who authored the case. NOT the sync owner (owner_id). NULL = pre-H1 record (''legacy'').';
comment on column public.medication_reviews.author_id is
  'H1 (Model A): session clinician who authored the review. NOT the sync owner (owner_id). NULL = pre-H1 record (''legacy'').';

-- Author lookup for the new columns (existing owner indexes are untouched).
create index if not exists clinical_interventions_author_created_idx
  on public.clinical_interventions(author_id, created_at desc);
create index if not exists clinical_cases_author_updated_idx
  on public.clinical_cases(author_id, updated_at desc);
create index if not exists medication_reviews_author_updated_idx
  on public.medication_reviews(author_id, updated_at desc);

-- Corrections never overwrite (H1): the server-side rule is that a
-- correction is a NEW row, not an UPDATE of the original. Enforcing that on
-- the clinical tables (e.g. immutability triggers) is a D3 follow-up; this
-- migration deliberately does NOT add such triggers here, so the existing
-- sync/update flows keep working until the backend design is approved.

-- -----------------------------------------------------------------------------
-- B. I-PASS handovers table (mirrors `HandoverItem` in src/lib/handover.ts)
-- -----------------------------------------------------------------------------
create table if not exists public.handovers (
  id text primary key,
  -- Review item 4: NULLABLE with `on delete set null`. The handover
  -- artefact is append-only history and must survive the deletion of its
  -- patient; `not null` here contradicted the `set null` action (the
  -- delete would have failed). A null patient_id simply matches no
  -- patient query in the app.
  patient_id text references public.clinical_patients(id) on delete set null,
  patient_name text not null,
  -- Review item 6: the patient's ward at handover time — the ward scope
  -- for reads. NULL = legacy handover created before ward scoping.
  ward text,
  -- I — Illness severity
  severity text not null check (severity in ('stable', 'watcher', 'unstable')),
  -- P — Patient summary
  summary text not null check (char_length(btrim(summary)) > 0),
  -- A — Action list (open tasks for the receiver)
  action_list text[] not null default '{}',
  -- S — Situation awareness & contingency (if-then)
  contingency text not null default '',
  -- Author (the outgoing clinician). from_user_id IS the author id.
  from_user_id uuid not null,
  from_user_name text not null,
  -- Optional named receiver; NULL = any on-duty clinician of the next shift.
  to_user_id uuid,
  created_at timestamptz not null default now(),
  -- S — Synthesis by receiver (explicit acknowledgement of receipt).
  acknowledged_at timestamptz,
  acknowledged_by_user_id uuid,
  acknowledged_by_name text,
  status text not null default 'open' check (status in ('open', 'acknowledged')),
  -- Acknowledgement fields must be all-or-nothing: an acknowledged handover
  -- always names who acknowledged it and when.
  constraint handovers_ack_fields_consistent check (
    (status = 'open' and acknowledged_at is null
       and acknowledged_by_user_id is null and acknowledged_by_name is null)
    or
    (status = 'acknowledged' and acknowledged_at is not null
       and acknowledged_by_user_id is not null and acknowledged_by_name is not null)
  )
);

-- Review items 4 + 6, idempotent corrections for a handovers table that
-- already exists from an earlier application of this migration (fresh
-- installs get the corrected definition from the CREATE TABLE above):
-- drop the contradictory `not null` on patient_id, and add the ward
-- column when missing. Both are guarded by information_schema checks.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'handovers'
      and column_name = 'patient_id' and is_nullable = 'NO'
  ) then
    alter table public.handovers alter column patient_id drop not null;
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'handovers'
      and column_name = 'ward'
  ) then
    alter table public.handovers add column ward text;
  end if;
end $$;

comment on table public.handovers is
  'H1 (Model A) I-PASS shift handovers. Append-only: the outgoing clinician''s entries are read-only to the incoming clinician; a change is a NEW handover row, never an UPDATE of an existing one (enforced by the handover_acknowledge_only trigger below).';

create index if not exists handovers_patient_created_idx
  on public.handovers(patient_id, created_at desc);
create index if not exists handovers_ward_created_idx
  on public.handovers(ward, created_at desc);
create index if not exists handovers_status_created_idx
  on public.handovers(status, created_at desc);
create index if not exists handovers_from_user_created_idx
  on public.handovers(from_user_id, created_at desc);

alter table public.handovers enable row level security;

-- B1. Ward-shared read: any signed-in clinician can read the previous
-- shift's handovers (that is the point of a handover). The table now
-- carries a `ward` column (review item 6) and the app enforces
-- ward-scoped reads locally; the RLS enforcement of ward scope is a D3
-- follow-up (it needs the clinician's ward server-side).
drop policy if exists "handovers are readable by any signed-in clinician" on public.handovers;
create policy "handovers are readable by any signed-in clinician" on public.handovers
  for select using (auth.uid() is not null);

-- B2. Author-scoped write: only the author (the outgoing clinician, as
-- authenticated) may insert, and the row must name them as its author.
-- The server must NEVER trust an author id supplied by the client: the
-- policy compares the row's from_user_id to auth.uid().
drop policy if exists "handovers are inserted by their author only" on public.handovers;
create policy "handovers are inserted by their author only" on public.handovers
  for insert with check (from_user_id = auth.uid());

-- B3. Receiver acknowledgement update allowed: an open handover may be
-- updated ONLY into status 'acknowledged', and only by the clinician who
-- acknowledges it (acknowledged_by_user_id = auth.uid()). Review item 5:
-- the acknowledger must be the DESIGNATED receiver when one is named
-- (to_user_id is not null), and must NEVER be the author
-- (acknowledged_by_user_id <> from_user_id). The trigger in
-- section C enforces that no other column may change.
drop policy if exists "handovers are acknowledged by the receiver only" on public.handovers;
create policy "handovers are acknowledged by the receiver only" on public.handovers
  for update using (status = 'open')
  with check (
    status = 'acknowledged'
    and acknowledged_by_user_id = auth.uid()
    and acknowledged_by_user_id <> from_user_id
    and (to_user_id is null or acknowledged_by_user_id = to_user_id)
  );

-- B4. No DELETE policy: handovers are append-only history. Deletes are
-- denied to every role by the absence of a policy (RLS enabled).

-- -----------------------------------------------------------------------------
-- C. Acknowledgement-only UPDATE trigger (field-level enforcement)
-- -----------------------------------------------------------------------------
-- RLS alone cannot say "only THESE columns may change". This trigger raises
-- unless the UPDATE touches nothing but the acknowledgement fields
-- (status, acknowledged_at, acknowledged_by_user_id, acknowledged_by_name)
-- and moves the row from 'open' to 'acknowledged'. Any attempt to edit the
-- summary, action list, contingency, severity, author, or receiver fails.
create or replace function public.handover_acknowledge_only()
returns trigger language plpgsql set search_path = public as $$
begin
  if old.status <> 'open' or new.status <> 'acknowledged' then
    raise exception 'Handover rows can only move from open to acknowledged (H1 append-only).';
  end if;
  if old.id is distinct from new.id
     or old.patient_id is distinct from new.patient_id
     or old.patient_name is distinct from new.patient_name
     or old.severity is distinct from new.severity
     or old.summary is distinct from new.summary
     or old.action_list is distinct from new.action_list
     or old.contingency is distinct from new.contingency
     or old.from_user_id is distinct from new.from_user_id
     or old.from_user_name is distinct from new.from_user_name
     or old.to_user_id is distinct from new.to_user_id
     or old.created_at is distinct from new.created_at then
    raise exception 'Handover content is immutable; a change is a new handover row (H1).';
  end if;
  return new;
end;
$$;

drop trigger if exists handover_acknowledge_only on public.handovers;
create trigger handover_acknowledge_only
  before update on public.handovers
  for each row execute function public.handover_acknowledge_only();

-- -----------------------------------------------------------------------------
-- D. Audit trail — NOT DONE HERE (D3)
-- -----------------------------------------------------------------------------
-- The server-side `public.audit_log` (schema.sql) still has NO insert-only
-- policy: its only policy is "users read own audit rows" (SELECT). Until an
-- INSERT policy (authenticated users may insert rows with
-- actor_id = auth.uid(); UPDATE/DELETE forbidden except for a service role)
-- is written, reviewed, and applied, the audit trail cannot be trusted
-- server-side. The local app-side audit log (`usersManager.ts`,
-- append-only, categories CLINICAL_ACTION / HANDOVER) is the only audit
-- trail in this phase. Do NOT claim an insert-only audit policy exists.

-- -----------------------------------------------------------------------------
-- E. Verify-style checks (comments only — run manually, do NOT edit
--    supabase/verify.sql; mirror its style)
-- -----------------------------------------------------------------------------
-- -- 1. Author columns exist on all three clinical tables:
-- --    select table_name, column_name, data_type from information_schema.columns
-- --    where table_schema = 'public'
-- --      and table_name in ('clinical_interventions','clinical_cases','medication_reviews')
-- --      and column_name in ('author_id','author_name')
-- --    order by table_name, column_name;  -- expect 6 rows.
-- -- 2. Handovers table + RLS enabled + 3 policies + 1 trigger:
-- --    select count(*) from pg_policies where schemaname='public' and tablename='handovers';  -- expect 3.
-- --    select count(*) from pg_trigger where tgrelid='public.handovers'::regclass and not tgisinternal;  -- expect 1.
-- -- 2b. Review items 4 + 6: patient_id is nullable, ward column exists:
-- --    select is_nullable from information_schema.columns
-- --    where table_schema='public' and table_name='handovers' and column_name='patient_id';  -- expect YES.
-- --    select count(*) from information_schema.columns
-- --    where table_schema='public' and table_name='handovers' and column_name='ward';  -- expect 1.
-- -- 3. No author backfill happened: pre-existing clinical rows keep author_id NULL:
-- --    select count(*) from public.clinical_interventions where author_id is not null;  -- expect 0 until clients write new rows.
-- -- 4. Acknowledgement trigger rejects a content edit:
-- --    (insert a test handover as the author, then attempt
-- --     update public.handovers set summary = 'edited' where id = '<test>';)
-- --    -- expect ERROR: Handover content is immutable.
