# تقرير التدقيق الشامل — ClinPharm Hospital CDSS
## (نظام دعم القرار الصيدلي السريري في المستشفى)

- **المستودع:** `khaledalshormani357-ctrl/clinpharm-hospitalKh`
- **الالتزام المدقَّق (HEAD):** `209d677` — "Merge PR #6: lock dependencies and update esbuild" — 2026-11-18
- **تاريخ التدقيق:** 2026-12-09
- **المنهج:** قراءة فقط، قائم على الأدلة فقط. لم يُغيَّر أي كود، ولم يُنفَّذ أي دمج أو نشر. كل نتيجة تحمل مرجع ملف:سطر + ما تم تشغيله أو قراءته. عمل التدقيق 6 وكلاء متوازين في 5 مجالات + عدّاء بوابات مستقل (npm ci / tsc / vitest / build / npm audit).
- **ملاحظة عن السجل:** النسخة المحلية نسخة سطحية (shallow) بالتزام واحد فقط؛ لا يمكن مقارنة التاريخ السابق من داخلها.

## الحكم: غير جاهز — NOT READY (شدة عالية)

**التطبيق غير جاهز للاستخدام مع مرضى حقيقيين، ويجب عدم تقديمه على أنه آمن سريريًا.**

البوابات الآلية كلها خضراء (الفحص النوعي، 121 اختبارًا ناجحًا، البناء ناجح)، والبنية الأساسية سليمة، لكن التدقيق وجد عيوب سلامة سريرية وأمنية جوهرية:

1. الحاسبات السريرية المستخدمة في الإنتاج **غير متحقق منها**، وتصدر جرعات لمدخلات مستحيلة، بينما النسخ المتحقق منها موجودة لكنها **كود ميت لا يستدعيه الإنتاج**.
2. أي زوج دوائي غير موجود في جدول من 14 مدخلًا يُعرض على أنه **"آمن"** باسم Stockley's.
3. مرضى وهميون واقعيون هم **البيانات الافتراضية في الإنتاج** بلا أي تنبيه بأنهم بيانات تجريبية.
4. **لا يوجد أي مصادقة** على التطبيق المحلي (اختيار مستخدم بلا كلمة مرور، والافتراضي مدير نظام)، وتسجيل الخروج **لا يمسح** مخزن المرضى الأساسي، و`allowBackup=true` يُعاد فرضه من سكربت البناء.
5. الخادم `server.ts` بلا مصادقة وبلا حد معدل، مع CORS مفتوح، وترحيل `0004` ينشئ 14 جدولًا **بلا RLS إطلاقًا**.

هذا لا يعني أن العمل بلا قيمة: كمنصة تعليمية ونموذج تطوير، البنية متقدمة (PWA دون اتصال، محرك كتب PDF، مزامنة Supabase، حسابات سريرية). لكن الفجوة بين "الكود الصحيح موجود" و"الإنتاج يستخدمه" هي نمط متكرر في هذا التدقيق، وهي أخطر ما فيه — لأنها تجعل ادعاءات الإصلاح السابقة تبدو منجزة وهي غير مطبقة فعليًا.

> **تنبيه سلامة:** هذا نظام دعم قرار سريري. جرعة خاطئة أو CrCl خاطئ أو تفاعل لم يُكتشف أو مصدر "موثّق" مزيف يمكن أن يؤذي المرضى. جدول التفاعلات الدوائية والدراسات الدوائية (monographs) محتوى تعليمي أولي (seed)، وليس قاعدة بيانات تفاعلات مرخّصة — ويجب ألا يُقدَّم التطبيق على أنه آمن للمرضى الحقيقيين دون مراجعة مؤسسية ومراجعة متخصص في المحتوى الدوائي.

---

## نتائج البوابات (أُعيد قياسها على HEAD)

| البوابة | الأمر | النتيجة |
|---|---|---|
| التثبيت | `npm ci` | نجاح، خروج 0، مدة 1:49 دقيقة، 771 حزمة |
| الفحص النوعي | `npm run lint` (tsc --noEmit) | **نجاح، 0 أخطاء** |
| الاختبارات | `npm test` (vitest run) | **121 ناجحًا، 1 متخطَّى (122 إجمالي)؛ 15 ملفًا ناجحًا، 1 متخطَّى (16 إجمالي)، 0 فاشل** — المتخطَّى: `src/lib/supabase-config.test.ts` (يحتاج متغيرات بيئة) |
| البناء | `npm run build` | **نجاح** في 3.99 ثوانٍ، 1,818 وحدة |
| التدقيق الأمني للحزم | `npm audit` | **تعذّر التشغيل** — شبكة الحماية ترفض نقطة نهاية التدقيق (`403 policy_denied`)؛ ادعاء "9 عالية الشدة" في FINAL_REVIEW **غير موثَّق** |

### أرقام البناء المقاسة (مطابقة تقريبًا لـ FINAL_REVIEW)

| المقياس | المقاس على HEAD | ادعاء FINAL_REVIEW | الحكم |
|---|---|---|---|
| ملف JS الرئيسي | 2,583.78 kB (gzip ‏742.10 kB حسب Vite؛ ‏736.72 kB حسب `gzip -c`) | 2,583.95 kB (‏742.12 kB) | مطابق تقريبًا (فرق 0.17 kB — تباين بيئة) |
| عامل PDF | 1,271.91 kB | 1,271.91 kB | **مطابق تمامًا** |
| مجمل `dist/` | 15,753,071 بايت (~16 MB) | ~16 MB | مطابق |
| أصول PWA | `manifest.webmanifest` + `sw.js` + `workbox` (17 مدخل precache، ‏3596.93 KiB) + `registerSW.js` + أيقونات 192/512/maskable + apple-touch-icon — كلها موجودة | 17 مدخل precache | مطابق |
| تحذيرات البناء | تحذير حجم الحزمة (>500 kB)، وتحذيران `[INEFFECTIVE_DYNAMIC_IMPORT]` لـ `fullBookEngine.ts` / `embeddedBookCompiler.ts` | تحذير الاستيراد غير الفعال | مطابق |

ملاحظة: التزام FINAL_REVIEW (`17344eb`) غير موجود في هذه النسخة السطحية، فلا يمكن ربط أرقامه بالتزام محدد؛ لكن إعادة القياس على HEAD أعطت الأرقام نفسها عمليًا.

---

## النتائج مرتبة حسب الشدة

### حرجة (Critical)

**C1 — حاسبات الإنتاج غير متحقق منها؛ النسخ المتحقق منها كود ميت.**
- `src/lib/clinical-engine.ts:660` — `calculateCrCl` بلا أي تحقق (فقط `serumCr <= 0 → crcl: 0`)؛ `:680` `calculateVancomycinDosing` و`:718` `calculateChildPugh` بلا تحقق إطلاقًا.
- النسخة المتحقق منها `src/lib/clinical.ts:23` (جنس إلزامي، عمر 18–120، وزن ≤400، كرياتينين ≤30، وإلا `null`) لا يستوردها أي ملف إنتاج — فقط `isValidEvidenceReference` مستورد منها (`clinical-engine.ts:11`)، ولا ملف `.tsx` يستورد شيئًا من `clinical.ts`.
- كل مواقع الاستدعاء في الواجهة تستخدم نسخ المحرك: `CalculatorsPanel.tsx:202–211`، `PatientCard.tsx:34`، `PatientDetailsModal.tsx:78`، `NewPatientModal.tsx:215`.
- نتائج تنفيذية مؤكدة (بتجميع المحرك): `calculateCrCl(68,78,172,'male',0)` → ‏`crcl: 0`؛ عمر `-5` → ‏`65.5`؛ عمر `150` → ‏**`-4.5`**؛ وزن `-50` → ‏**`-20.8`**؛ `calculateVancomycinDosing(68,78,172,'male',0,450)` → جرعة فعلية **"500 mg IV every 48 hours"** مع `estimatedAUC: 1041` (فوق الهدف 400–600 الذي يدعي تحقيقه) لمدخلات مستحيلة فيزيولوجيًا؛ `calculateChildPugh(-1,-1,-1,'none','none')` → **Class B، score 7** + توصية خفض جرعة.
- **الأثر:** مدخلات قمامة تنتج جرعات وقيم CrCl تبدو معقولة وتغذي قرارات كلوية (`analyzePatientSafety`، `clinical-engine.ts:805`) بدل رفضها. أيضًا `calculateIBW` (`:634`) يثبّت الارتفاع السالب على 50/45.5 كغ، و`calculateDosingWeight` (`:640`) ينشر الخطأ.

**C2 — حكم "آمن" لأي زوج دوائي غير موجود في جدول من 14 مدخلًا.**
- `AlertsPanel.tsx:207–228`: عندما لا يجد الفحص المخصص شيئًا، يدفع `severity: "Safe"` و`stockleyRating: "No Clinically Significant Interaction Expected"` و`referenceSource: "Stockley's Drug Interactions Screening Engine"`.
- الجدول المفحوص هو `DRUG_INTERACTIONS_DB` — **14 مدخلًا فقط** (`mockData.ts:1046` بعدّ `drugA:`).
- **الأثر:** تفاعل حقيقي خارج الأزواج الـ14 (معظم أزواج QT وCYP والأدوية ضيقة المدى العلاجي) يُطمأَن عليه بأنه آمن، تحت علامة Stockley's. والمحرك نفسه يقول العكس (`clinical-engine.ts:7`: "'No alert' never means 'no interaction'") — الواجهة تناقضه.

**C3 — مرضى وهميون واقعيون هم البيانات الافتراضية في الإنتاج، بلا تنبيه.**
- `App.tsx:190–222`: عند تثبيت جديد (localStorage فارغ) تُهيَّأ الحالة إلى `INITIAL_PATIENTS` / `INITIAL_INTERVENTIONS` / `INITIAL_DISCREPANCIES` من `mockData.ts:4,650,745`، ثم تُحفظ في localStorage كأنها سجلات المستخدم. واقعية تمامًا (مثال `mockData.ts:8`: "عبدالله محمد الحازمي / Abdullah M. Al-Hazmi"، MRN ‏`CPH-88210`، عناية مركزة، مختبرات وأدوية كاملة).
- `docs/SYNTHETIC_DATA.md` يشترط "تنبيهًا مرئيًا للتطوير فقط أينما استُخدمت هذه البيانات" — لم يُعثر على أي تنبيه في `App.tsx` أو `PatientWorkspaceHeader.tsx`، ولا راية تجريبية تحكم ذلك؛ `useCloudPatients` غير مستدعاة في `App.tsx`.
- **الأثر:** مرضى وتدخلات واختلافات مصالحة وهمية لا تُميَّز عن السجلات الحقيقية في الواجهة، ويمكن التصرف بها أو تصديرها أو مزامنتها كأنها حقيقية.

### عالية (High)

**H1 — لا مصادقة على التطبيق المحلي إطلاقًا؛ "الدور" المحلي اختيار بلا كلمة مرور.**
- `src/App.tsx:318-319` يعرض `<DashboardLayout>` دون شرط — لا حارس مسار ولا بوابة دخول (لا `Navigate`/`redirect`/`Protected`/`requireAuth` في `App.tsx`/`main.tsx`). `src/components/SupabaseAuthPanel.tsx` غير معروض في أي مكان (صفر استخدامات خارج ملفه).
- `src/lib/usersManager.ts:311-313`: `memoryActiveUserId = DEFAULT_HOSPITAL_USERS[0].id` (مدير النظام)؛ `getActiveHospitalUser()` (`:356-372`) يعيد المعرف المخزن أو الافتراضي مديرًا؛ `setActiveHospitalUser(userId)` (`:372+`) يبدّل الهوية بلا كلمة مرور — ونوع `HospitalUser` (`:22`) **بلا حقل كلمة مرور إطلاقًا**. `UsersAdminPanel.tsx:164` يسمح بتغيير الأدوار محليًا؛ `:680` يبدّل المستخدم النشط من اللوحة.
- **الأثر:** أي شخص يمسك جهاز المستشفى المشترك — أو أي زائر لنشر GitHub Pages العام — يفتح التطبيق كمدير نظام بكامل الوظائف السريرية المحلية. الهوية السحابية صحيحة (`useSessionUser.ts`، و`ownerId` من `supabase.auth.getSession()`، وRLS يفرض `auth.uid() = owner_id` في الخادم)، لكن الجانب المحلي لم يكن يومًا نظام مصادقة.

