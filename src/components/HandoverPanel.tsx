import { useState } from "react";
import { Check, Clock, ArrowLeftRight, Plus } from "lucide-react";
import { Language, Patient } from "../types/clinical";
import {
  acknowledgeHandover,
  createHandover,
  listAllHandovers,
  type HandoverItem,
  type HandoverSeverity,
} from "../lib/handover";
import { getSessionClinician } from "../lib/localAuth";
import { getHospitalUsers } from "../lib/usersManager";

interface HandoverPanelProps {
  patients: Patient[];
  lang: Language;
}

const SEVERITY_LABEL: Record<HandoverSeverity, { ar: string; en: string }> = {
  stable: { ar: "مستقر", en: "Stable" },
  watcher: { ar: "يحتاج متابعة", en: "Watcher" },
  unstable: { ar: "غير مستقر", en: "Unstable" },
};

const SEVERITY_STYLE: Record<HandoverSeverity, string> = {
  stable:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  watcher:
    "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  unstable:
    "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

function formatTime(iso: string, lang: Language): string {
  try {
    return new Date(iso).toLocaleString(lang === "ar" ? "ar" : "en", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

/**
 * Handover view — "تسليم المناوبة" (I-PASS shift handover).
 *
 * Arabic-first, RTL, phone-first. Lists open handovers with severity,
 * summary, action list, contingency, author and time; a create form
 * (patient picker from the current patient list, severity, summary, action
 * list, contingency, optional named receiver); and an explicit
 * "تأكيد الاستلام" (acknowledge receipt) button per open item, recorded
 * under the acknowledging clinician.
 *
 * H1 (Model A): the outgoing clinician's entries are READ-ONLY to the
 * incoming clinician — there is no edit control here; a change is a new
 * handover item. Creation and acknowledgement both require an authenticated
 * session and are refused otherwise.
 *
 * NOTE: this panel is NOT mounted by itself. The coordinator mounts it in
 * `DashboardLayout`'s workspace tab area (see the mount snippet in the
 * H1 handover report).
 */
export function HandoverPanel({ patients, lang }: HandoverPanelProps) {
  const [items, setItems] = useState<HandoverItem[]>(() => listAllHandovers());
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    patients[0]?.id || ""
  );
  const [severity, setSeverity] = useState<HandoverSeverity>("watcher");
  const [summary, setSummary] = useState("");
  const [actionsText, setActionsText] = useState("");
  const [contingency, setContingency] = useState("");
  const [toUserId, setToUserId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);

  const clinician = getSessionClinician();
  // Receiver picker: the hospital user directory. Values are HospitalUser
  // ids; these must be the same id space as the localAuth session userIds
  // (Agent A to confirm). "" means "any on-duty clinician of the next
  // shift" (toUserId null).
  const users = getHospitalUsers();
  const openItems = items.filter((h) => h.status === "open");
  const acknowledgedItems = items.filter((h) => h.status === "acknowledged");

  const refresh = () => setItems(listAllHandovers());

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const pt = patients.find((p) => p.id === selectedPatientId) || patients[0];
    if (!pt) {
      setError(lang === "ar" ? "لا يوجد مريض متاح للتسليم." : "No patient available to hand over.");
      return;
    }
    try {
      const created = createHandover({
        patientId: pt.id,
        patientName: lang === "ar" ? pt.name : pt.nameEn,
        // Review item 6: the handover is scoped to the patient's ward.
        ward: pt.ward,
        severity,
        summary,
        actionList: actionsText.split("\n").map((a) => a.trim()).filter(Boolean),
        contingency,
        toUserId: toUserId || null,
      });
      setError(null);
      setJustCreatedId(created.id);
      setTimeout(() => setJustCreatedId(null), 3000);
      setSummary("");
      setActionsText("");
      setContingency("");
      setToUserId("");
      refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "ar"
            ? "تعذّر إنشاء تسليم المناوبة."
            : "Could not create the handover."
      );
    }
  };

  const handleAcknowledge = (id: string) => {
    try {
      acknowledgeHandover(id);
      setError(null);
      refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "ar"
            ? "تعذّر تأكيد الاستلام."
            : "Could not acknowledge receipt."
      );
    }
  };

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-l from-teal-900 via-slate-900 to-teal-950 text-white p-4 sm:p-5 border border-teal-500/30">
        <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2">
          <ArrowLeftRight className="w-5 h-5 text-teal-300" />
          {lang === "ar" ? "تسليم المناوبة (I-PASS Handover)" : "Shift Handover (I-PASS)"}
        </h2>
        <p className="text-teal-100/80 text-xs mt-1 leading-relaxed">
          {lang === "ar"
            ? "يُسلّم الطبيب/الصيدلي المناوب مرضاه للمناوب القادم: الخطورة، الملخص، قائمة المهام، وخطة الطوارئ (إذا… ف…). الاستلام يُؤكَّد صراحةً باسم المستلم، والتسليمات السابقة للقراءة فقط — أي تعديل يكون تسليماً جديداً."
            : "The outgoing clinician hands patients over to the next shift: severity, summary, action list, and if-then contingency. Receipt is explicitly acknowledged under the receiver's name; past handovers are read-only — any change is a new handover."}
        </p>
        {clinician && (
          <p className="text-[11px] text-teal-200/70 mt-2">
            {lang === "ar"
              ? `مسجّل الدخول: ${clinician.nameAr} (${clinician.role})`
              : `Signed in: ${clinician.nameEn} (${clinician.role})`}
          </p>
        )}
      </div>

      {!clinician && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {lang === "ar"
            ? "تسليم المناوبة يتطلب تسجيل الدخول: سجّل الدخول بحسابك أولاً لإنشاء تسليم أو تأكيد الاستلام."
            : "Shift handover requires sign-in: sign in with your account first to create a handover or acknowledge receipt."}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Create form */}
      <form
        onSubmit={handleCreate}
        className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
      >
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-teal-600" />
          {lang === "ar" ? "تسليم جديد (New Handover)" : "New Handover"}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === "ar" ? "المريض" : "Patient"}
            </label>
            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
            >
              {patients.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {lang === "ar" ? pt.name : pt.nameEn} ({pt.ward})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === "ar" ? "الخطورة (I — Illness Severity)" : "Severity (I — Illness Severity)"}
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as HandoverSeverity)}
              className="w-full px-3 py-2.5 min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
            >
              {(["stable", "watcher", "unstable"] as const).map((s) => (
                <option key={s} value={s}>
                  {lang === "ar" ? SEVERITY_LABEL[s].ar : SEVERITY_LABEL[s].en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {lang === "ar" ? "المستلم (اختياري)" : "Receiver (optional)"}
            </label>
            <select
              value={toUserId}
              onChange={(e) => setToUserId(e.target.value)}
              className="w-full px-3 py-2.5 min-h-[44px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
            >
              <option value="">
                {lang === "ar" ? "أي مناوب قادم" : "Any on-duty clinician"}
              </option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {lang === "ar" ? u.nameAr : u.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            {lang === "ar" ? "الملخص (P — Patient Summary)" : "Summary (P — Patient Summary)"}
          </label>
          <textarea
            required
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={lang === "ar" ? "ملخص الحالة السريرية وما يجب أن يعرفه المستلم…" : "Clinical summary and what the receiver must know…"}
            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            {lang === "ar" ? "قائمة المهام للمستلم (A — Action List: مهمة في كل سطر)" : "Action List for the receiver (A — one task per line)"}
          </label>
          <textarea
            rows={3}
            value={actionsText}
            onChange={(e) => setActionsText(e.target.value)}
            placeholder={lang === "ar" ? "مثال: إعادة قياس SCr صباحاً&#10;مراجعة نتيجة المزرعة فور صدورها" : "e.g. Recheck SCr in the morning\nReview culture result when available"}
            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
            {lang === "ar" ? "خطة الطوارئ (S — Contingency: إذا… ف…)" : "Contingency (S — if… then…)"}
          </label>
          <textarea
            rows={2}
            value={contingency}
            onChange={(e) => setContingency(e.target.value)}
            placeholder={lang === "ar" ? "إذا… ف…" : "If… then…"}
            className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!clinician}
            className="bg-teal-600 text-white px-5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {lang === "ar" ? "إنشاء التسليم" : "Create Handover"}
          </button>
        </div>
      </form>

      {/* Open handovers */}
      <div className="space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <Clock className="w-4 h-4 text-teal-600" />
          {lang === "ar"
            ? `تسليمات مفتوحة بانتظار الاستلام (${openItems.length})`
            : `Open handovers awaiting receipt (${openItems.length})`}
        </h3>
        {openItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
            {lang === "ar" ? "لا توجد تسليمات مفتوحة." : "No open handovers."}
          </div>
        ) : (
          openItems.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${SEVERITY_STYLE[item.severity]}`}>
                    {lang === "ar" ? SEVERITY_LABEL[item.severity].ar : SEVERITY_LABEL[item.severity].en}
                  </span>
                  <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{item.patientName}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {item.fromUserName} • {formatTime(item.createdAt, lang)}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {item.summary}
              </p>

              {item.actionList.length > 0 && (
                <div>
                  <span className="text-[11px] font-extrabold uppercase text-slate-500 block mb-1">
                    {lang === "ar" ? "قائمة المهام (Action List):" : "Action List:"}
                  </span>
                  <ul className="space-y-1">
                    {item.actionList.map((a, i) => (
                      <li key={i} className="text-xs text-slate-700 dark:text-slate-300 flex items-start gap-1.5">
                        <span className="text-teal-600 font-bold">•</span>
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.contingency && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200">
                  <span className="font-extrabold">{lang === "ar" ? "إذا… ف…: " : "If… then…: "}</span>
                  {item.contingency}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-400">
                  {item.toUserId
                    ? lang === "ar"
                      ? "موجَّه إلى مستلم محدد"
                      : "Addressed to a named receiver"
                    : lang === "ar"
                      ? "موجَّه إلى أي مناوب قادم"
                      : "Addressed to any on-duty clinician"}
                </span>
                <button
                  type="button"
                  onClick={() => handleAcknowledge(item.id)}
                  disabled={!clinician}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Check className="w-4 h-4" />
                  {lang === "ar" ? "تأكيد الاستلام" : "Acknowledge Receipt"}
                </button>
              </div>
              {justCreatedId === item.id && (
                <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  {lang === "ar" ? "✓ تم إنشاء التسليم." : "✓ Handover created."}
                </p>
              )}
            </article>
          ))
        )}
      </div>

      {/* Acknowledged history (read-only) */}
      {acknowledgedItems.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            {lang === "ar"
              ? `تسليمات مستلَمة (${acknowledgedItems.length})`
              : `Acknowledged handovers (${acknowledgedItems.length})`}
          </h3>
          {acknowledgedItems.map((item) => (
            <article
              key={item.id}
              className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full ${SEVERITY_STYLE[item.severity]}`}>
                    {lang === "ar" ? SEVERITY_LABEL[item.severity].ar : SEVERITY_LABEL[item.severity].en}
                  </span>
                  <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{item.patientName}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {item.fromUserName} • {formatTime(item.createdAt, lang)}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                {item.summary}
              </p>
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                {lang === "ar"
                  ? `استلمها ${item.acknowledgedByName ?? ""} في ${item.acknowledgedAt ? formatTime(item.acknowledgedAt, lang) : ""}`
                  : `Received by ${item.acknowledgedByName ?? ""} at ${item.acknowledgedAt ? formatTime(item.acknowledgedAt, lang) : ""}`}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
