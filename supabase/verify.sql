-- ClinPharm post-migration verification
-- Read-only checks; safe to run in Supabase SQL Editor.

select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('audit_log','clinical_cases','clinical_drug_dosing','clinical_drug_organ_adjustments','clinical_drugs','clinical_guideline_recommendations','clinical_guidelines_master','clinical_interventions','clinical_patients','clinical_tables_and_algorithms','clinical_topic_drugs','clinical_topic_sections','clinical_topics','guidelines','knowledge_citations','knowledge_conflict_groups','knowledge_sources','knowledge_statements','medication_reviews','profiles','supervision_links','supervisor_feedback','sync_queue','topic_relationships')
order by table_name;

select indexname, tablename
from pg_indexes
where schemaname = 'public'
  and tablename in ('clinical_patients','clinical_cases','clinical_interventions','medication_reviews')
order by tablename, indexname;

select tgname, tgrelid::regclass as table_name
from pg_trigger
where not tgisinternal
  and tgname = 'on_auth_user_created';

select schemaname, tablename, policyname, cmd, permissive
from pg_policies
where schemaname = 'public'
  and tablename in ('audit_log','clinical_cases','clinical_drug_dosing','clinical_drug_organ_adjustments','clinical_drugs','clinical_guideline_recommendations','clinical_guidelines_master','clinical_interventions','clinical_patients','clinical_tables_and_algorithms','clinical_topic_drugs','clinical_topic_sections','clinical_topics','guidelines','knowledge_citations','knowledge_conflict_groups','knowledge_sources','knowledge_statements','medication_reviews','profiles','supervision_links','supervisor_feedback','sync_queue','topic_relationships')
order by tablename, policyname;

select relname as table_name, relrowsecurity as rls_enabled
from pg_class
join pg_namespace on pg_namespace.oid = pg_class.relnamespace
where nspname = 'public'
  and relname in ('audit_log','clinical_cases','clinical_drug_dosing','clinical_drug_organ_adjustments','clinical_drugs','clinical_guideline_recommendations','clinical_guidelines_master','clinical_interventions','clinical_patients','clinical_tables_and_algorithms','clinical_topic_drugs','clinical_topic_sections','clinical_topics','guidelines','knowledge_citations','knowledge_conflict_groups','knowledge_sources','knowledge_statements','medication_reviews','profiles','supervision_links','supervisor_feedback','sync_queue','topic_relationships')
order by relname;

-- Hardening checks (expect: 1 row each)
select 'role-escalation trigger present' as check_name, count(*) as found from pg_trigger where tgname = 'profiles_prevent_role_escalation' and not tgisinternal;
select 'audit triggers' as check_name, count(*) as found from pg_trigger where tgname like '%\_audit' and not tgisinternal;
select 'anon has NO privileges on clinical tables (expect 0)' as check_name, count(*) as found
from information_schema.role_table_grants
where grantee = 'anon' and table_schema = 'public'
  and table_name in ('audit_log','clinical_cases','clinical_drug_dosing','clinical_drug_organ_adjustments','clinical_drugs','clinical_guideline_recommendations','clinical_guidelines_master','clinical_interventions','clinical_patients','clinical_tables_and_algorithms','clinical_topic_drugs','clinical_topic_sections','clinical_topics','guidelines','knowledge_citations','knowledge_conflict_groups','knowledge_sources','knowledge_statements','medication_reviews','profiles','supervision_links','supervisor_feedback','sync_queue','topic_relationships');

-- Migration 0006 (H6 evidence-gate backstop, PR #12 review) — expect:
-- 10 gate columns, 4 gate constraints, 2 gate triggers, 1 gate function.
select 'migration 0006 gate columns' as check_name, count(*) as found
from information_schema.columns
where table_schema = 'public'
  and table_name in ('clinical_interventions','clinical_cases')
  and column_name in ('evidence_url','evidence_level','source_verified','severity','insufficient_evidence_acknowledged');

select 'migration 0006 gate constraints' as check_name, count(*) as found
from pg_constraint
where conname in ('clinical_interventions_high_severity_gate','clinical_cases_high_severity_gate','clinical_interventions_severity_domain','clinical_cases_severity_domain');

select 'migration 0006 gate triggers' as check_name, count(*) as found
from pg_trigger
where tgname in ('clinical_interventions_evidence_gate_trigger','clinical_cases_evidence_gate_trigger')
  and not tgisinternal;

select 'migration 0006 gate function' as check_name, count(*) as found
from pg_proc
where proname = 'is_valid_evidence_reference';