**H2 — تسجيل الخروج لا يمسح مخزن المرضى الأساسي؛ البيانات تبقى للمستخدم التالي.**
- `src/lib/supabase/auth.ts:55-93` — `signOut()` ينتهي بـ `finally { purgeLocalClinicalData(); }`، لكن `src/lib/supabase/localCache.ts:9-17` (`LOCAL_CACHE_KEYS`) يمسح فقط `clinpharm-patient-drafts` و`clinpharm-cloud-*` (4 مفاتيح) و`clinpharm-sync-queue` و`clinpharm-sync-conflicts`.
- **لا يمسح** المخزن الأساسي في `src/App.tsx:23-27,191-234`: `clinpharm_patients_v2` و`clinpharm_interventions_v2` و`clinpharm_discrepancies_v2` — التي يحمّلها التطبيق عند الإطلاق ويحفظها مع كل تغيير. ولا يمسح `clinpharm-unsynced-archive-<userId>` (حمولات سريرية معلقة مؤرشفة، `syncQueue.ts:334-352`) ولا مفاتيح usersManager ولا مفتاح المراجع المخصصة (`clinicalReferences.ts:2252-2280`).
- **الأثر:** المستخدم التالي على جهاز مشترك يعيد فتح التطبيق فيجد قائمة مرضى الطبيب السابق كاملة. حارس `ensureCacheOwner` (`localCache.ts:37-48`) يغطي مفاتيح السحابة فقط لا مفاتيح `_v2`، وتبديل المستخدمين المحليين لا يمسح شيئًا.

**H3 — الخادم `server.ts`: بلا مصادقة، CORS مفتوح، بلا حد معدل؛ أي شخص ينفق مفتاح Gemini.**
- `server.ts:170-184` — وسيط CORS على `/api` يضع `Access-Control-Allow-Origin: *`؛ لا وسيط مصادقة في الملف كله؛ لا `express-rate-limit` ولا `helmet` في `package.json`.
- المسارات بلا مصادقة: `GET /api/copilot/health` (`:187`) — ويضع `liveAiReady: true` (`:190`) حتى بلا مفتاح؛ `POST /api/copilot/chat` (`:254`) — ينفق `GEMINI_API_KEY` (`:272`) نيابة عن أي متصل، بلا حد لكل IP/مستخدم وبلا تحقق من الجسم سوى عدم فراغ الاستعلام؛ `POST /api/books/ocr-page` (`:424`) — المفتاح نفسه؛ `POST /api/books/server-vault/reseed` (`:595`) — مشغّل غير مصادق لـ `ensureServerVaultSeeded()` (`:1280`) الذي ينزّل/يفك حتى 7 كتب (PDF حتى 250 MB لكل منها) ويشغّل `execSync(unzip…)` (`:1427`) — DoS تافه وحرق نطاق ترددي (مسار unzip آمن من الحقن: المسارات من قائمة الكتب الثابتة `:1289-1337` لا من مدخل المستخدم)؛ `GET /api/drive/fetch-pdf` (`:611`) — وكيل مفتوح إلى Google Drive يمرر `Authorization: Bearer` المقدَّم من المتصل (`:677-700`)؛ `fileId` متحقق منه بنمط (`:616`) فينحصر SSRF في نقاط Drive، لكن الخادم يجلب أي ملف Drive لأي شخص.
- الخادم يربط `0.0.0.0` (`:1660`) ويبذر المخزن عند الإقلاع. العميل يثبّت هدفي Cloud Run في `CopilotDialog.tsx:213-215` كبدائل.
- **الأثر:** أي مستخدم إنترنت يصل للخدمة المنشورة يستطيع حرق حصة/مفتاح Gemini، وتشغيل تنزيلات ضخمة، والحصول على إجابات سريرية من نقطة المستشفى دون هوية. معالجة الأخطاء لا تسرب التتبع (صفر `stack` في الملف) — هذه نقطة إيجابية وحيدة هنا.

**H4 — ترحيل 0004: 14 جدولًا للمعرفة السريرية بلا RLS ولا سياسات ولا أعمدة مالك.**
- `supabase/migrations/0004_clinical_knowledge_graph_prototype.sql:31-532` — 14 جملة `create table` (`clinical_topics`، `clinical_topic_sections`، `knowledge_sources`، `knowledge_conflict_groups`، `knowledge_statements`، `knowledge_citations`، `topic_relationships`، `clinical_drugs`، `clinical_topic_drugs`، `clinical_drug_dosing`، `clinical_drug_organ_adjustments`، `clinical_guidelines_master`، `clinical_guideline_recommendations`، `clinical_tables_and_algorithms`). البحث عن `enable row level security|create policy|revoke|grant|owner_id|auth.uid` في الملف: **صفر نتيجة**.
- و`schema.sql` لا يحتوي 0004 إطلاقًا (صفر نتيجة لـ `clinical_topics|knowledge_sources`)، فمسار "شغّل `schema.sql`" في `supabase/README.md` لا ينشئ هذه الجداول أبدًا، ولا شيء آخر يطبق 0004 مع RLS. و`verify.sql` لا يفحصها (يغطي الجداول العشرة قبل 0004 فقط).
- **الأثر:** أي حامل لمفتاح Supabase العام (دون مصادقة) يستطيع قراءة **وكتابة** جداول الجرعات ومصفوفة التفاعلات وتوصيات الإرشادات عبر PostgREST لحظة تطبيق الترحيل — أي العبث بالمحتوى السريري المرجعي الذي يقدمه التطبيق كمصادر موثقة. **تخفيف:** `docs/CLINICAL_ENCYCLOPEDIA_DATA_GAPS.md:45` يصرّح بأن 0004 **غير مطبق** — الثغرة كامنة في الملف الملتزَم لا في قاعدة حية (حسب وثائق المستودع)، ويجب إصلاحها قبل أن يطبقها أحد.

**H5 — قاعدة خفض الجرعة الكبدية الشاملة ما زالت موجودة ومعروضة.**
- `clinical-engine.ts:765` (Class B): `"Reduce dose by 25% to 50% for high first-pass clearance drugs…"`؛ `:773` (Class C): `"Significant dose reduction (50% or more); contraindicated for many hepatic drugs…"`. تُعرض حرفيًا في `CalculatorsPanel.tsx:2150` (`{childPughResult.doseRecommendation}`).
- هذا نمط القاعدة الشاملة نفسه الذي يدّعي التدقيق السابق إزالته — أُزيل فقط من `clinical.ts:113` (`applyReferenceDoseFactor` الذي يتطلب عاملًا صريحًا لكل دواء ويرفض عاملًا >1) بينما نص المحرك الشامل باقٍ في الواجهة.
- **الأثر:** خفض عام 25–50% / 50%+ لأي دواء يُصفّى كبديًا — نقص جرعة أو منع زائف. النسب الخاصة بدواء محدد في أماكن أخرى (وارفارين 30–50% في `AlertsPanel.tsx:152–159`؛ ديجوكسين "نصّف الجرعة" في `clinicalReferences.ts:363,373`) محددة بدواء على الأقل، لكنها تحتاج مراجعة متخصص.

**H6 — قوالب SOAP جاهزة قابلة للحفظ لأي مريض، بلا بوابة أدلة موصلة.**
- `DocumentationPanel.tsx:18–90` — `SOAP_TEMPLATES` (3 قوالب: vanco TDM مع "CrCl < 30, AUC24 > 600"، وmeropenem بجرعة كلوية، وACEi→ARNI washout — كل منها بسرد سريري ثابت وتكلفة ثابتة 1450/980/2100 ر.س). `applyTemplate` (`:93`) يملأ النموذج؛ `handleAdd` (`:106`) يحفظ **دون أي استدعاء لبوابة أدلة** — فـ `canFinalizeRecommendation` (`clinical.ts:143`) و`evidenceGate` (`clinical-engine.ts:504`) لا يستدعيهما أي ملف `.tsx`. المرجع الافتراضي `local://ref/chapter/accp-2026-v2-c7` (`:91`) بغض النظر عن المحتوى، وإن غاب الفصل يعود `referenceTitle` إلى السلسلة غير الموثقة `"DiPiro 13th Ed & ACCP 2026 Local DB"` (`:119–123`). والافتراضات تختار مسبقًا المريض `pt-1` والصيدلي `"د. خالد الشورماني"` (`:80,128`).
- **الأثر:** تدخل جاهز بنقرة واحدة (مريض خاطئ، سيناريو CrCl خاطئ) يدخل السجل منسوبًا إلى مصدر لم يُفحص أبدًا. (نص `example.org` المزيف نفسه أُزيل من كود الإنتاج — انظر جدول التحقق — لكن النص الجاهز القابل للحفظ باقٍ.)

**H7 — مطابقة الحساسية في المحرك المستخدم فيها فجوات خطرة؛ والمحرك الأفضل غير مستخدم.**
- `analyzePatientSafety` (`clinical-engine.ts:805+`، المستخدم فعلًا) يستخدم فحوص سلسلة نصية صلبة: حساسية بنسلين تلتقط penicillin/amoxicillin/ampicillin/augmentin + تحذير سيفالوسبورين (ceftriaxone/cefepime/cefazolin)؛ حساسية أسبرين تلتقط aspirin/ibuprofen/ketorolac؛ مورفين مطابق تمامًا فقط.
- **مفقود: لا فرع سلفا إطلاقًا** — مع أن المريض الوهمي pt-1 يحمل حساسية "Sulfa drugs" (`mockData.ts:22`)؛ **piperacillin غير موجود في قائمة البنسلين**، فمريض حساسية بنسلين يُوصف له piperacillin-tazobactam بلا تنبيه؛ وحساسية سيفالوسبورين أو "beta-lactam" نفسها كمدخل غير معالجة.
- بالمقابل `detectDrugRelatedProblems` (`:383`، قائم على الفئة عبر `DRUG_CLASSES` — بنسلين يشمل amoxicillin/piperacillin — و`ALLERGY_ALIASES`) لا يستدعيه أي ملف `.tsx`.
- **الأثر:** تنبيهات حساسية مفقودة؛ ومحركان يختلفان على المريض نفسه.

**H8 — CrCl المخزن يناقض CrCl المحسوب عبر عتبة القرار CrCl < 30.**
- `mockData.ts:60` يخزّن `crcl: 28.5` للمريض pt-1، لكن المحرك يحسب **32.5** للمدخلات نفسها (68 سنة، 78 كغ، 172 سم، ذكر، كرياتينين 2.4) — مؤكد بالتنفيذ. والسرد النصي في كل مكان يستشهد بـ 28.5 (مثال `clinicalReferences.ts:837`).
- CrCl < 30 يقود قرارات: منع metformin، وenoxaparin ‏30 mg، وmeropenem ‏500 mg q12h، وفواصل vanco في `analyzePatientSafety`؛ و28.5 مقابل 32.5 يقلب تلك الفروع.
- **الأثر:** أي قيمة تستخدمها الشاشة تغيّر قرار الجرعة، بلا مصالحة ظاهرة.

