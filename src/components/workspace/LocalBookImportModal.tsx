import { useEffect, useState, useRef } from 'react';
import { Language } from '../../types/clinical';
import {
  BookSyncProgress,
  KNOWN_BOOK_CATALOG,
  ingestLocalPdfFileAsFullBook,
  syncAllServerPreindexedBooks
} from '../../lib/fullBook/fullBookEngine';
import {
  BookImportJobRecord,
  BookProcessingStatus,
  SyncedFullBookRecord,
  getAllBookImportJobs,
  hydrateSyncedFullBooks,
  removeSyncedFullBook
} from '../../lib/fullBook/fullBookIdb';
import {
  OfflineVaultDiagnostics,
  getOfflineVaultDiagnostics,
  requestPersistentOfflineStorage,
  downloadOfflinePdfFromVault,
  verifyOfflineBookIntegrity,
  formatStorageBytes,
  subscribeOfflineNetworkStatus
} from '../../lib/fullBook/pdfOfflineStorageService';
import {
  X,
  CloudDownload,
  CheckCircle2,
  RefreshCw,
  FileUp,
  Trash2,
  AlertCircle,
  BookOpenCheck,
  ShieldCheck,
  Download,
  Wifi,
  WifiOff,
  Database,
  AlertTriangle,
  FileSearch,
  ClipboardList
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onBookSynced?: (record: SyncedFullBookRecord) => void;
}

export function getProcessingStatusBadgeMeta(
  status: BookProcessingStatus | undefined,
  lang: Language
): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case 'verified_complete':
      return {
        label: lang === 'ar' ? 'اكتملت معالجة الصفحات' : 'All Pages Processed',
        badgeClass:
          'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
      };
    case 'partially_complete':
      return {
        label: lang === 'ar' ? 'مكتمل جزئياً' : 'Partially Complete',
        badgeClass:
          'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
      };
    case 'needs_ocr':
      return {
        label: lang === 'ar' ? 'يحتاج إلى OCR' : 'Needs OCR',
        badgeClass:
          'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30'
      };
    case 'downloading':
      return {
        label: lang === 'ar' ? 'جارٍ التنزيل' : 'Downloading',
        badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30'
      };
    case 'extracting':
      return {
        label: lang === 'ar' ? 'جارٍ استخراج المحتوى' : 'Extracting Content',
        badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30'
      };
    case 'failed':
      return {
        label: lang === 'ar' ? 'فشل الاستيراد' : 'Import Failed',
        badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
      };
    case 'embedded_summary':
      return {
        label: lang === 'ar' ? 'ملخص مضمّن غير أصلي' : 'Non-Original Embedded Summary',
        badgeClass:
          'bg-purple-500/15 text-purple-800 dark:text-purple-300 border-purple-500/30'
      };
    case 'not_imported':
    default:
      return {
        label: lang === 'ar' ? 'لم يُستورد' : 'Not Imported',
        badgeClass:
          'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
      };
  }
}

