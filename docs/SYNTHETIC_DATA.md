# Synthetic demo data

The bundled records exported from `src/lib/mockData.ts` as `INITIAL_PATIENTS`, `INITIAL_INTERVENTIONS`, and `INITIAL_DISCREPANCIES` are synthetic fixtures. They are for development, demonstration, and automated tests only; they are not real patient records and must never be used to make care decisions.

Keep a visible development-only notice wherever these bundled initial fixtures are used. Do not add real patient data, hospital identifiers, staff identifiers, medical-record numbers, contact details, or other directly identifying values to fixtures, tests, screenshots, commits, or logs. New test data should use clearly generic labels such as `Synthetic Patient A`, `Demo Hospital`, and `demo@example.invalid`.

User-entered runtime records are a separate data category. This notice does not authorize exposing them, relaxing existing role checks, changing authentication, or treating a synthetic marker as a privacy control. Do not copy runtime records into fixtures, screenshots, tests, or documentation.

The demo label is informational only; it does not establish data provenance for arbitrary records loaded from storage or a service.

## Demo mode (Phase 1 fix C3)

The fixtures are gated behind an explicit demo mode. A fresh install starts with empty patient, intervention and discrepancy lists — the fixtures are never seeded as the production default. Demo mode is a per-device, local-only switch: the localStorage flag `clinpharm_demo_mode` set to `1`, toggled from the visible "تحميل بيانات تجريبية / Load demo data" button in the patients workspace header (it becomes "إيقاف البيانات التجريبية / Exit demo data" while active). Enabling it loads the fixtures alongside any real records already present; disabling it removes only the fixture records (matched by id) and keeps real records. A pre-fix install that already persisted the fixtures has them stripped on load while demo mode is off, because real records never carry fixture ids. Whenever demo data is active, an unmissable amber badge — "بيانات تجريبية — Demo data / ليست سجلات حقيقية ولا تُستخدم للرعاية" — is shown in the app-wide banner, in the patients workspace header, and on the details view of every fixture patient. The badge is a warning label, not a privacy control: it does not authorise treating the fixtures as real records.