**H9 — لا حد خطأ (error boundary) في أي مكان؛ أي عطل عرض يبيّض التطبيق أثناء الجولات.**
- البحث عن `ErrorBoundary|componentDidCatch|getDerivedStateFromError` → **صفر نتيجة** في `src/`. `src/main.tsx:5` يعرض `<App />` بلا حد وبلا `StrictMode`؛ ولا معالج `window.onerror`/`unhandledrejection`.
- **الأثر:** أي رمي في أي لوحة (مثل `CalculatorsPanel` أو `PatientDetailsModal`) يفكك التطبيق كله — بلا واجهة بديلة ولا استرداد سوى إعادة التحميل. ذو صلة بالسلامة في نظام يُستخدم أثناء الجولات.

**H10 — لا تقسيم كود إطلاقًا؛ التطبيق كله حزمة طلاء أول واحدة.**
- `React.lazy` في `src/`: **صفر**. لا استيرادات ديناميكية للمسارات.
- `src/DashboardLayout.tsx:32-46` يستورد statically كل اللوحات الثماني + الحوارات + النوافذ؛ `src/App.tsx:21` يستورد statically `syncAllServerPreindexedBooks` من `fullBookEngine` (2,472 سطرًا)؛ `UsersAdminPanel.tsx:29` يستورد statically `ensureAllCoreBooksPreloadedOffline` من `embeddedBookCompiler`، و`embeddedBookCompiler.ts:10` يستورد statically `fullBookEngine`. لهذا لا يمكن للاستيرادات الديناميكية في `PdfPageCanvasViewer.tsx:122,195` و`pdfOfflineStorageService.ts:280,290,316` أن تقسّم هذه الوحدات أبدًا (مستوردة statically في مواضع أخرى) — وهو ما يؤكده تحذيرا `[INEFFECTIVE_DYNAMIC_IMPORT]` في البناء.
- `clinicalReferences.ts` (2,616 سطرًا) مستورد statically من `DashboardLayout.tsx:47` وCopilotDialog وPatientDetailsModal وDocumentationPanel وGuidelinesPanel وTrainingPanel وUsersAdminPanel و`caseTakingGuide.ts` و`notebookLmEngine.ts` — ويعيد تصدير `./library` (`clinicalReferences.ts:2421`) ساحبًا دراسات الـ 636 KB في `src/lib/library/`.
- **الأثر:** أول طلاء (التبويب الافتراضي `patients`) يحمّل: حالة التطبيق + كل اللوحات + كل النوافذ + المراجع + الدراسات + `mockData.ts` (1,243 سطرًا) + `fullBookEngine` + `notebookLmEngine`. فقط `pdfjs-dist` نفسه كسول فعلًا. ويزيد الطين: `App.tsx:150-180` يشغّل مزامنة مخزن خلفية عند التحميل، وإن كان `verifiedCount < 6` أو DiPiro أقل من 5M حرف يستدعي `syncAllServerPreindexedBooks(undefined, { forceReload: true })` — جلب متعدد MB عند أول تحميل، وأخطاؤه تُبتلع بـ `catch {}` فارغ.

**H11 — شارة "Live AI" في Copilot لا يمكن أن تُظهر خطأ أبدًا (مضللة).**
- `src/components/CopilotDialog.tsx:117` يفترض `liveAiStatus` بقيمة `'connected'`. فحص الصحة (`~133-155`) يلتقط الفشل ثم **يضع `'connected'` دون شرط** (`catch { // Ignore and keep grounded mode active }` … `if (!cancelled) setLiveAiStatus('connected')`).
- **الأثر:** الشارة الخضراء "متصل" (`:331-345`) تظهر حتى عند انتهاء مهلة `/api/copilot/health` أو تعذر الوصول إلى كل نقاط الدردشة الثلاث (منها رابطا Cloud Run مثبّتان، `~227-229`). الرجوع لكل رسالة صادق — الفشل يرجع لتوليف محلي بشارة `Local reference synthesis` — لكن مؤشر الحالة يخبر الطبيب بأن الذكاء الحي يعمل وهو لا يعمل.

**H12 — Android: ‏`allowBackup=true` + نص صريح + شهادات CA يثق بها المستخدم (ادعاء الإصلاح غير متحقق).**
- `android-config/AndroidManifest.xml`: ‏`android:allowBackup="true"` و`android:usesCleartextTraffic="true"` و`android:requestLegacyExternalStorage="true"` و`android:preserveLegacyExternalStorage="true"`.
- `android-config/network_security_config.xml`: `<base-config cleartextTrafficPermitted="true">` مع مراسي ثقة `system` **و`user`** (شهادة MITM مثبتة من المستخدم موثوقة).
- وليس ملفًا مرجعيًا قديمًا: `scripts/configure-android-permissions.mjs` يضم القالب نفسه (`FULL_MANIFEST_TEMPLATE`، ‏`allowBackup="true"`) **ويكتب فوق** `android/app/src/main/AndroidManifest.xml` عند البناء (ويعيد توليد `android-config/` نفسه). وسير APK يشغّله (`build-android-apk.yml` عبر `npm run build` + خطوة `npx cap sync` صريحة). فكل APK مبني من HEAD فيه النسخ الاحتياطي مفعّل والنص الصريح مسموح — وهي المسألة نفسها التي يدّعي AUDIT_REPORT §1 الصف 5 إصلاحها بـ `allowBackup=false`.
- **الأثر:** بيانات المرضى في localStorage/IndexedDB يمكن نسخها احتياطيًا خارج الجهاز (يناقض إصلاح "المسح عند الخروج")؛ والنص الصريح + ثقة CA للمستخدم يتيحان الاعتراض على Wi-Fi المستشفى.
- إضافات في الملف نفسه: `MANAGE_EXTERNAL_STORAGE` (وصول لكل الملفات — إذن مقيّد في Play يتطلب تبريرًا)، و`CHANGE_WIFI_STATE`، و`READ_MEDIA_*`، و`FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_DATA_SYNC`، و`RECEIVE_BOOT_COMPLETED`، و`WAKE_LOCK`. ومسارات FileProvider (`FILE_PATHS_XML`) تكشف `external-path path="."` (جذر التخزين) و`files-path path="."`. الحد الأدنى الكافي: INTERNET + وصول ملفات محدود النطاق.

### متوسطة (Medium)

**M1 — نظاما DDI متوازيان؛ الأفضل تغطية غير مستخدم، والمستخدم أرق.**
- 19 قاعدة على مستوى الفئة في `INTERACTION_RULES` (`clinical-engine.ts:199–360`، و`findInteractions` `:362`) — لا يستدعيها أي ملف `.tsx`. الإنتاج يستخدم `DRUG_INTERACTIONS_DB` ذا الـ14 مدخلًا (`mockData.ts:1046`) عبر `analyzePatientSafety` (`clinical-engine.ts:921`) و`AlertsPanel.tsx:108`.
- محرك الـ19 قاعدة يعيد أيضًا `[]` بصمت للأزواج المجهولة (لا صياغة "غير معروف" في أي مكان من ذلك المسار).
- **الأثر:** التغطية تعتمد على الشاشة التي أنت فيها، ولا مسار يقول "غير موجود في قاعدة البيانات".

**M2 — "Vancomycin AUC/MIC" بلا مدخل MIC.**
- `calculateVancomycinDosing` (`clinical-engine.ts:680`) يأخذ `targetAucMic` (افتراضي 400؛ والواجهة 450) بلا MIC — الرياضيات AUC فقط، وتفترض ضمنًا MIC = 1 mg/L. الدراسة تذكر الافتراض (`clinicalReferences.ts:1464` تقريبًا: "assuming broth microdilution MIC = 1 mg/L") لكن الحاسبة لا تُظهره.
- أيضًا Vd يستخدم الوزن الفعلي (`0.7 * weightKg`) بينما CrCl يستخدم وزن الجرعة — أساس وزن غير متسق — والجرعة تُثبَّت بين 500–2000 mg بلا علامة عند التثبيت. والمخرج ما زال يعرض هدف trough ‏("15–20 mcg/mL") رغم أن الدراسة نفسها تقول إن مراقبة trough وحدها "لم تعد مفضلة".

**M3 — قيم تجريبية مملوءة مسبقًا تنتج مخرجات سريرية بصفر مدخل من المستخدم.**
- `CalculatorsPanel.tsx:85–104`: CrCl/vanco يفترضان رجلًا عمره 68 سنة، 78 كغ، كرياتينين 2.4؛ وChild-Pugh يفترض بيليروبين 2.8/ألبومين 2.9/INR ‏1.6 (Class B عند التحميل). `NewPatientModal.tsx:42` يفترض الجنس `'male'`، وإعداداته الجاهزة تملأ مرضى تجريبيين كاملين.
- **الأثر:** يمكن للمستخدم نسخ جرعة لمريض لم يُدخل أبدًا.

**M4 — "تعديلات" كلوية في `analyzePatientSafety` جرعات ثابتة لا مخصصة للمريض.**
- مثال: vanco ‏"1000 mg IV q24h–q48h" وmeropenem ‏"500 mg IV q12h" وenoxaparin ‏"30 mg SC q24h" (`clinical-engine.ts:885–920`) — بلا وزن ولا مستوى ولا سياق استطباب. والمراجعة الكلوية لا تُطلق إلا للأدوية التي تحمل `renalThreshold` صريحًا (`detectDrugRelatedProblems`، `:440`)؛ ومعظم كائنات `Medication` لا تحمل شيئًا فلا تُطلق أي مراجعة. تحتاج مراجعة متخصص قبل أي اعتماد سريري.

**M5 — مفتاح Firebase web API + معرّف عميل OAuth مثبّتان في المستودع (مستودع عام حسب AUDIT_REPORT §4.1).**
- `firebase-applet-config.json:4` (قيمة `apiKey` بشكل `AIza…` من 39 حرفًا — محجوبة هنا) ونفس البديل المثبّت في `src/lib/googleDrive/googleDriveAuth.ts:21`. الإعداد يُحمَّل بفعالية عبر `import.meta.glob` (`:11-16`) ويتقدم على متغيرات البيئة، فالمفتاح المضمّن هو ما يُشحن. الملف متعقَّب؛ و`.gitignore` يتجاهل `.env*` لا هذا الملف. معرّف المشروع `gen-lang-client-0487905478` ومعرّف عميل OAuth مثبّتان أيضًا (`:20-27,36`).
- **التقييم:** هذا مفتاح Firebase web (معرّف عميل لا سر خادم) — خطره يعتمد على قيود Cloud Console التي ليست في المستودع ولم يمكن التحقق منها. إن كان بلا قيود يتيح استدعاءات Identity Toolkit/Auth ضد المشروع من أي مصدر. ونطاقات Drive المطلوبة قصوى (`googleDriveAuth.ts:40-54`، منها `https://www.googleapis.com/auth/drive` الكامل). معالجة الرمز نفسها جيدة: رمز الوصول في الذاكرة فقط (`:81`، `:535-539` — الخروج يمسحه).
- **الإصلاح:** قيّد المفتاح في Cloud Console (قيود API + referrer)، وأزل البديل المثبّت (متغيرات بيئة فقط)، وتجاهل الملف في git. لا تطبع/دوّر بلا تحقق من القيود أولًا.

