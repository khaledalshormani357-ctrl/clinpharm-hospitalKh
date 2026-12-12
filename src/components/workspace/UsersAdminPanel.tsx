import { useEffect, useState } from 'react';
import { Language } from '../../types/clinical';
import {
  HospitalUser,
  HospitalUserRole,
  PERMISSION_METADATA,
  ROLE_DEFAULT_PERMISSIONS,
  ROLE_LABELS,
  SystemAuditLogEntry,
  SystemPermissionKey,
  addHospitalUser,
  appendSystemAuditLog,
  deleteHospitalUser,
  getActiveHospitalUser,
  getHospitalUsers,
  getSystemAuditLogs,
  subscribeHospitalUsers,
  toggleUserPermission,
  updateHospitalUser
} from '../../lib/usersManager';
import {
  OfflineVaultDiagnostics,
  formatStorageBytes,
  getOfflineVaultDiagnostics,
  downloadOfflinePdfFromVault
} from '../../lib/googleDrive/pdfOfflineStorageService';
import {
  getSessionClinician,
  hasPin,
  mintActivationCode
} from '../../lib/localAuth';
import { BookSyncProgress } from '../../lib/googleDrive/fullBookEngine';
import { ensureAllCoreBooksPreloadedOffline } from '../../lib/googleDrive/embeddedBookCompiler';
import { printOrSaveClinicalPdf, shareClinicalFile } from '../../lib/androidPermissions';
import { AdminWorkspaceHeader } from './AdminWorkspaceHeader';
import { Stepper, StepperNav } from '../ui/stepper';
import {
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  KeyRound,
  Activity,
  CheckCircle2,
  BookOpen,
  Download,
  Printer,
  Share2,
  Trash2,
  Search,
  Crown,
  Lock,
  RefreshCw,
  Building2,
  Mail,
  Phone,
  BadgeCheck
} from 'lucide-react';

interface Props {
  lang: Language;
  onOpenLibrary?: () => void;
  onOpenAndroidPermissions?: () => void;
}