export function LocalBookImportModal({
  isOpen,
  onClose,
  lang,
  onBookSynced
}: Props) {
  const [syncedBooks, setSyncedBooks] = useState<SyncedFullBookRecord[]>([]);
  const [importJobs, setImportJobs] = useState<BookImportJobRecord[]>([]);
  const [vaultDiag, setVaultDiag] = useState<OfflineVaultDiagnostics | null>(null);
  const [selectedReportBookId, setSelectedReportBookId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [selectedTargetBookId, setSelectedTargetBookId] = useState<string>('auto');
  const [activeProgress, setActiveProgress] = useState<BookSyncProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshVaultDiagnostics = async () => {
    const records = await hydrateSyncedFullBooks();
    setSyncedBooks(records);
    const jobs = await getAllBookImportJobs();
    setImportJobs(jobs);
    const diag = await getOfflineVaultDiagnostics();
    setVaultDiag(diag);
  };

  useEffect(() => {
    const unsubNet = subscribeOfflineNetworkStatus(online => {
      setIsOnline(online);
      void refreshVaultDiagnostics();
    });

    void refreshVaultDiagnostics();

    const handleUpdated = () => {
      void refreshVaultDiagnostics();
    };
    window.addEventListener('clinpharm-full-books-updated', handleUpdated);

    return () => {
      unsubNet();
      window.removeEventListener('clinpharm-full-books-updated', handleUpdated);
    };
  }, []);

  if (!isOpen) return null;

  const handleSyncFromServerVault = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const records = await syncAllServerPreindexedBooks(p => setActiveProgress(p), {
        forceReload: true
      });
      setActiveProgress(null);
      await refreshVaultDiagnostics();
      for (const rec of records) {
        onBookSynced?.(rec);
      }
      if (records.length > 0) {
        const totalPagesLoaded = records.reduce((s, r) => s + (r.totalPages || 0), 0);
        setSuccessMessage(
          lang === 'ar'
            ? `تم تحميل ${records.length} سجلات مراجع مفهرسة بالكامل (${totalPagesLoaded.toLocaleString()} صفحة إجمالًا) من خزنة الخادم. هذه الحالة تصف الفهرسة ولا تعني إعادة فحص بايتات PDF.`
            : `Loaded ${records.length} fully indexed reference records (${totalPagesLoaded.toLocaleString()} pages total) from the server vault. This describes indexing and does not recheck PDF bytes.`
        );
      } else {
        setErrorMessage(
          lang === 'ar'
            ? 'جاري تجهيز المراجع على الخادم، يرجى المحاولة بعد لحظات.'
            : 'Server vault is currently preparing the references, please try again shortly.'
        );
      }
    } catch (err: unknown) {
      setActiveProgress(null);
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to load books from server vault.'
      );
    }
  };

  const handleLocalFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        let targetId: string | undefined =
          selectedTargetBookId === 'auto' ? undefined : selectedTargetBookId;

        if (!targetId) {
          const matchedMapping = KNOWN_BOOK_CATALOG.find(m =>
            m.matchKeywords.some(kw => file.name.toLowerCase().includes(kw.toLowerCase()))
          );
          if (matchedMapping) {
            targetId = matchedMapping.bookId;
          }
        }

        const record = await ingestLocalPdfFileAsFullBook({
          file,
          targetBookId: targetId,
          onProgress: p => setActiveProgress(p)
        });

        await refreshVaultDiagnostics();
        const badgeMeta = getProcessingStatusBadgeMeta(record.processingStatus, lang);
        if (record.processingStatus === 'verified_complete') {
          setSuccessMessage(
            lang === 'ar'
              ? `[${badgeMeta.label}] فُهرست كل صفحات "${record.sourceFileName || record.fileName}" (${record.totalPages} صفحة • ${record.totalChapters} فصلًا).`
              : `[${badgeMeta.label}] Indexed all pages of "${record.sourceFileName || record.fileName}" (${record.totalPages} pages • ${record.totalChapters} chapters).`
          );
        } else {
          setErrorMessage(
            lang === 'ar'
              ? `[${badgeMeta.label}] تم استيراد "${record.sourceFileName || record.fileName}" (${record.extractedTextPageCount ?? 0} صفحة نصية، و${record.unprocessedPageCount ?? 0} صفحة تحتاج إلى OCR).`
              : `[${badgeMeta.label}] Imported "${record.sourceFileName || record.fileName}" (${record.extractedTextPageCount ?? 0} text pages, ${record.unprocessedPageCount ?? 0} pages needing OCR).`
          );
        }
        onBookSynced?.(record);
      }
    } catch (err: unknown) {
      await refreshVaultDiagnostics();
      setErrorMessage(err instanceof Error ? err.message : 'Failed to parse local PDF file.');
    } finally {
      setActiveProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleConfirmDeleteLocalCache = async (bookId: string) => {
    await removeSyncedFullBook(bookId);
    setConfirmDeleteBookId(null);
    await refreshVaultDiagnostics();
    setSuccessMessage(
      lang === 'ar'
        ? 'تم مسح النسخة المخزنة محلياً من المتصفح (IndexedDB).'
        : 'Removed cached book from browser IndexedDB storage.'
    );
  };

  const handleEnablePersistentStorage = async () => {
    const granted = await requestPersistentOfflineStorage();
    await refreshVaultDiagnostics();
    if (granted) {
      setSuccessMessage(
        lang === 'ar'
          ? 'تم تفعيل حماية التخزين الدائم (Persistent IndexedDB Storage).'
          : 'Persistent IndexedDB storage granted!'
      );
    } else {
      setErrorMessage(
        lang === 'ar'
          ? 'المتصفح يدير التخزين المحلي تلقائياً.'
          : 'Browser manages storage persistence automatically.'
      );
    }
  };

  const handleVerifyIntegrity = async (bookId: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);
    const res = await verifyOfflineBookIntegrity(bookId);
    if (res.isVerifiedOriginalPdf) {
      setSuccessMessage(lang === 'ar' ? res.messageAr : res.messageEn);
    } else {
      setErrorMessage(lang === 'ar' ? res.messageAr : res.messageEn);
    }
  };

  const handleDownloadOfflinePdf = async (bookId: string) => {
    const ok = await downloadOfflinePdfFromVault(bookId);
    if (!ok) {
      setErrorMessage(
        lang === 'ar'
          ? 'ملف الـ PDF الثنائي الأصلي غير مستورد بعد لهذا المرجع؛ قم باستيراده من جهازك.'
          : 'Original binary PDF has not been imported yet for this reference; import it from your device.'
      );
    }
  };

  const selectedBookForReport = selectedReportBookId
    ? syncedBooks.find(b => b.bookId === selectedReportBookId)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-5xl w-full max-h-[92vh] border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-400/30 flex items-center justify-center text-blue-300 shrink-0">
              <CloudDownload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base">
                {lang === 'ar'
                  ? 'استيراد وفهرسة مراجع PDF الطبية من جهازك'
                  : 'Medical PDF Reference Import, Indexing & Diagnostics'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'ar'
                  ? 'تمييز ملفات PDF المستوردة عن الملخصات المدمجة، وتتبع الصفحات النصية وOCR والجداول. بصمة SHA-256 المسجلة لا تعادل إعادة فحص بايتات الملف.'
                  : 'Separates imported PDFs from embedded summaries and tracks native text, OCR and tables. A stored SHA-256 value is not a recheck of PDF bytes.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Progress Banner */}
        {activeProgress && (
          <div className="px-5 py-3.5 bg-blue-950 text-blue-100 border-b border-blue-900 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />
                <span>
                  {activeProgress.stageNumber
                    ? `[Stage ${activeProgress.stageNumber}/10] `
                    : ''}
                  {activeProgress.message}
                </span>
              </span>
              {activeProgress.totalPages > 0 && (
                <span className="font-mono text-blue-300">
                  Page {activeProgress.currentPage} / {activeProgress.totalPages} (
                  {Math.round((activeProgress.currentPage / activeProgress.totalPages) * 100)}%)
                </span>
              )}
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-400 transition-all duration-200"
                style={{
                  width:
                    activeProgress.totalPages > 0
                      ? `${Math.max(
                          5,
                          Math.round(
                            (activeProgress.currentPage / activeProgress.totalPages) * 100
                          )
                        )}%`
                      : '40%'
                }}
              />
            </div>
          </div>
        )}

        {/* Status Messages */}
        {errorMessage && (
          <div className="mx-5 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMessage}</div>
          </div>
        )}

        {successMessage && (
          <div className="mx-5 mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1 font-semibold">{successMessage}</div>
          </div>
        )}

        {/* Confirmation Modal for Removing Local Cached Book */}
        {confirmDeleteBookId && (
          <div className="mx-5 mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="font-semibold text-amber-900 dark:text-amber-200">
              {lang === 'ar'
                ? 'هل أنت متأكد من إزالة النسخة المفهرسة محلياً لهذا الكتاب من ذاكرة المتصفح؟'
                : 'Are you sure you want to remove the locally cached index for this book?'}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleConfirmDeleteLocalCache(confirmDeleteBookId)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                {lang === 'ar' ? 'تأكيد الحذف المحلي' : 'Confirm Remove'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteBookId(null)}
                className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Section 0: IndexedDB Offline PDF Storage Vault Status & Quota Diagnostics */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/90 via-slate-900 to-slate-900 text-white border border-blue-900/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Database className="w-5 h-5 text-blue-400 shrink-0" />
                <div>
                  <div className="font-bold text-xs sm:text-sm flex items-center gap-2 flex-wrap">
                    <span>
                      {lang === 'ar'
                        ? 'تشخيص خزنة التخزين المحلي IndexedDB والتحقق من سلامة الكتب'
                        : 'IndexedDB Medical PDF Verification & Storage Diagnostics'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isOnline
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                      }`}
                    >
                      {isOnline ? (
                        <>
                          <Wifi className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'متصل بالإنترنت' : 'Online'}</span>
                        </>
                      ) : (
                        <>
                          <WifiOff className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'وضع عدم الاتصال' : 'Offline Mode'}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {lang === 'ar'
                      ? '«اكتملت معالجة الصفحات» تعني أن الفهرس يسجل معالجة كل الصفحات. لا تثبت سلامة الملف إلا عند توفر بايتات PDF ومطابقة التوقيع وبصمة SHA-256 معها؛ ولا تعني مراجعة سريرية.'
                      : '“All Pages Processed” means the index records page coverage. File integrity is established only when cached PDF bytes are available and both the %PDF- signature and SHA-256 match; this is not clinical review.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSyncFromServerVault()}
                  disabled={Boolean(activeProgress)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black cursor-pointer shadow-lg shadow-emerald-950/40"
                >
                  <CloudDownload className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'تحميل كافة المراجع الأصلية الكاملة (6 مراجع • 9,945 صفحة)'
                      : 'Load All Pre-Indexed Original PDFs (6 Books • 9,945 Pages)'}
                  </span>
                </button>

                {!vaultDiag?.isPersistentStorageGranted ? (
                  <button
                    type="button"
                    onClick={() => void handleEnablePersistentStorage()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-200 border border-blue-400/40 text-xs font-bold cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-blue-300" />
                    <span>
                      {lang === 'ar'
                        ? 'تفعيل التخزين الدائم غير القابل للمسح'
                        : 'Lock Persistent Offline Storage'}
                    </span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? 'التخزين الدائم محمي ومُفعّل'
                        : 'Persistent Offline Storage Protected'}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {vaultDiag && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80">
                  <div className="text-[10px] text-slate-400">
                    {lang === 'ar' ? 'سجلات PDF المستوردة المكتملة الفهرسة' : 'Fully Indexed Imported PDF Records'}
                  </div>
                  <div className="font-mono font-bold text-sm text-emerald-300 mt-0.5">
                    {vaultDiag.totalFullyIndexedOriginalPdfRecords}{' '}
                    <span className="text-[10px] font-normal text-slate-400">
                      ({vaultDiag.totalEmbeddedSummaries}{' '}
                      {lang === 'ar' ? 'ملخص مدمج' : 'summary'})
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80">
                  <div className="text-[10px] text-slate-400">
                    {lang === 'ar' ? 'إجمالي الصفحات المفهرسة' : 'Total Indexed Pages'}
                  </div>
                  <div className="font-mono font-bold text-sm text-blue-300 mt-0.5">
                    {vaultDiag.totalPagesCached.toLocaleString()}{' '}
                    <span className="text-[11px] font-normal text-slate-400">
                      ({vaultDiag.totalChaptersCached} {lang === 'ar' ? 'فصلاً' : 'Ch'})
                    </span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80">
                  <div className="text-[10px] text-slate-400">
                    {lang === 'ar' ? 'حجم الخزنة المحلية' : 'IndexedDB Vault Size'}
                  </div>
                  <div className="font-mono font-bold text-sm text-amber-300 mt-0.5">
                    {formatStorageBytes(vaultDiag.totalVaultBytes)}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80">
                  <div className="text-[10px] text-slate-400">
                    {lang === 'ar' ? 'سعة تخزين المتصفح المتاحة' : 'Browser Storage Quota'}
                  </div>
                  <div className="font-mono font-bold text-sm text-sky-300 mt-0.5">
                    {vaultDiag.browserQuotaBytes
                      ? `${formatStorageBytes(vaultDiag.browserUsageBytes || 0)} / ${formatStorageBytes(
                          vaultDiag.browserQuotaBytes
                        )}`
                      : lang === 'ar'
                      ? 'متاح بالكامل'
                      : 'Available'}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section 1: Direct Local PDF Import */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                {lang === 'ar'
                  ? '1. رفع ملف PDF أصلي من جهازك'
                  : '1. Direct Local PDF Import'}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {lang === 'ar'
                  ? 'ارفع ملف PDF الأصلي من جهازك مباشرة؛ يُفهرس ويُحفظ محلياً في IndexedDB للعمل دون اتصال.'
                  : 'Upload an original PDF file directly from your device; it is indexed and stored locally in IndexedDB for offline use.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={handleLocalFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => {
                  setSelectedTargetBookId('auto');
                  fileInputRef.current?.click();
                }}
                disabled={Boolean(activeProgress)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition cursor-pointer"
              >
                <FileUp className="w-4 h-4 text-blue-400" />
                <span>
                  {lang === 'ar'
                    ? 'رفع ملف PDF أصلي من جهازك'
                    : 'Import Original PDF from Device'}
                </span>
              </button>
            </div>
          </div>

          {/* Section 2: The 7 Core Reference Books & Their Explicit Verification Status */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <BookOpenCheck className="w-4 h-4 text-blue-700" />
                <span>
                  {lang === 'ar'
                    ? '2. حالة استيراد وفهرسة المراجع الطبية السبعة'
                    : '2. Reference Textbooks Import & Indexing Status'}
                </span>
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {KNOWN_BOOK_CATALOG.map(mapping => {
                const syncedRecord = syncedBooks.find(s => s.bookId === mapping.bookId);
                const vaultBook = vaultDiag?.books.find(b => b.bookId === mapping.bookId);
                const effectiveStatus: BookProcessingStatus = syncedRecord
                  ? syncedRecord.processingStatus ||
                    (syncedRecord.sourceType === 'embedded_synthetic'
                      ? 'embedded_summary'
                      : 'partially_complete')
                  : 'not_imported';
                const statusBadge = getProcessingStatusBadgeMeta(effectiveStatus, lang);

                return (
                  <div
                    key={mapping.bookId}
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      effectiveStatus === 'verified_complete'
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800'
                        : effectiveStatus === 'partially_complete' || effectiveStatus === 'needs_ocr'
                        ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
                        : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                          {lang === 'ar' ? mapping.titleAr : mapping.title}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {lang === 'ar' ? mapping.badgeAr : mapping.badge}
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 ${statusBadge.badgeClass}`}
                      >
                        {effectiveStatus === 'verified_complete' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        <span>{statusBadge.label}</span>
                      </span>
                    </div>

                    {syncedRecord && (
                      <div className="text-[11px] font-mono bg-slate-100/80 dark:bg-slate-900/70 px-2.5 py-2 rounded-lg space-y-1 border border-slate-200/70 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                            {syncedRecord.sourceFileName || syncedRecord.fileName}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {syncedRecord.sourceType !== 'embedded_synthetic' && (
                              <button
                                type="button"
                                onClick={() => void handleDownloadOfflinePdf(mapping.bookId)}
                                className="px-1.5 py-0.5 rounded bg-blue-700 hover:bg-blue-600 text-white text-[10px] font-sans font-bold inline-flex items-center gap-1 cursor-pointer"
                                title={
                                  vaultBook?.hasBinaryPdf
                                    ? 'Download cached original PDF'
                                    : 'Download original PDF or indexed text record'
                                }
                              >
                                <Download className="w-3 h-3" />
                                <span>{lang === 'ar' ? 'تنزيل' : 'PDF'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleVerifyIntegrity(mapping.bookId)}
                              className="px-1.5 py-0.5 rounded bg-emerald-700/20 hover:bg-emerald-700/30 text-emerald-800 dark:text-emerald-200 text-[10px] font-sans font-bold cursor-pointer"
                            >
                              {lang === 'ar' ? 'فحص' : 'Verify'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedReportBookId(
                                  selectedReportBookId === mapping.bookId ? null : mapping.bookId
                                )
                              }
                              className="px-1.5 py-0.5 rounded bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-800 dark:text-indigo-200 text-[10px] font-sans font-bold cursor-pointer"
                            >
                              {lang === 'ar' ? 'تقرير' : 'Report'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBookId(mapping.bookId)}
                              className="text-rose-600 hover:text-rose-500 p-1 shrink-0 cursor-pointer"
                              title="Remove local cached copy"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-[10px] text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                          <div>
                            {lang === 'ar' ? 'الصفحات الأصلية:' : 'Total Pages:'}{' '}
                            <strong className="text-slate-900 dark:text-white">
                              {syncedRecord.originalPageCount ?? syncedRecord.totalPages}
                            </strong>
                          </div>
                          <div>
                            {lang === 'ar' ? 'نص أصلي:' : 'Native Text:'}{' '}
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              {syncedRecord.extractedTextPageCount ?? 0}
                            </strong>
                          </div>
                          <div>
                            {lang === 'ar' ? 'صفحات OCR:' : 'OCR Pages:'}{' '}
                            <strong className="text-sky-700 dark:text-sky-400">
                              {syncedRecord.ocrPageCount ?? 0}
                            </strong>
                          </div>
                          <div>
                            {lang === 'ar' ? 'غير معالجة:' : 'Needs OCR:'}{' '}
                            <strong
                              className={
                                (syncedRecord.unprocessedPageCount ?? 0) > 0
                                  ? 'text-rose-600 font-bold'
                                  : 'text-slate-500'
                              }
                            >
                              {syncedRecord.unprocessedPageCount ?? 0}
                            </strong>
                          </div>
                        </div>

                        {syncedRecord.sha256 && (
                          <div className="text-[9px] text-slate-500 truncate">
                            SHA-256: {syncedRecord.sha256} • Source: {syncedRecord.sourceType}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Local PDF import targeted at this book */}
                    <button
                      type="button"
                      disabled={Boolean(activeProgress)}
                      onClick={() => {
                        setSelectedTargetBookId(mapping.bookId);
                        fileInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <FileUp className="w-3.5 h-3.5" />
                      <span>
                        {syncedRecord && syncedRecord.sourceType !== 'embedded_synthetic'
                          ? lang === 'ar'
                            ? 'إعادة استيراد PDF من الجهاز'
                            : 'Re-Import PDF from Device'
                          : lang === 'ar'
                          ? 'استيراد PDF الأصلي من الجهاز'
                          : 'Import Original PDF from Device'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Book Detailed Diagnostic Report Drawer */}
          {selectedBookForReport && (
            <div className="p-4 rounded-2xl bg-slate-900 text-slate-100 border border-blue-600/40 space-y-3 text-xs font-mono">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2 font-sans font-bold text-blue-300">
                  <FileSearch className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? `تقرير التحقق التشخيصي للكتاب: ${selectedBookForReport.displayTitle || selectedBookForReport.fileName}`
                      : `Diagnostic Verification Report: ${selectedBookForReport.displayTitle || selectedBookForReport.fileName}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReportBookId(null)}
                  className="text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div>Source File: {selectedBookForReport.sourceFileName || selectedBookForReport.fileName}</div>
                <div>Source Type: {selectedBookForReport.sourceType}</div>
                <div>Status: {selectedBookForReport.processingStatus}</div>
                <div>File Size: {formatStorageBytes(selectedBookForReport.fileSize)}</div>
                <div>Original Pages: {selectedBookForReport.originalPageCount ?? selectedBookForReport.totalPages}</div>
                <div>Processed Pages: {selectedBookForReport.processedPageCount ?? 0}</div>
                <div>Native Text Pages: {selectedBookForReport.extractedTextPageCount ?? 0}</div>
                <div>OCR Pages: {selectedBookForReport.ocrPageCount ?? 0}</div>
                <div>Unprocessed/Needs OCR: {selectedBookForReport.unprocessedPageCount ?? 0}</div>
                <div>Blank Pages: {selectedBookForReport.blankPageCount ?? 0}</div>
                <div>Chapters: {selectedBookForReport.totalChapters}</div>
                <div>Tables Extracted: {selectedBookForReport.structuredTables?.length ?? 0}</div>
              </div>
              <div className="text-[10px] text-slate-400 break-all">
                SHA-256: {selectedBookForReport.sha256 || 'N/A'}
              </div>
              {selectedBookForReport.diagnosticReport?.warnings &&
                selectedBookForReport.diagnosticReport.warnings.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-950/60 border border-amber-800 text-amber-200 text-[10px] space-y-1 max-h-32 overflow-y-auto">
                    <div className="font-bold">Warnings ({selectedBookForReport.diagnosticReport.warnings.length}):</div>
                    {selectedBookForReport.diagnosticReport.warnings.slice(0, 15).map((w, idx) => (
                      <div key={idx}>• {w}</div>
                    ))}
                  </div>
                )}
            </div>
          )}

          {/* Section 3: Recent Import Jobs Log */}
          {importJobs.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-blue-700" />
                <span>
                  {lang === 'ar'
                    ? 'سجل مهام الاستيراد والتشخيص (Import Jobs Audit Log)'
                    : 'Recent PDF Import Jobs & Verification Audit Log'}
                </span>
              </h3>
              <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 text-[11px] font-mono">
                {importJobs.slice(0, 8).map(job => {
                  const badge = getProcessingStatusBadgeMeta(job.jobStatus, lang);
                  return (
                    <div
                      key={job.id}
                      className="px-3 py-2 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {job.sourceFileName}
                        </span>{' '}
                        <span className="text-slate-400">
                          ({job.sourceType} • {formatStorageBytes(job.fileSize)})
                        </span>
                        {job.safeErrorMessage && (
                          <div className="text-rose-600 text-[10px]">{job.safeErrorMessage}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500">
                          Text: {job.extractedTextPageCount}/{job.originalPageCount} • OCR:{' '}
                          {job.ocrPageCount} • Unprocessed: {job.unprocessedPageCount} • Tables:{' '}
                          {job.tablesSavedCount}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-sans font-bold ${badge.badgeClass}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