**M6 — مفتاح Gemini يُشحن للعميل كـ `VITE_*` (مصالحة بين الوكلاء).**
- `.env.example` يوثّق `VITE_GEMINI_API_KEY` كمسار لبناءات GitHub Pages/APK الثابتة، وكلا السيرين يحقنانه عند البناء (`build-android-apk.yml:49`، `deploy-github-pages.yml:35`). و`server.ts:272,437` يعود إلى `VITE_GEMINI_API_KEY` في الخادم أيضًا، فمفتاح "الخادم" ومفتاح "العميل" القيمة نفسها بالتصميم.
- **لكن:** وكيل الأمن تحقق بأن `VITE_GEMINI_API_KEY` **غير مشار إليه في أي ملف `src/`**، فـ Vite لا يضمّنه في الحزمة (Vite يضمّن فقط المتغيرات المشار إليها)؛ وقيم `.env.example` بطول 19 حرفًا (طول عنصر نائب لا مفتاح `AIza` من 39 حرفًا). ولم يُعثر على URL/مفتاح Supabase مثبّت في أي مكان. ونص GitHubReleaseModal الذي يدعي أن APK "يتصل مباشرة عبر VITE_GEMINI_API_KEY" لا يدعمه الكود — العميل يستدعي `/api/copilot/chat` (الخادم أو رابطي Cloud Run المثبتين).
- **الأثر الحقيقي:** الخطر ليس في الحزمة الحالية بل في التصميم — إن أشار أي كود مستقبلي إلى المتغير فسيُضمَّن المفتاح في الحزمة العامة؛ والمفتاح نفسه يدعم نقاط الخادم غير المصادقة (H3). الحل: مفتاح خادم فقط + وكيل من جهة الخادم، وإزالة توثيق `VITE_` من `.env.example` والسيرين.

**M7 — ‏`.env.example` يفتقد 8 متغيرات بيئة يقرؤها الكود فعلًا.**
- الكود يقرأ (بحث عبر `server.ts` و`src/` و`vite.config.ts` و`scripts/`): ‏`GEMINI_API_KEY` و`VITE_GEMINI_API_KEY` و`APP_URL` (موثقة)، **وغير الموثقة**: ‏`VITE_SUPABASE_URL` و`VITE_SUPABASE_ANON_KEY` (`src/lib/supabase/client.ts:3-9`)، و`VITE_FIREBASE_API_KEY` و`VITE_FIREBASE_AUTH_DOMAIN` و`VITE_FIREBASE_APP_ID` و`VITE_FIREBASE_MESSAGING_SENDER_ID` و`VITE_FIREBASE_PROJECT_ID` و`VITE_FIREBASE_STORAGE_BUCKET` (`src/lib/googleDrive/googleDriveAuth.ts:18-26`)، والأسماء القديمة `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (عبر الاختبارات + `supabase/README.md`). و`PORT` و`NODE_ENV` و`GITHUB_PAGES` و`DISABLE_HMR` و`VITEST` تُقرأ أيضًا لكنها تشغيلية لا أسرار.
- **الأثر:** ناشر جديد يتبع `.env.example` يحصل على بناء بلا Supabase وبلا Firebase وبلا خطأ — فعميل supabase يصير `null` (`client.ts:11-17`) والتطبيق يعمل محليًا بصمت. وأيضًا `googleDriveAuth.ts:23-26` يعود لمشروع Firebase مثبّت (`gen-lang-client-0487905478.firebaseapp.com` / `.firebasestorage.app`) عند غياب البيئة، فبناء غير مهيأ يصادق بصمت ضد مشروع AI Studio الأصلي.

**M8 — محلل المصالحة يسقط/يُسيء التحليل بصمت — كامن حاليًا (كود ميت).**
- `parseMedicationList` (`clinical-engine.ts:555`) و`reconcileMedications` (`:590`) بلا مستدعٍ في الإنتاج (`ReconciliationPanel.tsx` لا يستورد أيًا منهما؛ يعرض بيانات `ReconciliationDiscrepancy` الوهمية المخزنة). السلوك المنفَّذ: `"insulin 10 units daily"` → الجرعة تُسقط (`doseMg` غير معرّف — لا `units`/`IU`/`tablets` في نمط الجرعة)؛ `"vitamin D3 1000 IU daily"` → الاسم يُقتص إلى **"vitamin D"** والجرعة تُسقط؛ وقوائم مفصولة بفواصل في سطر واحد تصبح دواءً واحدًا؛ و`reconcileMedications` يطابق بالاسم المطبَّع تمامًا فقط، فـ "amoxicillin" المنزلي مقابل "amoxicillin-clavulanate" في المستشفى = محذوف + جديد لا مستمر؛ ومدخلات منزلية مكررة تنهار في `Map` (الأخير يفوز بصمت)؛ و`doseChanged`/`frequencyChanged` خطأ متى غاب الحقل في أي طرف.
- **الأثر:** يُسجَّل الآن حتى لا يُوصَل كما هو لاحقًا.

**M9 — تحليل السلامة يُعاد تشغيله لكل بطاقة مريض مع كل ضغطة مفتاح.**
- `src/components/workspace/PatientCard.tsx:34-35` يشغّل `calculateCrCl(...)` و`analyzePatientSafety(patient)` **مع كل عرض**، بلا memo، و`PatientCard` تصدير دالة عادي (بلا `memo`). و`DashboardLayout.tsx` فيه **صفر** `useMemo`: و`filteredPatients` (فلتر مضمّن، ~السطر 216) وعدّادات شارات الحالة الخمسة (5× `patients.filter(...)` لكل عرض) تُعاد مع كل عرض — بما فيها كل ضغطة في صندوق البحث الذي يعيد عرض كل البطاقات الظاهرة.
- **الأثر:** رخيص مع 24 مريضًا، لكنه النمط نفسه الذي يتدهور مع قائمة جناح حقيقية، و`analyzePatientSafety` هو حساب السلامة السريرية.

**M10 — قوائم كبيرة بلا افتراضية (virtualization).**
- `src/components/workspace/ClinicalLibraryViewer.tsx:447` (نتائج البحث) و`:490` (`filteredChapters.map`) تعرضان قائمة الفصول كاملة بلا افتراضية؛ ولا مكتبة افتراضية في `package.json`. البحث/الفلترة memo بشكل صحيح (`:144`، `:153`) فالتكلفة حجم DOM لا إعادة حساب. والنمط نفسه في شبكة المرضى (`DashboardLayout.tsx`، و`filteredPatients.map`) — مقبول بالأحجام الحالية بلا حارس مع نمو القوائم.

**M11 — سباق عرض PDF عند قلب الصفحات بسرعة.**
- `src/components/workspace/PdfPageCanvasViewer.tsx:99-189` يحرس `setState` بـ `isCancelled`، لكن مهمة `page.render(...).promise` لا تُلغى أبدًا عند إزالة التحميل/تغيير الصفحة — فيمكن لعرض قديم أن يرسم على canvas المعاد استخدامه بعد قلب المستخدم الصفحة. تجربة الخطأ نفسها جيدة: `errorMsg` يظهر في صندوق كهرماني (`:254-256`) والعارض يعود لنص الصفحة المفهرس؛ ومصدر العامل يعود لرابط unpkg CDN (`:128-131`) الذي يفشل دون اتصال ثم يُظهر الخطأ.

**M12 — وضع داكن داخل التطبيق نصف معطّل (واجهة مختلطة فاتح/داكن).**
- `DashboardLayout.tsx:205-210` يبدّل فئة `.dark` على `<html>`، و`src/index.css:36-54` يقلب متغيرات `clinical-*` تحت `.dark`. لكن **لا يوجد `@custom-variant dark` في أي مكان** في `src/index.css`، ففي Tailwind v4 يتبع متغير `dark:` (المستخدم **2,099 مرة**، معظمها لوحات `slate-*` خام) **نظام التشغيل `prefers-color-scheme` فقط** ويتجاهل المبدّل.
- **الأثر** مع نظام فاتح + داكن داخل التطبيق: أسطح الرموز تصير داكنة بينما واجهة slate (النوافذ والحاسبات ورقائق الأجنحة والجداول) تبقى فاتحة. أزواج مختلطة محسوبة: عنوان التطبيق كحلي `#173b57` على سطح رمزي داكن `#17242e` = **1.35:1** (`GlobalHeader.tsx:45` يستخدم `text-clinical-navy dark:text-clinical-text` والنصف `dark:` لا يعمل أبدًا)؛ وتسميات slate-700 ‏`#334155` على `#17242e` = **1.53:1**. ولا الوضع الداكن ولا اللغة محفوظان (`useState` فقط، `DashboardLayout.tsx:88-89`) — إعادة التحميل تعيد إلى العربية/الفاتح.

**M13 — النوافذ بلا دلالات حوار ولا فخ تركيز ولا Escape ولا استعادة تركيز.**
- `NewPatientModal.tsx:493` و`PatientDetailsModal.tsx:279` و`CopilotDialog.tsx:312` و`ReconciliationPanel.tsx:121` (ورقة إضافة اختلاف) و`GitHubReleaseModal.tsx` و`AndroidPermissionsModal.tsx` و`GoogleDriveBookSyncModal.tsx` كلها divs عادية `fixed inset-0`: **صفر** ظهور لـ `role="dialog"` أو `aria-modal` أو `aria-labelledby` أو معالجة Escape أو إدارة تركيز في أي نافذة (موثق بالبحث). ولا إغلاق بالنقر على الخلفية أيضًا — فقط أزرار X التي نفسها **بلا `aria-label`** (`NewPatientModal.tsx:548`، `PatientDetailsModal.tsx:321`، `CopilotDialog.tsx:372`؛ ومسح محادثة Copilot له `title` فقط، `:366`).
- **الأثر:** مستخدمو لوحة المفاتيح وقارئات الشاشة لا يسمعون إعلان حوار ويمكنهم التنقل خلف الغطاء. والدرجان يفعلانها صحيحًا ويثبتان وجود النمط في المستودع: `MobileNavigationDrawer.tsx:59-84` و`ClinicalTopicSidebar.tsx:65-92` (Escape + فخ Tab + استعادة تركيز). النوافذ فقط لا تستخدمه.

**M14 — أهداف لمس دون 44px في سير العمل الأساسي.**
- حبوب فلتر الحالة `px-2.5 py-1` بنص 11px (~28px ارتفاعًا، `DashboardLayout.tsx:416-437`)؛ ورقائق الأجنحة `min-h-[38px]` (19 ظهورًا، `DashboardLayout.tsx:375`)؛ وأزرار `min-h-10` (40px) ‏31 مرة، و`min-h-9` (36px) ‏13 مرة (منها تبويبات المصالحة، `ReconciliationPanel.tsx:70`)، و`min-h-[40px]` ‏16 مرة. وأداة `.touch-target` ‏44px موجودة (`src/index.css:175-178`) لكنها مستخدمة **صفر مرة**. أزرار التنقل السفلي سليمة (صف 64px، `MobileBottomNavigation.tsx:34`) لكن تسمياتها 10px.

**M15 — لا مؤشر دون اتصال / بيانات قديمة في الواجهة الرئيسية.**
- لا توجد سلسلة "أنت دون اتصال" في أي مكان في `src`. وسلسلة i18n ‏`syncStatus: 'Online • Synced'` (`src/lib/i18n.ts`) **غير معروضة أبدًا**. والإشارة الحية الوحيدة شارة عدد معلّق على زر طابور المزامنة في الترويسة (`DashboardLayout.tsx:299`) — وذلك الزر داخل أبناء `GlobalHeader` المغلّفة بـ `hidden md:flex` فهو **مخفي على الهواتف**. ومستمعو `navigator.onLine` موجودون فقط داخل `GoogleDriveBookSyncModal.tsx:190` و`useCloudPatients.ts:219`.
- **الأثر:** مستخدم في منطقة Wi-Fi ميتة في الجناح لا يتلقى أي إشارة بأن البيانات في الطابور أو قديمة.