export function UsersAdminPanel({
  lang,
  onOpenLibrary,
  onOpenAndroidPermissions
}: Props) {
  const [users, setUsers] = useState<HospitalUser[]>(() => getHospitalUsers());
  const [activeUser, setActiveUser] = useState<HospitalUser | null>(() => getActiveHospitalUser());
  const [auditLogs, setAuditLogs] = useState<SystemAuditLogEntry[]>(() => getSystemAuditLogs());
  // Redesign: stepped flow (one task per screen) over the five admin
  // sections, in page order. Step 0: library status. Step 1: users
  // directory (+ add-user form + activation codes). Step 2: RBAC
  // permissions. Step 3: audit log. All admin state and actions are
  // unchanged — only the presentation is stepped.
  const [adminStep, setAdminStep] = useState(0);
  const [vaultDiag, setVaultDiag] = useState<OfflineVaultDiagnostics | null>(null);

  const [roleFilter, setRoleFilter] = useState<'all' | HospitalUserRole>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedUserForPerms, setSelectedUserForPerms] = useState<string>(
    'user-admin-khaled-shormani'
  );

  // Add New User Form State
  const [showAddUserForm, setShowAddUserForm] = useState<boolean>(false);
  const [newNameAr, setNewNameAr] = useState<string>('');
  const [newNameEn, setNewNameEn] = useState<string>('');
  const [newTitleAr, setNewTitleAr] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');
  const [newPhone, setNewPhone] = useState<string>('');
  const [newRole, setNewRole] = useState<HospitalUserRole>('clinical_pharmacist');
  const [newWard, setNewWard] = useState<string>('العناية المركزة (ICU)');
  const [newLicense, setNewLicense] = useState<string>('');

  // Full Reference Preload Progress
  const [bookProgress, setBookProgress] = useState<BookSyncProgress | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Activation-code minting (review items 1–3): admin-only, for users
  // without a PIN. The minted code is shown ONCE in the box below and is
  // never persisted — dismissing it hides it for good.
  const [mintedCode, setMintedCode] = useState<{
    userId: string;
    userNameAr: string;
    code: string;
  } | null>(null);
  const [mintError, setMintError] = useState<string | null>(null);
  const [mintingUserId, setMintingUserId] = useState<string | null>(null);

  // Admin-only UI is gated on the signed-in clinician's directory-derived
  // role (never on the directory row's own role field).
  const sessionClinician = getSessionClinician();
  const isSystemAdminSession = sessionClinician?.role === 'system_admin';

  const refreshState = async () => {
    setUsers(getHospitalUsers());
    setActiveUser(getActiveHospitalUser());
    setAuditLogs(getSystemAuditLogs());
    const diag = await getOfflineVaultDiagnostics();
    setVaultDiag(diag);
  };

  useEffect(() => {
    void refreshState();
    const unsub = subscribeHospitalUsers(() => {
      void refreshState();
    });
    return () => unsub();
  }, []);

  const primaryAdmin =
    users.find(u => u.isPrimarySystemAdmin) ||
    users.find(u => u.id === 'user-admin-khaled-shormani') ||
    users[0];

  const filteredUsers = users.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        u.nameAr.toLowerCase().includes(q) ||
        u.nameEn.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.licenseBadge.toLowerCase().includes(q) ||
        u.departmentWard.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const targetPermUser =
    users.find(u => u.id === selectedUserForPerms) || primaryAdmin;

  const handleRebuildAllOfflineBooks = async () => {
    setStatusBanner(null);
    try {
      const records = await ensureAllCoreBooksPreloadedOffline(true, p => {
        setBookProgress(p);
      });
      await refreshState();
      appendSystemAuditLog(
        `مدير النظام (${primaryAdmin.nameAr}) قام بتحديث وفهرسة جميع المراجع الـ ${records.length} الكاملة وملفات الـ PDF محلياً بدون إنترنت.`,
        `System Admin (${primaryAdmin.nameEn}) rebuilt and indexed all ${records.length} full reference books & offline PDFs.`,
        'LIBRARY_VAULT'
      );
      setStatusBanner(
        lang === 'ar'
          ? `✓ تم بنجاح رفع وفهرسة جميع المراجع السريرية الـ ${records.length} الكاملة (مع ملفات الـ PDF متعددة الصفحات) داخل البرنامج لتعمل 100% بدون إنترنت وبدون أي أخطاء تحميل!`
          : `✓ Successfully pre-loaded and indexed all ${records.length} full reference books (with multi-page PDFs) in-app for 100% error-free offline operation!`
      );
    } finally {
      setBookProgress(null);
    }
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNameAr.trim() && !newNameEn.trim()) return;

    const created = addHospitalUser({
      nameAr: newNameAr || newNameEn,
      nameEn: newNameEn || newNameAr,
      titleAr: newTitleAr || ROLE_LABELS[newRole].labelAr,
      titleEn: ROLE_LABELS[newRole].labelEn,
      email: newEmail || 'clinician@clinpharm-hospital.org',
      phone: newPhone || '+967-770-000-000',
      role: newRole,
      departmentWard: newWard,
      licenseBadge: newLicense || `CLIN-${Math.floor(100 + Math.random() * 900)}`,
      permissions: [...ROLE_DEFAULT_PERMISSIONS[newRole]]
    });

    setNewNameAr('');
    setNewNameEn('');
    setNewTitleAr('');
    setNewEmail('');
    setNewPhone('');
    setNewLicense('');
    setShowAddUserForm(false);
    setSelectedUserForPerms(created.id);
    setStatusBanner(
      lang === 'ar'
        ? `✓ تمت إضافة المستخدم "${created.nameAr}" وتفعيل صلاحياته بنجاح بإشراف مدير النظام د. خالد الشرماني.`
        : `✓ User "${created.nameEn}" created and activated under System Administrator Dr. Khaled Al-Shormani.`
    );
  };

  const handleMintActivationCode = async (user: HospitalUser) => {
    setMintError(null);
    setMintedCode(null);
    setMintingUserId(user.id);
    try {
      const code = await mintActivationCode(user.id);
      setMintedCode({ userId: user.id, userNameAr: user.nameAr, code });
    } catch {
      setMintError(
        lang === 'ar'
          ? 'تعذّر إصدار رمز التفعيل — حاول مرة أخرى، وتأكد أنك مسجّل الدخول كمدير نظام.'
          : 'Could not issue an activation code — please try again and make sure you are signed in as a system administrator.'
      );
    } finally {
      setMintingUserId(null);
    }
  };

  const buildUsersAuditMarkdown = (): string => {
    const lines: string[] = [];
    lines.push(`# ClinPharm Hospital — System Administration & Users Report`);
    lines.push(
      `**Primary System Administrator (مدير النظام العام):** ${primaryAdmin.nameAr} (${primaryAdmin.nameEn})`
    );
    lines.push(`**Email:** ${primaryAdmin.email} | **Badge:** ${primaryAdmin.licenseBadge}`);
    lines.push(`**Generated At:** ${new Date().toLocaleString()}`);
    lines.push(`\n---\n`);
    lines.push(`## 1. Hospital Clinical & Administrative Users (${users.length} Users)`);
    users.forEach((u, idx) => {
      lines.push(
        `${idx + 1}. **${u.nameAr} (${u.nameEn})** — ${ROLE_LABELS[u.role].labelAr}`
      );
      lines.push(
        `   - Ward: ${u.departmentWard} | Badge: ${u.licenseBadge} | Email: ${u.email} | Status: ${u.status}`
      );
      lines.push(`   - Permissions (${u.permissions.length}): ${u.permissions.join(', ')}`);
    });
    lines.push(`\n---\n`);
    lines.push(`## 2. Recent System Audit Trail`);
    auditLogs.slice(0, 15).forEach(log => {
      lines.push(
        `- [${new Date(log.timestamp).toLocaleTimeString()}] **${log.actorNameAr}**: ${log.actionAr}`
      );
    });
    return lines.join('\n');
  };

  const handlePrintUsersReportPdf = () => {
    const md = buildUsersAuditMarkdown();
    printOrSaveClinicalPdf({
      title:
        lang === 'ar'
          ? 'تقرير إدارة النظام والمستخدمين والصلاحيات — مدير النظام: د. خالد الشرماني'
          : 'System Administration, Users & RBAC Audit Report — Admin: Dr. Khaled Al-Shormani',
      subtitle: `${primaryAdmin.nameAr} (${primaryAdmin.email}) • ClinPharm Hospital`,
      bodyMarkdownOrText: md,
      filenameBase: 'clinpharm-system-admin-users-report',
      dir: lang === 'ar' ? 'rtl' : 'ltr'
    });
  };

  const handleShareUsersReport = () => {
    const md = buildUsersAuditMarkdown();
    void shareClinicalFile({
      filename: 'clinpharm-system-admin-users-report.md',
      title:
        lang === 'ar'
          ? 'تقرير المستخدمين ومدير النظام (د. خالد الشرماني)'
          : 'System Admin & Users Report (Dr. Khaled Al-Shormani)',
      content: md
    });
  };

  return (
    <div className="space-y-8">
      <AdminWorkspaceHeader
        lang={lang}
        primaryAdmin={primaryAdmin}
        activeUser={activeUser}
        users={users}
        vaultDiag={vaultDiag}
        bookProgress={bookProgress}
        statusBanner={statusBanner}
        onRebuildBooks={() => void handleRebuildAllOfflineBooks()}
        onPrint={handlePrintUsersReportPdf}
        onShare={handleShareUsersReport}
        onOpenPermissions={onOpenAndroidPermissions}
        onDismissStatus={() => setStatusBanner(null)}
      />

      <Stepper
        steps={[
          { id: 'library', labelAr: 'المراجع والنظام', labelEn: 'Library & system' },
          { id: 'users', labelAr: 'المستخدمون', labelEn: 'Users' },
          { id: 'permissions', labelAr: 'الصلاحيات', labelEn: 'Permissions' },
          { id: 'audit', labelAr: 'سجل الرقابة', labelEn: 'Audit log' }
        ]}
        current={adminStep}
        onStepChange={setAdminStep}
        lang={lang}
      />

      {adminStep === 0 && (
      <>
      {/* 2. Embedded Full Reference Library Status Strip (Direct PDF Download & Open) */}
      <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-5 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm sm:text-base text-[var(--clinical-text,#172b3a)]">
                {lang === 'ar'
                  ? 'المراجع الطبية الـ 7 المرفوعة بالكامل داخل البرنامج (بإشراف مدير النظام: د. خالد الشرماني)'
                  : 'All 7 Pre-Loaded Full Clinical Reference Books (Zero External Setup Required)'}
              </h3>
              <p className="text-xs text-[var(--clinical-muted,#657786)]">
                {lang === 'ar'
                  ? 'جميع المراجع مدمجة ومفهرسة مسبقاً داخل التطبيق مع ملفات الـ PDF الكاملة؛ يمكنك قراءتها أو تنزيلها فوراً بدون أي أخطاء.'
                  : 'All 7 reference books are built directly into the application with multi-page PDF binaries for instant reading and download.'}
              </p>
            </div>
          </div>

          {onOpenLibrary && (
            <button
              type="button"
              onClick={onOpenLibrary}
              className="px-3.5 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-xs font-bold transition cursor-pointer"
            >
              {lang === 'ar'
                ? 'فتح قارئ المكتبة الطبية الكاملة ←'
                : 'Open Full Medical Library Reader →'}
            </button>
          )}
        </div>

        {vaultDiag && vaultDiag.books.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
            {vaultDiag.books.map(b => (
              <div
                key={b.bookId}
                className="p-3 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-icon-box,#eaf0f8)] border border-[var(--clinical-border,#e3e0d8)] flex flex-col justify-between gap-2 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[var(--clinical-text,#172b3a)] truncate">
                      {b.fileName.replace(/_Full_Verbatim_Reference\.pdf$/i, '')}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[10px] font-bold shrink-0">
                      ✓ 100%
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--clinical-muted,#657786)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums mt-1">
                    {b.totalChapters} {lang === 'ar' ? 'فصول' : 'Ch'} • {b.totalPages}{' '}
                    {lang === 'ar' ? 'صفحة' : 'pp'} • {formatStorageBytes(b.binaryByteSize)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void downloadOfflinePdfFromVault(b.bookId)}
                  className="w-full py-1.5 px-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar' ? 'تنزيل الكتاب PDF مباشرة' : 'Download Full PDF'}
                  </span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      </>
      )}
      {adminStep === 1 && (
      <>
      {/* 3. Hospital Users Directory & Add/Switch User Controls */}
      <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--clinical-divider,#e2e2dc)]">
          <div>
            <h3 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-base sm:text-lg text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
              <Users className="w-5 h-5 text-[var(--clinical-blue,#2456a6)]" />
              <span>
                {lang === 'ar'
                  ? 'دليل مستخدمي النظام والكادر الطبي (Hospital Users & System Admin)'
                  : 'Hospital Users Directory & Role Management'}
              </span>
            </h3>
            <p className="text-xs text-[var(--clinical-muted,#657786)] mt-0.5">
              {lang === 'ar'
                ? 'يمكنك تبديل المستخدم النشط أو إضافة أطباء وصيادلة جدد وتخصيص صلاحياتهم تحت إشراف مدير النظام د. خالد الشرماني.'
                : 'Switch active session user, add new clinicians, or customize role permissions under System Admin Dr. Khaled Al-Shormani.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddUserForm(!showAddUserForm)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white text-xs font-extrabold shadow-xs transition cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>
              {showAddUserForm
                ? lang === 'ar'
                  ? 'إغلاق نموذج الإضافة'
                  : 'Close Form'
                : lang === 'ar'
                ? '+ إضافة مستخدم جديد للنظام'
                : '+ Add New Hospital User'}
            </span>
          </button>
        </div>

        {/* Add New User Form */}
        {showAddUserForm && (
          <form
            onSubmit={handleCreateUser}
            className="p-4 sm:p-5 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/60 border border-[var(--clinical-blue,#2456a6)]/40 space-y-4 text-xs"
          >
            <div className="font-extrabold text-sm text-[var(--clinical-blue,#2456a6)] dark:text-[var(--clinical-band-sub,#c8d6e2)] flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'إضافة حساب مستخدم جديد (طبيب / صيدلي إكلينيكي / مدير نظام)'
                  : 'Create New Hospital Clinician or Administrator Account'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label className="block font-bold mb-1 text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'الاسم بالعربية *' : 'Arabic Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={newNameAr}
                  onChange={e => setNewNameAr(e.target.value)}
                  placeholder="مثال: د. محمد العريقي"
                  className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)]"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}
                </label>
                <input
                  type="text"
                  value={newNameEn}
                  onChange={e => setNewNameEn(e.target.value)}
                  placeholder="e.g. Dr. Mohammed Al-Areiqi"
                  className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)]"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'الدور الوظيفي والصلاحية (Role)' : 'System Role'}
                </label>
                <select
                  value={newRole}
                  onChange={e => setNewRole(e.target.value as HospitalUserRole)}
                  className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] font-bold"
                >
                  <option value="clinical_pharmacist">
                    {lang === 'ar'
                      ? 'صيدلي إكلينيكي معتمد (Clinical Pharmacist)'
                      : 'Clinical Pharmacist'}
                  </option>
                  <option value="attending_physician">
                    {lang === 'ar'
                      ? 'طبيب استشاري معالج (Attending Physician)'
                      : 'Attending Physician'}
                  </option>
                  <option value="resident_intern">
                    {lang === 'ar'
                      ? 'طبيب / صيدلي مقيم (Resident / Intern)'
                      : 'Resident / Intern'}
                  </option>
                  <option value="system_admin">
                    {lang === 'ar'
                      ? 'مدير نظام مشارك (Co-System Administrator)'
                      : 'System Administrator'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1 text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'المسمى الوظيفي والتخصص' : 'Clinical Title & Specialty'}
                </label>
                <input
                  type="text"
                  value={newTitleAr}
                  onChange={e => setNewTitleAr(e.target.value)}
                  placeholder="مثال: صيدلي إكلينيكي — قسم الأورام"
                  className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)]"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'القسم / الجناح (Ward)' : 'Assigned Ward / Department'}
                </label>
                <input
                  type="text"
                  value={newWard}
                  onChange={e => setNewWard(e.target.value)}
                  placeholder="العناية المركزة (ICU)"
                  className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)]"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'رقم الترخيص / الكود (Badge ID)' : 'License / Badge ID'}
                </label>
                <input
                  type="text"
                  value={newLicense}
                  onChange={e => setNewLicense(e.target.value)}
                  placeholder="PHARM-405 • BCPS"
                  className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                  placeholder="doctor@clinpharm-hospital.org"
                  className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold mb-1 text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? 'رقم الهاتف / النداء' : 'Phone / Pager'}
                </label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={e => setNewPhone(e.target.value)}
                  placeholder="+967-777-000-000"
                  className="w-full p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface,#ffffff)] border border-[var(--clinical-border,#e3e0d8)] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddUserForm(false)}
                className="px-4 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-divider,#e2e2dc)] text-[var(--clinical-text,#172b3a)] font-bold cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white font-extrabold cursor-pointer"
              >
                {lang === 'ar' ? 'حفظ وتفعيل المستخدم' : 'Save & Activate User'}
              </button>
            </div>
          </form>
        )}

        {/* Role Filter Pills & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
            {(
              [
                { key: 'all', ar: `الكل (${users.length})`, en: `All (${users.length})` },
                { key: 'system_admin', ar: 'مدير النظام (Admin)', en: 'System Admin' },
                {
                  key: 'clinical_pharmacist',
                  ar: 'الصيادلة الإكلينيكيون',
                  en: 'Clinical Pharmacists'
                },
                {
                  key: 'attending_physician',
                  ar: 'الأطباء الاستشاريون',
                  en: 'Attending Physicians'
                },
                { key: 'resident_intern', ar: 'الأطباء والصيادلة المقيمون', en: 'Residents' }
              ] as const
            ).map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRoleFilter(tab.key)}
                className={`px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] font-bold whitespace-nowrap transition cursor-pointer ${
                  roleFilter === tab.key
                    ? 'bg-[var(--clinical-navy,#173b57)] text-white dark:bg-[var(--clinical-blue,#2456a6)]'
                    : 'bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)] hover:bg-[var(--clinical-divider,#e2e2dc)]'
                }`}
              >
                {lang === 'ar' ? tab.ar : tab.en}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--clinical-muted,#657786)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'ابحث باسم المستخدم أو القسم أو الكود...'
                  : 'Search user, ward, or badge...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] text-xs"
            />
          </div>
        </div>

        {/* Activation code display (admin-only): shown ONCE after minting */}
        {isSystemAdminSession && mintedCode && (
          <div className="p-4 rounded-[var(--clinical-radius-card,16px)] bg-[var(--clinical-warning-soft,#fff5db)] border-2 border-amber-400 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="font-extrabold text-sm text-[var(--clinical-warning,#805600)] dark:text-[var(--clinical-amber,#d9a441)] flex items-center gap-2">
                <KeyRound className="w-4 h-4" />
                <span>
                  {lang === 'ar'
                    ? `رمز تفعيل لمرة واحدة — ${mintedCode.userNameAr}`
                    : `One-time activation code — ${mintedCode.userNameAr}`}
                </span>
              </p>
              <button
                type="button"
                onClick={() => setMintedCode(null)}
                className="px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-divider,#e2e2dc)] text-[var(--clinical-text,#172b3a)] font-bold cursor-pointer shrink-0"
              >
                {lang === 'ar' ? 'إخفاء الرمز' : 'Dismiss'}
              </button>
            </div>
            <p
              dir="ltr"
              className="text-center font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-black text-2xl tracking-[0.4em] text-[var(--clinical-text,#172b3a)] py-2 select-all"
            >
              {mintedCode.code}
            </p>
            <p className="text-[var(--clinical-warning,#805600)] dark:text-[var(--clinical-amber,#d9a441)] font-bold text-center">
              {lang === 'ar'
                ? 'صالح 10 دقائق، لمرة واحدة فقط.'
                : 'Valid for 10 minutes, single use only.'}
            </p>
            <p className="text-[var(--clinical-muted,#657786)] leading-relaxed text-center">
              {lang === 'ar'
                ? 'أعطِ هذا الرمز للمستخدم المقصود فقط ليُنشئ رمز PIN الخاص به من شاشة تسجيل الدخول — ولا تشاركه مع أي شخص آخر، ولن يظهر مرة أخرى بعد إخفائه.'
                : 'Give this code only to the intended clinician so they can create their PIN from the sign-in screen — do not share it with anyone else. It will not be shown again once dismissed.'}
            </p>
          </div>
        )}
        {isSystemAdminSession && mintError && (
          <div className="p-3 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-danger-soft,#fff0ef)] border border-[var(--clinical-danger,#a52a24)]/30 text-[var(--clinical-danger,#a52a24)] dark:text-[var(--clinical-danger-soft,#fff0ef)] text-xs font-bold">
            {mintError}
          </div>
        )}

        {/* Users Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredUsers.map(userItem => {
            const isCurrentActive = activeUser?.id === userItem.id;
            const roleMeta = ROLE_LABELS[userItem.role];

            return (
              <div
                key={userItem.id}
                className={`p-4 sm:p-5 rounded-[var(--clinical-radius-card,16px)] border transition flex flex-col justify-between gap-4 ${
                  userItem.isPrimarySystemAdmin
                    ? 'bg-[var(--clinical-warning-soft,#fff5db)] border-[color-mix(in_srgb,var(--clinical-amber,#d9a441)_45%,transparent)] shadow-sm'
                    : isCurrentActive
                    ? 'bg-[var(--clinical-icon-box,#eaf0f8)]/40 border-[var(--clinical-blue,#2456a6)]/60'
                    : 'bg-[var(--clinical-surface,#ffffff)] border-[var(--clinical-border,#e3e0d8)]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-[var(--clinical-radius-card,16px)] flex items-center justify-center font-black text-sm shrink-0 ${
                          userItem.isPrimarySystemAdmin
                            ? 'bg-[var(--clinical-amber,#d9a441)] text-white shadow-sm'
                            : 'bg-[var(--clinical-blue,#2456a6)]/15 text-[var(--clinical-blue,#2456a6)] border border-[var(--clinical-blue,#2456a6)]/30'
                        }`}
                      >
                        {userItem.isPrimarySystemAdmin ? (
                          <Crown className="w-6 h-6" />
                        ) : (
                          <BadgeCheck className="w-6 h-6" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm sm:text-base text-[var(--clinical-text,#172b3a)] truncate">
                            {lang === 'ar' ? userItem.nameAr : userItem.nameEn}
                          </h4>
                          {userItem.isPrimarySystemAdmin && (
                            <span className="px-2 py-0.5 rounded-full bg-[var(--clinical-amber,#d9a441)] text-white text-[10px] font-black">
                              {lang === 'ar' ? 'مدير النظام الرئيسي' : 'Chief System Admin'}
                            </span>
                          )}
                          {isCurrentActive && (
                            <span className="px-2 py-0.5 rounded-full bg-[var(--clinical-icon-box,#eaf0f8)] text-[var(--clinical-blue,#2456a6)] border border-[var(--clinical-blue,#2456a6)]/30 text-[10px] font-bold">
                              {lang === 'ar' ? 'الجلسة النشطة الآن' : 'Active Session'}
                            </span>
                          )}
                          {isSystemAdminSession && !hasPin(userItem.id) && (
                            <span className="px-2 py-0.5 rounded-full bg-[color-mix(in_srgb,var(--clinical-amber,#d9a441)_20%,transparent)] text-[var(--clinical-warning,#805600)] dark:text-[var(--clinical-amber,#d9a441)] border border-[var(--clinical-amber,#d9a441)]/30 text-[10px] font-bold">
                              {lang === 'ar' ? 'بلا رمز PIN' : 'No PIN yet'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--clinical-muted,#657786)] truncate mt-0.5">
                          {lang === 'ar' ? userItem.titleAr : userItem.titleEn}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border shrink-0 ${roleMeta.badgeColor}`}
                    >
                      {lang === 'ar' ? roleMeta.labelAr : roleMeta.labelEn}
                    </span>
                  </div>

                  {/* Details Strip */}
                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)]/60 border border-[var(--clinical-divider,#e2e2dc)] text-[11px]">
                    <div>
                      <span className="text-[var(--clinical-muted,#657786)] block text-[10px]">
                        {lang === 'ar' ? 'القسم / الجناح:' : 'Department / Ward:'}
                      </span>
                      <span className="font-bold text-[var(--clinical-text,#172b3a)] truncate block">
                        {userItem.departmentWard}
                      </span>
                    </div>
                    <div>
                      <span className="text-[var(--clinical-muted,#657786)] block text-[10px]">
                        {lang === 'ar' ? 'الترخيص / البريد:' : 'Badge / Email:'}
                      </span>
                      <span className="font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums font-bold text-[var(--clinical-blue,#2456a6)] truncate block">
                        {userItem.licenseBadge}
                      </span>
                    </div>
                  </div>

                  {/* Permission Chips Preview */}
                  <div className="flex flex-wrap gap-1">
                    {userItem.permissions.map(permKey => (
                      <span
                        key={permKey}
                        className="px-2 py-0.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)] text-[10px] font-semibold"
                      >
                        {lang === 'ar'
                          ? PERMISSION_METADATA[permKey].labelAr.split('(')[0].trim()
                          : permKey}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3 border-t border-[var(--clinical-divider,#e2e2dc)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    {!isCurrentActive && (
                      <button
                        type="button"
                        onClick={() => {
                          // Phase 2 (H1): identity switching is NOT a one-click
                          // pointer change any more — it requires signing out
                          // and signing in as the other clinician with their
                          // PIN, so a signed-in user can never one-click into
                          // another account. This button explains that instead
                          // of switching the session.
                          setStatusBanner(
                            lang === 'ar'
                              ? `للتبديل إلى ${userItem.nameAr}: سجّل خروجك من زر «تسجيل الخروج» ثم ادخل برمز PIN الخاص به. لا يمكن التبديل بنقرة واحدة.`
                              : `To switch to ${userItem.nameEn}: sign out with the «Sign out» button, then sign in with that user's PIN. One-click switching is disabled.`
                          );
                        }}
                        className="px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-blue,#2456a6)] hover:brightness-95 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar' ? 'تفعيل كجلسة حالية' : 'Switch to User'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => { setSelectedUserForPerms(userItem.id); setAdminStep(2); }}
                      className={`px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] font-bold inline-flex items-center gap-1.5 cursor-pointer border ${
                        selectedUserForPerms === userItem.id
                          ? 'bg-[var(--clinical-navy,#173b57)] text-white border-transparent'
                          : 'bg-[var(--clinical-surface-subtle,#f8fafb)] text-[var(--clinical-text,#172b3a)] border-[var(--clinical-border,#e3e0d8)]'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar' ? 'إدارة الصلاحيات' : 'Permissions'}
                      </span>
                    </button>

                    {isSystemAdminSession && !hasPin(userItem.id) && (
                      <button
                        type="button"
                        disabled={mintingUserId === userItem.id}
                        onClick={() => void handleMintActivationCode(userItem)}
                        className="px-3 py-1.5 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-warning-soft,#fff5db)]0 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>
                          {mintingUserId === userItem.id
                            ? lang === 'ar'
                              ? 'جارٍ الإصدار...'
                              : 'Issuing...'
                            : lang === 'ar'
                              ? 'إصدار رمز تفعيل'
                              : 'Issue activation code'}
                        </span>
                      </button>
                    )}
                  </div>

                  {!userItem.isPrimarySystemAdmin && (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={userItem.status}
                        onChange={e =>
                          updateHospitalUser(userItem.id, {
                            status: e.target.value as HospitalUser['status']
                          })
                        }
                        className="px-2 py-1 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] text-[11px] font-bold"
                      >
                        <option value="on_duty">
                          {lang === 'ar' ? 'مناوب الآن (On Duty)' : 'On Duty'}
                        </option>
                        <option value="active">
                          {lang === 'ar' ? 'نشط (Active)' : 'Active'}
                        </option>
                        <option value="suspended">
                          {lang === 'ar' ? 'موقوف مؤقتاً' : 'Suspended'}
                        </option>
                      </select>

                      <button
                        type="button"
                        onClick={() => deleteHospitalUser(userItem.id)}
                        className="p-1.5 rounded-[var(--clinical-radius-box,10px)] text-rose-600 hover:bg-[var(--clinical-danger-soft,#fff0ef)] cursor-pointer"
                        title="Delete User"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      </>
      )}
      {adminStep === 2 && (
      <>
      {/* 4. Interactive RBAC Permissions Matrix for Selected User */}
      <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--clinical-divider,#e2e2dc)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-warning-soft,#fff5db)]0/15 text-[var(--clinical-warning,#805600)]">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm sm:text-base text-[var(--clinical-text,#172b3a)]">
                {lang === 'ar'
                  ? `تخصيص مصفوفة الصلاحيات الأمنية (RBAC) للمستخدم: ${targetPermUser.nameAr}`
                  : `Role-Based Access Control (RBAC) Permissions for: ${targetPermUser.nameEn}`}
              </h3>
              <p className="text-xs text-[var(--clinical-muted,#657786)]">
                {lang === 'ar'
                  ? 'انقر لتفعيل أو إيقاف أي صلاحية سريرية أو إدارية؛ مدير النظام (د. خالد الشرماني) يمتلك كافة الصلاحيات السيادية بشكل دائم.'
                  : 'Toggle granular clinical and administrative permissions. Primary System Admin Dr. Khaled Al-Shormani retains permanent sovereign access.'}
              </p>
            </div>
          </div>

          <select
            value={targetPermUser.id}
            onChange={e => setSelectedUserForPerms(e.target.value)}
            className="px-3 py-2 rounded-[var(--clinical-radius-box,10px)] bg-[var(--clinical-surface-subtle,#f8fafb)] border border-[var(--clinical-border,#e3e0d8)] text-xs font-extrabold"
          >
            {users.map(u => (
              <option key={u.id} value={u.id}>
                {lang === 'ar'
                  ? `${u.nameAr} (${ROLE_LABELS[u.role].labelAr})`
                  : `${u.nameEn} (${ROLE_LABELS[u.role].labelEn})`}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(Object.keys(PERMISSION_METADATA) as SystemPermissionKey[]).map(permKey => {
            const meta = PERMISSION_METADATA[permKey];
            const isGranted = targetPermUser.permissions.includes(permKey);
            const isLockedAdminPerm =
              Boolean(targetPermUser.isPrimarySystemAdmin) &&
              (permKey === 'FULL_ADMIN_ACCESS' || permKey === 'MANAGE_USERS_RBAC');

            return (
              <div
                key={permKey}
                onClick={() => {
                  if (!isLockedAdminPerm) {
                    toggleUserPermission(targetPermUser.id, permKey);
                  }
                }}
                className={`p-3.5 rounded-[var(--clinical-radius-box,10px)] border transition flex items-start justify-between gap-3 ${
                  isLockedAdminPerm ? 'cursor-not-allowed' : 'cursor-pointer'
                } ${
                  isGranted
                    ? 'bg-[var(--clinical-icon-box,#eaf0f8)] border-[var(--clinical-border,#e3e0d8)]/70'
                    : 'bg-[var(--clinical-surface-subtle,#f8fafb)]/40 border-[var(--clinical-border,#e3e0d8)] opacity-75'
                }`}
              >
                <div className="space-y-1">
                  <div className="font-bold text-xs text-[var(--clinical-text,#172b3a)] flex items-center gap-1.5">
                    {isLockedAdminPerm && <Lock className="w-3.5 h-3.5 text-[var(--clinical-amber,#d9a441)] shrink-0" />}
                    <span>{lang === 'ar' ? meta.labelAr : meta.labelEn}</span>
                  </div>
                  <p className="text-[11px] text-[var(--clinical-muted,#657786)]">
                    {lang === 'ar' ? meta.descAr : meta.descEn}
                  </p>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-[var(--clinical-radius-box,10px)] text-[10px] font-extrabold shrink-0 ${
                    isGranted
                      ? 'bg-[var(--clinical-blue,#2456a6)] text-white'
                      : 'bg-[var(--clinical-divider,#e2e2dc)] text-[var(--clinical-muted,#657786)]'
                  }`}
                >
                  {isGranted
                    ? lang === 'ar'
                      ? 'مفعّل ✓'
                      : 'Granted ✓'
                    : lang === 'ar'
                    ? 'غير مفعّل'
                    : 'Disabled'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      </>
      )}
      {adminStep === 3 && (
      <>
      {/* 5. System Audit Log */}
      <div className="bg-[var(--clinical-surface,#ffffff)] rounded-[var(--clinical-radius-card,16px)] p-4 sm:p-6 border border-[var(--clinical-border,#e3e0d8)] shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-[family-name:var(--clinical-font-display,serif)] font-bold text-sm sm:text-base text-[var(--clinical-text,#172b3a)] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--clinical-blue,#2456a6)]" />
            <span>
              {lang === 'ar'
                ? 'سجل الرقابة والأمان لعمليات النظام (System Security & Activity Audit Log)'
                : 'System Security & Administrative Audit Trail'}
            </span>
          </h3>
          <span className="text-[11px] font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[var(--clinical-muted,#657786)]">
            {auditLogs.length} {lang === 'ar' ? 'عملية موثقة' : 'Logged Events'}
          </span>
        </div>

        <div className="divide-y divide-[var(--clinical-divider,#e2e2dc)] max-h-64 overflow-y-auto text-xs">
          {auditLogs.map(entry => (
            <div key={entry.id} className="py-2.5 flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="font-bold text-[var(--clinical-text,#172b3a)]">
                  {lang === 'ar' ? entry.actionAr : entry.actionEn}
                </div>
                <div className="text-[11px] text-[var(--clinical-muted,#657786)]">
                  {lang === 'ar' ? 'بواسطة:' : 'By:'}{' '}
                  <strong className="text-[var(--clinical-blue,#2456a6)]">
                    {lang === 'ar' ? entry.actorNameAr : entry.actorNameEn}
                  </strong>
                </div>
              </div>
              <span className="font-[family-name:var(--clinical-font-numbers,sans-serif)] tabular-nums text-[10px] text-[var(--clinical-muted,#657786)] shrink-0">
                {new Date(entry.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      </div>
      </>
      )}

      <StepperNav
        current={adminStep}
        total={4}
        onBack={() => setAdminStep(step => Math.max(step - 1, 0))}
        onNext={() => setAdminStep(step => Math.min(step + 1, 3))}
        lang={lang}
      />
    </div>
  );
}