**M16 — توحيد مساحة العمل نصف منجز (المرحلة الحالية).**
- `PatientWorkspaceHeader` + `ClinicalEmptyState` مستخدمان **فقط في تبويب المرضى** (`DashboardLayout.tsx:361,449`). وكل تبويب آخر نمى مكوّن ترويسة خاصًا به (`Alert/Calculator/Intervention/Library/Training/AdminWorkspaceHeader`، كل منها مستخدم مرة واحدة)، وشاشتان تكسران النمط: `ReconciliationPanel.tsx:56,70` يستخدم ترويسات `ClinicalPanel` مضمّنة بلا مكوّن ترويسة مخصص، و`GuidelinesPanel.tsx:494-506` يستخدم لافتة تدرج زمردي مخصصة بدل `ClinicalPanel` إطلاقًا. والحالات الفارغة غير متسقة أيضًا: `ClinicalEmptyState` فقط في المرضى + الموسوعة؛ و`AlertsPanel.tsx:350` و`DocumentationPanel.tsx:369` و`ReconciliationPanel.tsx:75` تستخدم divs/نصًا عاديًا. و`PatientCard.tsx:38` موحّد على `ClinicalPanel` فعلًا — لكن `TODO.md` ما زال يسرد توحيد البطاقة كغير منجَز (TODO قديم). وتسلسل العناوين ينجرف أيضًا: `GlobalHeader.tsx:45` يعرض `<h1>` في كل شاشة، بينما `ClinicalLibraryViewer.tsx:950` و`ClinicalTopicEncyclopediaView.tsx:355` يضيفان `<h1>` خاصًا بهما.

**M17 — RTL/LTR مختلط الاتجاه لا منطقي.**
- صفر متغيرات `rtl:`/`ltr:`. أدوات فيزيائية: `mr-` ‏7 و`pl-` ‏7 و`pr-` ‏9 و`text-left/right` ‏14 وتحديد `left-/right-` ‏12 — مقابل منطقية `ms-/me-/ps-/pe-` ‏13–16 فقط. الجداول تثبّت محاذاة فيزيائية (`DashboardLayout.tsx:750` و`GuidelinesPanel.tsx:1459,1773` ‏`text-right`؛ و`ClinicalLibraryViewer.tsx:1032` و`PdfPageCanvasViewer.tsx:334` ‏`text-left`)، فالوضع الإنجليزي/LTR يرث جداول يمينية المحاذاة. وأيقونة البحث `absolute right-3` مع `pl-3 pr-9` (`DashboardLayout.tsx:389-394`) — تبدو صحيحة في RTL فقط بمصادفة كونها يمينًا فيزيائيًا. و`dir="ltr"` يظهر 260 مرة مقابل `dir="rtl"` مرة واحدة — لكن ذلك في الغالب عزل صحيح لأسماء لاتينية/أدوية وأرقام وكود لا خطأ.

**M18 — بوابة الأدلة موجودة لكنها غير مفروضة؛ لا شيء يمنع إنهاء توصية عالية الخطورة غير موثقة.**
- `src/lib/clinical.ts:141-165` — `canFinalizeRecommendation` (يتطلب مصدرًا قابلًا للتتبع + مستوى أدلة، أو إقرارًا صريحًا بـ "أدلة غير كافية"؛ وعالي الخطورة يتطلب `originalSourceVerified`). و`src/lib/clinical-engine.ts:507-510` — غلاف `evidenceGate`. **صفر مستدعين في الإنتاج**: البحث يُظهر أن `canFinalizeRecommendation` و`evidenceGate` مشار إليهما فقط في `clinical.test.ts` / `clinical-engine.test.ts`. ومسارات حفظ التدخل (`src/hooks/useCloudClinicalRecords.ts:95,140,212`) تستدعي المستودعات مباشرة بلا بوابة. و`source_verified` لا يكتبه أي كود عميل أبدًا (يُقرأ فقط في `supervisionRepository.ts:82`).
- **الأثر:** يمكن للطبيب حفظ/إكمال توصية عالية الخطورة بلا مصدر إطلاقًا؛ ولا شيء في التطبيق يختم أو يفرض "موثّق". ومنطق التحقق نفسه سليم (`isValidEvidenceReference`، `clinical.ts:168-196`، يرفض `example.org`/`example.com`/`localhost` ومخططات `javascript:`/`data:`، ويتطلب مضيفًا حقيقيًا أو URI ‏`local://ref/`) — لكنه غير موصَّل.
- **ملاحظة سلامة مرتبطة:** جدول DDI الأولي في `src/lib/mockData.ts:1046-1073` يسمّي مدخلات مكتوبة يدويًا بـ `stockleyRating: 'Severe — … (Stockley's Sec. 1.1)'` و`referenceSource: "Stockley's Drug Interactions (Drive ID: …)"`، ويقدمها `server.ts` كـ "MATCHED STOCKLEY'S DRUG INTERACTIONS MONOGRAPHS" — بينما `src/lib/clinical-engine.ts:5-9` يقول إن الجداول مجموعة تعليمية أولية صغيرة **ليست بديلًا عن قاعدة بيانات تفاعلات مرخّصة**. وادعاءا السلطة متناقضان؛ ودقة المدخلات الأولية مقابل نص Stockley's الفعلي غير موثقة، ولا مكوّن واجهة يُظهر إخلاء "تعليمي أولي" (البحث عن `educational` في `src/components`: لا شيء). عامل جدول DDI/الدراسات كمحتوى تعليمي أولي لا قاعدة مرخّصة أينما كان ذلك مهمًا.
- **ثغرة تصميم في الدالة المصلحة نفسها:** `canFinalizeRecommendation` (`clinical.ts:143–155`): عالي الخطورة + *أدلة غير كافية مُقَر بها* + بلا مصدر → يعيد `true`. هذا مقصود حسب التعليق، لكنه يعني أن توصية عالية الخطورة يمكن إنهاؤها بأدلة معدومة صراحةً. وهو موضع نقاش حتى تُوصَّل البوابة (انظر H6).

**M19 — قفل مزدوج، منجرف، بلا مدير معياري.**
- `bun.lock` (229 KB، lockfileVersion 1) و`package-lock.json` (258 KB، lockfileVersion 3، ‏803 حزمة) ملتزمان؛ و`package.json` **بلا حقل `packageManager`**. فحص انجراف: vite ‏`8.3.5` (bun) مقابل `8.3.8` (npm)؛ و`@supabase/supabase-js` ‏`2.118.0` مقابل `2.119.0`؛ وfirebase ‏`13.1.0` مقابل `13.3.0`؛ وexpress ‏`4.22.3` وreact ‏`19.3.1` متفقان. وكلا القفلين أُضيفا في HEAD (`209d677`، "Merge PR #6: lock dependencies").
- وكلا سيري CI يشغّلان `npm install --legacy-peer-deps` **لا `npm ci`** — فحتى قفل npm لا يُحترم بدقة في CI. و`AUDIT_REPORT.md §5` ما زال يطلب من المستخدم تشغيل `pnpm remove …` / `pnpm install` مع أنه لا يوجد `pnpm-lock.yaml` في المستودع.
- **الأثر:** "التثبيت القابل لإعادة الإنتاج" ليس قابلًا لإعادة الإنتاج فعلًا — أي قفل يفوز يعتمد على من يشغّل ماذا؛ وقابلية `npm ci` لإعادة الإنتاج من `package-lock.json` محتملة لكنها غير مثبتة.

**M20 — CI: YAML صالح، لكن وسوم عائمة، وAPK تصحيح فقط، وفشل مبتلَع.**
- كلا السيرين يُحلَّلان كـ YAML صالح (موثق بـ `yaml.safe_load`). **لا `secrets.*` في أي شرط `if:`** — ولا توجد شروط `if:` إطلاقًا. وكل الاستخدامات الثمانية `uses:` وسوم رئيسية عائمة (`actions/checkout@v4` و`actions/setup-node@v4` و`actions/setup-java@v4` و`actions/upload-artifact@v4` و`peaceiris/actions-gh-pages@v4`) — لا شيء مثبّت على SHA.
- `build-android-apk.yml`: يُطلق عند الدفع إلى `main`/`master` والوسوم `v*` و`workflow_dispatch`. يعيد توليد مشروع Android في كل تشغيل (`rm -rf android; npx cap add android; npx cap sync`)، ويبني **تصحيحًا فقط** (`./gradlew assembleDebug`) — **لا توجد خطوات توقيع إصدار/keystore في أي مكان في المستودع أو السير**، فـ APK "الإصدار" موقَّع بمفتاح التصحيح. وينشر إلى وسم مثبّت `v2.6.0-latest` مع `|| true` الذي يبتلع فشل الرفع/الإنشاء (عدم نشر صامت). والاحتفاظ برفع القطع الأثرية يوم واحد.
- `deploy-github-pages.yml`: يُطلق عند الدفع إلى `main`/`master` و`workflow_dispatch`. ينشر `./dist` عبر `peaceiris/actions-gh-pages@v4` (`force_orphan: true`) إلى فرع `gh-pages`، ثم يفعّل Pages عبر API. والرجوع لـ SPA معالَج (`cp dist/index.html dist/404.html`، و`touch dist/.nojekyll`). والأساس نسبي (`'./'` عند `GITHUB_PAGES=true`، و`vite.config.ts:10`) — صحيح لرابط Pages الخاص بالمشروع `khaledalshormani357-ctrl.github.io/clinpharm-hospitalKh/`.
- **الأثر:** خطر سلسلة توريد من إجراءات غير مثبّتة؛ وAPK المشحون موقَّع تصحيحًا (غير قابل للنشر في Play ولا يمكن للمستخدمين التحقق من مصدره)؛ وفشل رفع إصدار غير مرئي.

### منخفضة (Low)

**L1 — ملفات ضخمة / منطق مكرر.**
- `CalculatorsPanel.tsx` (2,350 سطرًا): مكوّن واحد مصدَّر، ~105 إعلانًا، وعشرات `useState` (الأسطر 64–117+)، وبلا مكوّنات فرعية. **معاملات مريض مكررة**: مدخلات CrCl ‏`crclAge/crclWeight/crclScr` (الأسطر 85–89، الافتراضات 68/78/2.4) مكررة كـ `vancoAge/vancoWeight/vancoScr` (الأسطر 92–96، الافتراضات نفسها) — فيمكن لحاسبة الفانكومايسين أن تختلف عن حاسبة CrCl للمريض نفسه لأنهما تحملان نسختين منفصلتين.
- `clinicalReferences.ts` (2,616 سطرًا): بيانات ثابتة (`PRIMARY_CLINICAL_REFERENCES` الأسطر 133–317، و`ACCP_2026_CHAPTERS` الأسطر 318–1700) مختلطة بمنطق؛ وفصل البيانات يتيح التحميل الكسول.
- وأيضًا ضخمة: `NewPatientModal.tsx` ‏2,079 و`PatientDetailsModal.tsx` ‏1,640 و`GuidelinesPanel.tsx` ‏1,853 و`DashboardLayout.tsx` ‏1,150 و`fullBookEngine.ts` ‏2,472 والنماذج الأولية للرسم المعرفي ‏2,151 + ‏2,074 سطرًا.

**L2 — كود ميت في مسار المزامنة/المصادقة.**
- `src/hooks/useCloudPatients.ts` و`src/hooks/useCloudClinicalRecords.ts` **صفر مستهلكين**؛ و`src/components/SupabaseAuthPanel.tsx` مصدَّر لكن **غير معروض أبدًا**؛ و`ClinicalTopicEncyclopediaView` و`GoogleDriveBookSyncModal` بلا مستوردين. **الأثر:** حالة خطأ المزامنة السحابية (`useCloudPatients.ts` يضع `syncState='failed'` + ‏`error`) لا يمكن أن تصل للمستخدم أبدًا — ففشل استدعاء Supabase غير مرئي في الواجهة. وقائمة المرضى الحية localStorage فقط (`App.tsx:161-236`).
- كتل `catch {}` صامتة: `App.tsx:223,229,235` (حفظ localStorage — حميد) و`App.tsx:173` (مزامنة مخزن خلفية) و`App.tsx:145` (تحديث SW) و`CopilotDialog.tsx:148,250,286` (حلقة نقاط النهاية `catch { continue }` بالتصميم لكنها تتخلص من السبب) و`useCloudPatients.ts:25` و`syncQueue.ts:17,27,37` (رجوع localStorage→ذاكرة — حميد).

**L3 — طابور المزامنة: مصلح في الكود مع بقايا اثنتين.**
- `src/lib/supabase/syncQueue.ts` — دمج حسب `table + entityId` (إنشاء+تحديث→إنشاء، إنشاء+حذف→إلغاء)، و`MAX_SYNC_ATTEMPTS = 5`، والعناصر المستنفدة تبقى ظاهرة لا تُسقط، و`flush()` يتخطى المستنفدة، والتعارضات تُسجل في `clinpharm-sync-conflicts`، و`archiveAndClear`/`restoreArchive` عند تسجيل الخروج/الدخول. والمستودعات تستخدم `.upsert(payload, { onConflict: "id" })` (`patientRepository.ts:36`، `clinicalRepository.ts:58,120,165`) بمعرفات UUID مولدة من العميل — فإنشاء نجح في الخادم وفقد رده يُعاد بمحاولة idempotent.
- **البقايا:** (أ) حل التعارض آخر كتابة تفوز حسب الطابع الزمني عند غياب الإصدارات (`resolveConflictDetailed`، نافذة انحراف ساعة 2 ثانية) — فقد يفقد تعديل متزامن محتوى النسخة الأقدم بصمت عند عدم وسمه كتعارض؛ (ب) الحمولات غير المزامنة المؤرشفة تبقى في `localStorage` بعد الخروج تحت اسم بمفتاح `userId` (انظر H2).

**L4 — تباين: حساب CrCl في الواجهة أقل صرامة من المدقَّق.**
- `src/lib/clinical.ts:23-35` (الدالة المدققة) تتطلب `sex` وترفض العمر <18/>120 والوزن >400 كغ والكرياتينين >30 — موثَّقة. لكن التنفيذ الذي تستدعيه الواجهة فعلًا `src/lib/clinical-engine.ts:660-676` يأخذ `gender: "male"|"female"` (مطلوب — جيد) لكنه يعيد `crcl: 0` عند `serumCr <= 0` و**بلا** حدود عمر/وزن. والنماذج تملأ مسبقًا قيمًا تجريبية (`NewPatientModal.tsx:41-44`: عمر 64، ذكر، 84 كغ، عناية مركزة) يمكن إرسالها كما هي. وليس خطأ "الافتراضي أنثى / عمر 67" الأصلي (اختفى — المستدعون يمررون قيم نماذج حقيقية)، لكن مسار الكود الحي هو المدقق الأضعف.

**L5 — تباين: RLS للجداول قبل 0004 مغطاة صحيحًا *في نص SQL*.**
- `supabase/schema.sql:91-97,208,300,319,502-507` — ‏`ENABLE ROW LEVEL SECURITY` على كل الجداول الـ16 (profiles وclinical_* وguidelines وsync_queue وsupervision_links وsupervisor_feedback وaudit_log وbooks*). وكل جدول فيه سياسة ≥1 (بإحصاء جمل `create policy`)؛ وفهارس FK موجودة (`schema.sql:86-89,192-194,299,493-500`)؛ و`audit_log` موجود (`schema.sql:311`) مع دالة مشغّل `log_row_change()` مطبقة على الجداول بحلقة (`schema.sql:326-336`)؛ و`anon` مرفوع عن كل الجداول السريرية والكتب (`schema.sql:189,209,301,320,509`).
- إصلاح التصعيد موجود في SQL: مشغّل `prevent_role_self_escalation()` (`schema.sql:137-148`) + سياسة INSERT تتطلب `role = 'clinical_pharmacist'` (`schema.sql:150-152`). ولاحظ أن سياسة UPDATE (`schema.sql:104-105`) ما زالت تسمح للمستخدم *بمحاولة* تغيير دور — والمشغّل وحده هو ما يوقفه، فالإصلاح يعتمد كليًا على وجود المشغّل في قاعدة البيانات الحية.
- **لكن الفقرة كلها طموح حتى تُطبَّق** — انظر H4 و"ما لم يمكن التحقق منه".

**L6 — تباين: الخطوط CDN فقط؛ وادعاء PWA دون اتصال لا يغطي الإطلاق الأول.**
- `index.html:22-24` يحمّل Cairo ‏400–900 وInter ‏400–700 وJetBrains Mono عبر Google Fonts مع `display=swap`؛ ولا ملفات خطوط مستضافة ذاتيًا. و`vite.config.ts` يخزّنها Workbox ‏`CacheFirst` (سنة) فقط *بعد* أول جلب — فإطلاق أول دون اتصال يعود إلى Tahoma/system-ui. وبشكل منفصل، **JetBrains Mono يُجلب لكنه لا يُطبَّق أبدًا**: لا `--font-mono` في `src/index.css`، فكل استخدامات `font-mono` الـ301 تحصل على حزمة ui-monospace الافتراضية لـ Tailwind.

**L7 — تباين: التسميات موجودة لكنها غير مرتبطة برمجيًا أبدًا.**
- 203 عناصر `<label>` و**صفر `htmlFor`** في المستودع كله؛ والارتباط يعتمد على التغليف حيثما وُجد (غير موثق لكل نموذج). والحاسبات (`CalculatorsPanel.tsx:530+`) ونماذج SOAP (`DocumentationPanel.tsx:222+`) تُظهر تسميات مرئية، فالفجوة ارتباط قارئ الشاشة لا المرئي. ومدخل بحث المرضى **عنصر نائب فقط** بلا تسمية/`aria-label` (`DashboardLayout.tsx:389-396`).

**L8 — تباين: نص صغير في كل مكان.**
- 446 ظهورًا لـ `text-[10px]`/`text-[11px]`: تسميات التنقل السفلي 10px وتسميات المقاييس 11px (`PatientWorkspaceHeader.tsx`) ورقائق العد 10px. مقروء على سطح المكتب، وهامشي للعربية بأحجام الهاتف.

**L9 — تباين: معالجة منطقة الأمان غير مكتملة.**
- `pb-safe` (`src/index.css:171-173`) مستخدم في التنقل السفلي والرئيسي (`ClinicalAppShell.tsx:28` يستخدم `env(safe-area-inset-bottom)`) وتذييلي نافذتين — لكن وسم viewport **بلا `viewport-fit=cover`** (`index.html:5`) فعلى iOS/Capacitor يمكن أن تكون الهوامش صفرًا؛ والترويسة اللاصقة بلا حشوة منطقة أمان علوية (خطر تداخل الشق/شريط الحالة).

**L10 — تباين: أصناف حركة ميتة.**
- `animate-in fade-in` (7 مرات، مثال `NewPatientModal.tsx:493`) بلا تبعية `tw-animate-css` وبلا إطارات مفتاحية في `src/index.css` — بلا أثر؛ وفتح النوافذ بلا انتقال.

**L11 — تباين: تجربة تثبيت PWA مدفونة.**
- البيان والأيقونات وعامل خدمة `VitePWA` (`vite.config.ts`، ‏`registerType: autoUpdate`) موجودة، و`src/lib/usePWAInstall.ts` يعالج `beforeinstallprompt` — لكنه مستهلَك **فقط داخل `GitHubReleaseModal.tsx:39,252`** التي يُوصل إليها عبر زر ترويسة مخفي على الجوال (`hidden md:flex`، و`GlobalHeader.tsx`) أو الدرج. ولا مطالبة تثبيت مضمّنة عند أول تشغيل.

**L12 — تباين: الحركة المخففة محترمة عمومًا.**
- كتلة `prefers-reduced-motion` في `src/index.css` تصفّر المدد/التكرارات و`scroll-behavior`؛ وتغطي نقطة `animate-ping` الحرجة. وحزمة `motion` مثبّتة لكنها غير مستخدمة في `src`.

**L13 — تباين: أسس وصول جيدة.**
- رابط تخطٍّ + ‏`main#main-content tabIndex={-1}` (`ClinicalAppShell.tsx:22,28`)؛ ومخطط `:focus-visible` عمومي (`src/index.css`)؛ و`focus-visible:ring-2` على أزرار الترويسة/التنقل؛ و`aria-current="page"` على التنقل السفلي؛ و`ClinicalPanel.tsx` يربط `aria-labelledby` بعنوانه؛ ومخطط `.field:focus` (`src/index.css`).

---

## التحقق من ادعاءات التدقيق السابق (AUDIT_REPORT.md 2026-10-09)

الادعاء "مُصلح" في ذلك التقرير يعني أنه وُجد في الكود — لا أنه مطبَّق في الإنتاج أو على قاعدة البيانات الحية. والنمط المتكرر: الإصلاح موجود في وحدة جديدة صحيحة لا يستدعيها الإنتاج.

| # | ادعاء AUDIT_REPORT | الحكم على HEAD | الدليل |
|---|---|---|---|
| 1 | تصعيد الدور عبر سياسة UPDATE في profiles — مُصلح (مشغّل + سياسة INSERT) | **موثَّق في نص SQL فقط** | المشغّل `profiles_prevent_role_escalation` + فحص INSERT ‏`role = 'clinical_pharmacist'` موجودان (`schema.sql:137-152`؛ `migrations/0002:8-22`). لا كود عميل يكتب `profiles.role`. **غير موثَّق كتطبيق حي** (لا وصول لـ Supabase). وسياسة UPDATE ما زالت تسمح بالمحاولة — والمشغّل وحده يوقفها. |
| 2 | مولد SOAP يحفظ نصًا ثابتًا + مصدر example.org مزيف — مُصلح | **المصدر المزيف: موثَّق زواله**؛ **النص الثابت: ما زال موجودًا** | ‏`buildSoapNote` (`clinical-engine.ts:537-549`) يبني من مدخل المستخدم فقط ويصدر "Evidence: Insufficient evidence / source not available" بلا مصدر؛ و`isValidEvidenceReference` يرفض المضيفات النائبة. لكن قوالب `SOAP_TEMPLATES` الجاهزة في `DocumentationPanel.tsx:18–90` قابلة للحفظ (H6). |
| 3 | قاعدة خفض 50%/75% الكلوية/الكبدية الشاملة — أُزيلت | **موثَّق كقاعدة في الوحدة المتحققة؛ ما زالت معروضة في الإنتاج** | القاعدة العامة غائبة من `clinical.ts:110` (عامل صريح لكل دواء). لكن نص Child-Pugh الشامل في المحرك (`clinical-engine.ts:765,773`) معروض في `CalculatorsPanel.tsx:2150` (H5). |
| 4 | ‏`calculateCrCl` يفترض أنثى؛ بلا تحقق — مُصلح | **موثَّق في `clinical.ts`؛ جزئي في مسار الواجهة** | الافتراضي الأنثى اختفى؛ و`clinical.ts:23` إلزامي الجنس ومتحقق. لكن دالة الواجهة الفعلية (`clinical-engine.ts:660-676`) بلا حدود عمر/وزن (L4)، والنسخة المتحققة كود ميت. |
| 5 | بيانات المرضى تبقى في localStorage بعد الخروج + ‏`allowBackup=false` — مُصلح | **غير متحقق — ما زال موجودًا (النصفان)** | قائمة المسح تفتقد مفاتيح `_v2` والأرشيفات ومفاتيح المستخدم (H2)؛ و`allowBackup="true"` في البيان **وفي سكربت البناء الذي يعيد توليده** (H12). |
| 6 | زر Complete المعطّل — مُصلح | **غير متحقق** | لا معالج ولا زر "Complete" في `src` عند HEAD (البحث عن `complete` يجد فقط حالات `verified_complete` ونصوصًا). والتاريخ أحادي الالتزام فلا يمكن فحص الحالة قبل الإصلاح. |
| 7 | خطأ منطق بوابة الأدلة — مُصلح | **المنطق موثَّق؛ التنفيذ غير متحقق** | `canFinalizeRecommendation` (`clinical.ts:143`) لم يعد فيه الحشو المنطقي؛ لكن لا مستدعين في الإنتاج (M18). وثغرة تصميم باقية: عالي الخطورة + أدلة غير كافية مُقَر بها + بلا مصدر → ‏`true`. |
| 8 | قائمة مرضى قديمة في useMemo — مُصلح | **موثَّق مع تحفظ** | memo في `useCloudPatients.ts:279-288` بتبعيات كاملة؛ والمسار الحي في `DashboardLayout.tsx` يستخدم فلترًا مضمّنًا (لا memo ليقدم) ويعيد حل المريض المختار بـ `patients.find(...)` كل عرض. والتحفظ: الخطاف كود ميت — الإصلاح في مسار لا تستخدمه الواجهة. |
| 9 | حقن PostgREST في بحث الإرشادات — مُصلح | **موثَّق** | ‏`sanitizeSearchTerm` (`search.ts:6`) يجرّد `,()"'`\%_*:``، مستخدم في `clinicalRepository.ts:203`، ومختبَر في `supabase-local.test.ts:55-57`. |
| 10 | سير عمل Actions غير صالح (`secrets` في `if:`) — مُصلح | **موثَّق (كود)** | كلا السيرين YAML صالح؛ صفر شروط `if:` والأسرار فقط في `env:`/`with:`. والبقايا: وسوم `@v4` عائمة بلا تثبيت SHA (M20). |
| 11 | اختبارات الشبكة تفشل بلا أسرار / رابط مشروع مثبّت — مُصلح (تتخطى بلا env) | **موثَّق** | ‏`src/lib/supabase-config.test.ts:5-8` — ‏`describe.skipIf(!url \|\| !anonKey)`، والجلب الحي فقط عند وجود env. و`googleDriveAuth.test.ts:26-35` يشغّل خادمًا محليًا على `127.0.0.1` بمنفذ مؤقت — بلا شبكة خارجية. والرابط المثبّت `khaledalshormani357-ctrl.github.io/clinpharm-hospitalKh` باقٍ (`googleDriveAuth.test.ts:109`) لكن كمدخل اختبار لـ `validateBridgeCallerOrigin` لا استدعاء حي. |
| 12 | طابور المزامنة يسقط تعديلات لاحقة / إعادة لا نهائية / إنشاء غير idempotent — مُصلح (دمج، 5 محاولات، upsert) | **موثَّق (ثابت)** | ‏`MAX_SYNC_ATTEMPTS = 5` (`syncQueue.ts:7-8`)؛ وقواعد دمج موثقة ومنفذة (`:177-181`)؛ والعناصر المستنفدة تبقى ظاهرة لا تُعاد (`:384-387`)؛ والكتابة عبر `.upsert(..., { onConflict: "id" })` (`clinicalRepository.ts:58,120,165`، `patientRepository.ts:36`). والسلوك التشغيلي غير منفَّذ (البوابات). والبقايا في L3. |
| 13 | إرشاد ADA 2025 قديم — مُصلح | **موثَّق في المحتوى** | لا سلسلة "ADA 2025" في `src/`؛ وADA مستشهد بها كـ "ADA Standards of Care 2026" (`clinicalReferences.ts:1414`). وKDIGO ما زال بلا سنة (انظر "عملة الإرشادات" أدناه). |
| 14 | نظاما مصادقة مزدوجان (Manus OAuth + Supabase)، و"Dr. Amina" مثبّتة — مُصلح في الواجهة | **موثَّق جزئيًا / أُعيد تأطيره** | الهوية السحابية من جلسة Supabase ومفروضة بـ RLS؛ ولا حرف "Dr. Amina" في `src/`؛ ولا Manus OAuth/tRPC في المستودع. لكن **نظام مصادقة ثانٍ باقٍ**: Firebase Auth لـ Google Drive (`googleDriveAuth.ts:68-69,472,481`). و"المصادقة المزدوجة" ما زالت موجودة، لكن Firebase-for-Drive بدل Manus. والهوية المحلية بلا اعتماد هي البوابة الفعلية لكل استخدام محلي (H1). |
| 15 | سكربت تحليلات في index.html + ‏`maximum-scale=1` — مُصلح | **موثَّق** | ‏`index.html` الحالي بلا سكربت تحليلات؛ وviewport ‏`width=device-width, initial-scale=1.0` بلا `maximum-scale`. |

### ادعاءات FINAL_REVIEW.md (2026-11-18) — إعادة التحقق على HEAD

| الادعاء | الحكم |
|---|---|
| tsc ناجح | **موثَّق** (خروج 0، صفر أخطاء) |
| 121 اختبارًا ناجحًا (15 ملفًا) | **موثَّق** (121 ناجحًا + 1 متخطَّى؛ 15 ملفًا ناجحًا + 1 متخطَّى) |
| البناء ناجح | **موثَّق** |
| JS رئيسي ‏2,583.95 kB ‏(742.12 kB gzip) | **موثَّق تقريبًا** (2,583.78 kB / ‏742.10 kB) |
| عامل PDF ‏1,271.91 kB | **موثَّق تمامًا** |
| ‏dist ~16 MB | **موثَّق** (15.75 MB) |
| 9 تنبيهات عالية الشدة | **غير موثَّق** — ‏`npm audit` محظور في هذه البيئة (403) |
| "لا `package-lock.json` ملتزَم" | **تجاوزه الزمن** — ‏`package-lock.json` (lockfileVersion 3، ‏803 حزمة) ملتزَم الآن في HEAD عبر PR #6؛ و`bun.lock` ملتزَم أيضًا |
| "توليد PWA ناجح، 17 مدخل precache" | **موثَّق بالبناء** (17 مدخلًا، ‏3596.93 KiB، وكل أصول PWA موجودة في `dist/`) |

### عملة الإرشادات

- لا علامة `VERIFY CURRENCY` في أي مكان في الكود (فقط في AUDIT_REPORT.md نفسه).
- KDIGO مستشهد به بلا سنة — `"KDIGO Clinical Practice Guideline"` (`clinicalReferences.ts:1450`) — فلا يمكن فحص عملته من الكود.
- `HOSPITAL_GUIDELINES` (`mockData.ts:1203`، 3 بروتوكولات محلية) بلا سنة ولا مصدر إطلاقًا.
- دالتا CKD-EPI 2021 و`gfrCategory` (`clinical.ts:53,75`) غير مستخدمتين في الواجهة، فلا تصنيف KDIGO يُعرض أبدًا للمصالحة مع CrCl.
- **لا يوجد حاسبة أمينوغليكوزيد للجرعات.** فقط ذكر دراسة عن "extended-interval aminoglycoside nomograms" (`clinicalReferences.ts:1464`) وملاحظة vanco للأطفال (`dynamedexAndPedsCalculators.ts:226`). و`dynamedexAndPedsCalculators.ts` يحوي غير ذلك جرعات أطفال وسوائل Holliday-Segar وكلوي أطفال/PALS وMELD-Na وWinter-Tozer وصوديوم/ماء وفجوة أنيون وQTc وتحويل ستيرويد — لم تُتحقق منها إلا بالسرد.
- و`umolToMgDl` موجود (`clinical.ts:17`) لكن الواجهة تسمّي كل حقل كرياتينين "mg/dL" (`CalculatorsPanel.tsx:765,993,1129`) بلا مبدّل µmol/L — فمستخدم يدخل قيم µmol/L (مثل 212 بدل 2.4) يحصل على CrCl أقل ~88 مرة بلا تحذير في مسار الإنتاج.

### الفجوة العربية/RTL — concretely (تصحيح لفرضية التقرير السابق)

التقرير السابق §6 ("إنجليزي أولًا") **قديم**. التطبيق الآن **عربي افتراضي**: ‏`index.html:1` هو `<html lang="ar" dir="rtl">`، و`DashboardLayout.tsx:88` يفترض `lang` بقيمة `'ar'`، و`src/lib/i18n.ts` فيه قاموسا ar + en كاملان، والعربية تظهر في **913 سطرًا من .tsx و2,262 سطرًا من .ts**. والفجوة المتبقية **تغطية ترجمة جزئية** لا واجهة إنجليزية فقط:
1. **مكوّنان فقط** يستخدمان قاموس `translations[lang]` (`DashboardLayout.tsx`، `PatientDetailsModal.tsx`)؛ وكل لوحة أخرى تثبّت ثلاثيات `lang === 'ar' ? '…' : '…'` مضمّنة — فالترجمة تعيش في ~20 ملفًا بلا فهرس مشترك، فتنجرف السلاسل وتكون تغطية EN لكل مكوّن على حدة.
2. **جيوب إنجليزية/غير مترجمة**: ‏`SupabaseAuthPanel.tsx` صفر مراجع `lang`/`isArabic` (إنجليزي كله) — وهو **غير معروض في أي مكان** (بلا استيراد خارج ملفه)، أي كود ميت؛ وخيارات `<option>` في `ReconciliationPanel.tsx:121` إنجليزية مثبّتة (`Omission`، ‏`Dose mismatch`…) بينما تسمياتها تترجم؛ وسلاسل التطوير/التجربة وبعض نسخ الأخطاء إنجليزية فقط.
3. **المحتوى السريري إنجليزي بالتصميم** (دراسات ومواضيع رسم معرفي وأسماء أدوية) مع واجهة عربية حوله — مقبول، لكن بلا بديل عربي لكل موضوع؛ و`ClinicalTopicHeader.tsx:38` يعرض `topic.arabicName` مع تجاوز `dir="rtl"` الوحيد في المستودع.
4. **اختيار اللغة لا ينجو من إعادة التحميل** (M12)؛ و**LTR هو الاتجاه الأقل اختبارًا** — فالأدوات الفيزيائية (M17) تعني أن التبديل إلى الإنجليزية هو حيث تظهر عيوب التخطيط لا في RTL.
5. وما **لا** ينكسر تحت RTL اليوم: الأرقام/الأكواد معزولة صحيحًا بـ `dir="ltr"` (260 مرة)، ولهجة الحالة `border-s-4` على `PatientCard` منطقية، والدرجان يستخدمان `start-0`/`border-e` صحيحًا.

---

## ما لم يمكن التحقق منه (وما يحتاجه)

- **‏`npm audit`** — محظور في هذه البيئة (403 `policy_denied` على نقطة نهاية التدقيق)؛ ادعاء "9 عالية" غير موثَّق. يحتاج شبكة تسمح بنقطة النهاية أو مرآة/وكيلًا يسمح بها.
- **حالة Supabase الحية** — هل طُبِّق `schema.sql`/الترحيلات 0002/0003 على المشروع الحي؟ هل 0004 مطبَّق؟ هل RLS/المشغّلات تعمل فعلًا؟ لا وصول لقاعدة بيانات ولا CLI ولا خطوة CI ولا سجل نشر في المستودع. الحسم الوحيد: تشغيل `verify.sql` (بعد توسيعه لجداول 0004) ضد المشروع الحي.
- **قيود مفتاح Firebase** (تحدد الأثر الحقيقي لـ M5) وما إذا كانت نقطتا Cloud Run المنشورتان حيّتين/قابلتين للوصول — يحتاج وحدة تحكم Firebase / فحصًا حيًا؛ لم يكن في النطاق ولا متاحًا.
- **بناء Android** — محتويات APK التصحيحي والبيان النهائي المدمج لا توجد إلا بعد البناء (`android/` متجاهَل وغائب). سير CI يبني تصحيحًا فقط بلا توقيع.
- **السلوك التشغيلي** — تكلفة الطلاء الأولى الفعلية، وسلوك عامل الخدمة، وإعلان قارئ الشاشة للنوافذ، وسلوك فخ التركيز، وتدفق مطالبة تثبيت PWA، وعرض الخطوط عند أول إطلاق دون اتصال، وإعادة تدفق النص 200%، وهوامش الأمان على جهاز حقيقي/شق. كل نسب التباين أعلاه محسوبة من قيم hex للرموز لا مقيسة من لقطات.
- **صحة أي جرعة أو عتبة أو عبارة إرشادية مقابل مراجع خارجية** — خارج النطاق عمدًا؛ كل رقم خاص بدواء أعلاه (AUC vanco ‏400–600، وmeropenem ‏500 mg q12h، وenoxaparin ‏30 mg، ووارفارين 30–50%، وتخفيض ديجوكسين) يحتاج مراجعة متخصص لا تأييد هذا التدقيق.
- **الحالة العامة/الخاصة للمستودع** (AUDIT_REPORT §4.1) — لا يمكن التحقق منها من هذه البيئة.
- **سلوك مزامنة السحابة عند الاستبدال الفعلي للمرضى الوهميين** — خطافات `useCloudPatients`/`useCloudClinicalRecords` موجودة لكنها غير مستدعاة في `App.tsx`؛ ولم تُتتبَّع كل مواقع الاستدعاء بالكامل.

---

## قائمة الإصلاحات

### الآن (قبل أي استخدام مع مرضى حقيقيين)

1. **أعِد توجيه الواجهة إلى الدوال المتحققة** (`clinical.ts`) أو أضِف تحققًا مكافئًا إلى دوال المحرك — ثم احذف/ادمج التكرارات (CrCl وChild-Pugh وDDI ومطابقة الحساسية). بعدها أعد التحقق من C1 وH5 وH7 وM1.
2. **أزل حكم "آمن" للأزواج غير المدرجة** — اعرض "غير معروف / غير موجود في قاعدة البيانات" صراحةً، وأزل علامة Stockley's عن نتائج الجدول الأولي حتى تُراجَع دقته.
3. **البيانات الوهمية:** احجبها خلف وضع تجريبي صريح + تنبيه مرئي "بيانات تجريبية" في كل مكان تظهر فيه؛ ولا تجعل مرضى واقعيين البيانات الافتراضية في بناءات الإنتاج أبدًا.
4. **تسجيل الخروج:** وسّع قائمة المسح لتشمل مفاتيح `_v2` والأرشيفات ومفاتيح usersManager والمراجع المخصصة؛ واختبَر ذلك على جهاز مشترك.
5. **Android:** ‏`allowBackup=false` + قواعد نسخ احتياطي، وأزل النص الصريح وثقة CA للمستخدم من `network_security_config.xml`، وصحّح قالب `configure-android-permissions.mjs` الذي يعيد فرضها؛ وقلّل الأذونات (أسقط `MANAGE_EXTERNAL_STORAGE` و`CHANGE_WIFI_STATE` ما لم تُبرَّر).
6. **الخادم:** مصادقة + حد معدل على كل مسارات `/api`؛ وأزل مشغّل `reseed` غير المصادق؛ وأزِل وكيل Drive أو صادِق عليه؛ وصحّح `liveAiReady` المثبّت `true`؛ وافصل مفتاح Gemini للخادم عن أي مفتاح عميل.
7. **ترحيل 0004:** أضِف `ENABLE ROW LEVEL SECURITY` وسياسات قراءة للمصادقين وكتابة للمسؤولين فقط (نمط ترحيل 0003) **قبل** تطبيقه؛ وأضِف جداوله إلى `verify.sql`.
8. **بوابة الأدلة:** وصّل `canFinalizeRecommendation` في مسارات حفظ التدخل (`useCloudClinicalRecords.ts`)؛ وأظهر إخلاء "محتوى تعليمي أولي" في الواجهة حيث تُعرض التفاعلات/الدراسات؛ وعالج ثغرة "عالي الخطورة + أدلة غير كافية مُقَر بها → ‏`true`".
9. **حد خطأ (error boundary)** حول التطبيق واللوحات؛ وصحّح شارة حالة Copilot لتكون صادقة (متصل/غير متصل/محلي).
10. **المصادقة المحلية:** قرر — إما بوابة دخول Supabase قبل أي وظيفة محلية، أو وسم الوضع المحلي صراحةً "تجريبي فقط — بلا مرضى حقيقيين" مع مسح البيانات عند الخروج.

### لاحقًا

11. **تقسيم الكود:** lazy للوحات و`fullBookEngine` و`embeddedBookCompiler` و`clinicalReferences` (أزِل الاستيرادات الثابتة التي تُبطل التقسيم)؛ وقسّم الملفات الضخمة (CalculatorsPanel ‏2,350 وclinicalReferences ‏2,616 وfullBookEngine ‏2,472)؛ ووحّد معاملَي CrCl/vanco المكررين.
12. **الوضع الداكن:** أضِف `@custom-variant dark` (Tailwind v4) حتى يعمل المبدّل داخل التطبيق، أو أزل المبدّل؛ واحفظ اللغة والوضع في localStorage.
13. **الوصول:** دلالات حوار + فخ تركيز + Escape + استعادة تركيز لكل النوافذ (النمط موجود في الدرجين)؛ و`aria-label` لأزرار الإغلاق؛ و`htmlFor` للتسميات؛ وأهداف لمس ≥44px (استخدم أداة `.touch-target` الموجودة)؛ ومؤشر دون اتصال/بيانات قديمة ظاهر على الهاتف؛ و`viewport-fit=cover` لمنطقة الأمان.
14. **CI:** ثبّت الإجراءات على SHA؛ وتوقيع إصدار/keystore لـ APK (لا debug)؛ وأزِل `|| true` الذي يبتلع الفشل؛ واستخدم `npm ci` بدل `npm install --legacy-peer-deps`؛ واختر قفلًا معياريًا واحدًا وأضِف `packageManager` (وحدّث تعليمات pnpm القديمة في AUDIT_REPORT §5).
15. **البيئة:** أكمِل `.env.example` بالمتغيرات الثمانية المفقودة؛ وأزِل مشروع Firebase الاحتياطي المثبّت؛ وقيّد مفتاح Firebase في وحدة التحكم.
16. **المنطق السريري:** استخدم محرك مطابقة الحساسية القائم على الفئة (`detectDrugRelatedProblems`) شاملًا السلفا وpiperacillin؛ وصالح CrCl المخزن مقابل المحسوب؛ وأصلِح محلل المصالحة قبل توصيله (وحدات IU/tablets، وطي الأسماء، والتكرارات)؛ وأضِف مدخل MIC لحاسبة vanco AUC مع إظهار افتراض MIC=1؛ ومبدّل µmol/L مع تحذير؛ وأضِف حاسبة أمينوغليكوزيد أو أزِل الإشارة إليها.
17. **DDI:** وسّع التغطية أو وسم حدودها بوضوح؛ ولا تعرض "آمن" أبدًا للمجهول. وحدّد سنة KDIGO وكل إرشاد مستشهد به.
18. **الخطوط:** استضِف Cairo/Inter ذاتيًا (PWA دون اتصال)؛ وطبّق JetBrains Mono أو أزِل جلبه؛ وأصلِح حالات تباين التحويم (أبيض على teal-500 ‏2.49:1) ونص teal-600 الصغير (3.74:1).
19. **أكمِل توحيد مساحة العمل** (PatientWorkspaceHeader/ClinicalEmptyState لكل التبويبات) وحدّث TODO.md القديم؛ ووحّد الحالات الفارغة والتسلسل الهرمي للعناوين.

### قرار المالك

- **حالة المستودع العامة/الخاصة** — التقرير السابق يقول إنه صار عامًا بينما كان يُراد بقاؤه خاصًا؛ أكّد وقيّد مفتاح Firebase ودوّر المفاتيح المكشوفة حسب الحاجة.
- **استراتيجية مفتاح Gemini** — وكيل خادم فقط مقابل مفتاح عميل؛ وحدّد من يدفع وكيف يُراقَب.
- **‏`schema.sql`/الترحيلات على Supabase الحي** — هل طُبِّقت؟ شغّل `verify.sql` الموسَّع ضد المشروع الحي وقدّم الدليل.
- **نموذج المصادقة المحلية** — بوابة دخول Supabase مقابل وضع تجريبي فقط.
- **موافقة مؤسسية قبل أي بيانات مرضى حقيقية**، و**مراجعة متخصص للمحتوى الدوائي** (الجرعات، ودقة مدخلات DDI مقابل نص Stockley's، وعملة الإرشادات بما فيها KDIGO).
- **‏`npm audit` (ادعاء 9 عالية)** — أعد التشغيل حيث تُسمح نقطة النهاية.
- **مسار النشر:** APK موقَّع للإصدار مقابل توزيع داخلي؛ وقرار القفل المعياري (npm مقابل bun).

---

## ملخص قصير للمستخدم (10 أسطر)

1. الحكم: التطبيق **غير جاهز للمرضى الحقيقيين** — البوابات خضراء لكن السلامة السريرية والأمن ليسا كذلك.
2. أخطر ما وُجد: الحاسبات المستخدمة فعلًا بلا تحقق وتُصدر جرعات لمدخلات مستحيلة، بينما النسخ الصحيحة موجودة لكن لا أحد يستدعيها.
3. أي دواءين غير موجودين في جدول من 14 مدخلًا يظهران "آمنين" باسم Stockley's — وهذا تطمين كاذب.
4. مرضى وهميون واقعيون هم البيانات الافتراضية في التطبيق بلا أي تنبيه بأنهم تجريبيون.
5. لا مصادقة على التطبيق المحلي (الدخول كمدير بلا كلمة مرور)، وتسجيل الخروج لا يمسح سجلات المرضى، والنسخ الاحتياطي مفعّل.
6. خادم Express بلا مصادقة وبلا حد معدل — أي شخص يستطيع إنفاق مفتاح Gemini وتشغيل إعادة فهرسة ضخمة.
7. ترحيل قاعدة بيانات (0004) ينشئ 14 جدولًا سريريًا بلا أي حماية صفوف — يجب إصلاحه قبل تطبيقه.
8. نصف إصلاحات التدقيق السابق غير مطبقة فعلًا في الإنتاج — الإصلاح موجود في كود لا يُستدعى.
9. البناء والاختبارات سليمة (121 ناجحًا، والحزمة الرئيسية ‏742 kB مضغوطًا كما زُعم)، والتطبيق عربي افتراضي الآن.
10. الخطوة الأولى: توجيه الواجهة للدوال المتحققة، وإزالة "آمن" للمجهول، وحجب البيانات الوهمية، وقفل الخادم والنسخ الاحتياطي — ثم مراجعة متخصص للمحتوى الدوائي.
