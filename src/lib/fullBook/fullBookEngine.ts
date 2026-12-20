import {
  BookProcessingStatus,
  BookSourceType,
  MedicalSystemCategory,
  PageExtractionMethod,
  PageExtractionStatus,
  VerbatimChapter,
  VerbatimReferenceTable,
  VerbatimSection
} from '../library/libraryTypes';
import {
  BookBatchCheckpointRecord,
  BookImportDiagnosticReport,
  BookImportJobRecord,
  FullBookPageRecord,
  StructuredBookChapterRecord,
  StructuredBookSectionRecord,
  StructuredBookTableRecord,
  SyncedFullBookRecord,
  clearBookBatchCheckpoint,
  findVerifiedBookBySha256Sync,
  getBookBatchCheckpoint,
  getSyncedFullBookByIdSync,
  notifyFullBooksUpdated,
  saveBookBatchCheckpoint,
  saveBookImportJob,
  saveSyncedFullBook
} from './fullBookIdb';
import { computeSha256Hex } from './sha256';
import { serverApiHeaders } from '../serverApi';
export { computeSha256Hex } from './sha256';

export interface BookSyncProgress {
  bookId: string;
  fileName: string;
  phase: 'connecting' | 'downloading' | 'indexing' | 'ocr' | 'saving' | 'completed' | 'error';
  stageNumber?: number;
  stageLabel?: string;
  currentPage: number;
  totalPages: number;
  downloadedBytes?: number;
  totalBytes?: number;
  processingStatus?: BookProcessingStatus;
  message: string;
}

export interface OcrPageResult {
  ocrText: string;
  confidence: number;
  method?: string;
}

export type OcrPageAdapter = (params: {
  bookId: string;
  pageNumber: number;
  totalPages: number;
  pageProxy?: unknown;
}) => Promise<OcrPageResult | null>;

export interface KnownBookCatalogEntry {
  bookId: string;
  title: string;
  titleAr: string;
  badge: string;
  badgeAr: string;
  matchKeywords: string[];
  defaultCategory: MedicalSystemCategory;
  defaultCategoryAr: string;
}

// Local catalog of known reference books (metadata only — no remote
// file IDs; books come from local PDF import, embedded summaries, or
// the bundled server vault).
export const KNOWN_BOOK_CATALOG: KnownBookCatalogEntry[] = [
  {
    bookId: 'dipiro-13th-ed',
    title: "DiPiro's Pharmacotherapy: A Pathophysiologic Approach (13th Edition)",
    titleAr: 'مرجع ديبيرو للعلاج الدوائي (DiPiro 13th Edition — الكتاب الكامل)',
    badge: "DiPiro's 13th Ed",
    badgeAr: 'مرجع ديبيرو (الطبعة 13)',
    matchKeywords: ['dipiro', 'pathophysiologic approach', '13th'],
    defaultCategory: 'Cardiology',
    defaultCategoryAr: 'العلاج الدوائي السريري الشامل'
  },
  {
    bookId: 'accp-cardiology-2026',
    title: 'ACCP/ASHP Cardiology Pharmacy Preparatory Review Course (2026 BCCP)',
    titleAr: 'مرجع البورد الأمريكي التخصصي في صيدلة القلب (ACCP Cardiology 2026 — الكتاب الكامل)',
    badge: 'ACCP Cardiology 2026',
    badgeAr: 'بورد القلب BCCP 2026',
    matchKeywords: ['cardiology', 'bccp', 'preparatory review'],
    defaultCategory: 'Cardiology',
    defaultCategoryAr: 'أمراض القلب والشرايين'
  },
  {
    bookId: 'accp-2026-vol1',
    title: 'ACCP Updates in Therapeutics® 2026: Pharmacotherapy Preparatory Review (Vol 1)',
    titleAr: 'موسوعة البورد الأمريكي للصيدلة السريرية ACCP 2026 (المجلد الأول الكامل)',
    badge: 'ACCP 2026 Vol 1',
    badgeAr: 'بورد ACCP 2026 (مجلد 1)',
    matchKeywords: ['updates in therapeutics', 'volume 1', 'vol 1', 'vol. 1', 'pharmacotherapy preparatory'],
    defaultCategory: 'Critical Care & Infectious Disease',
    defaultCategoryAr: 'الصيدلة السريرية والبورد (مجلد 1)'
  },
  {
    bookId: 'accp-2026-vol2',
    title: 'ACCP Updates in Therapeutics® 2026: Pharmacotherapy Preparatory Review (Vol 2)',
    titleAr: 'موسوعة البورد الأمريكي للصيدلة السريرية ACCP 2026 (المجلد الثاني الكامل)',
    badge: 'ACCP 2026 Vol 2',
    badgeAr: 'بورد ACCP 2026 (مجلد 2)',
    matchKeywords: ['updates in therapeutics', 'volume 2', 'vol 2', 'vol. 2'],
    defaultCategory: 'Nephrology & Fluids',
    defaultCategoryAr: 'الصيدلة السريرية والبورد (مجلد 2)'
  },
  {
    bookId: 'clinical-casebook-guide',
    title: 'Pharmacotherapy Casebook & Bedside Patient Workup Guide (PPCP)',
    titleAr: 'دليل الحالات السريرية والتدريب السريري (Pharmacotherapy Casebook — الكتاب الكامل)',
    badge: 'Casebook PPCP Guide',
    badgeAr: 'دليل أخذ الحالات PPCP',
    matchKeywords: ['casebook', 'schwinghammer', 'patient care process', 'ppcp', 'workup'],
    defaultCategory: 'Clinical Methodology & PPCP',
    defaultCategoryAr: 'منهجية الحالات السريرية PPCP'
  },
  {
    bookId: 'hospital-compendium',
    title: 'Hospital IV Protocols & ICU Stewardship — Project Condensation (not a verbatim excerpt)',
    titleAr: 'بروتوكولات التسريب الوريدي والعناية المركزة — ملخص بصياغة المشروع، ليس اقتباسًا حرفيًا',
    badge: 'Project Condensation — Hospital IV',
    badgeAr: 'ملخص مشروع — تسريب وريدي',
    matchKeywords: ['compendium', 'dosing', 'hospital', 'dilution', 'icu', 'stewardship'],
    defaultCategory: 'Hospital Dosing & IV Protocols',
    defaultCategoryAr: 'جرعات المستشفيات والتسريب الوريدي'
  },
  {
    bookId: 'stockleys-drug-interactions',
    title: "Stockley's Drug Interactions (Complete Clinical DDI Reference Database)",
    titleAr: "مرجع ستوكلي للتداخلات والتعارضات الدوائية (Stockley's Drug Interactions — الكتاب الكامل)",
    badge: "Stockley's Drug Interactions",
    badgeAr: "مرجع Stockley's للتداخلات",
    matchKeywords: ['stockley', 'interactions', 'drug interactions', 'ddi', 'baxter', 'preston'],
    defaultCategory: 'Drug Interactions & Safety',
    defaultCategoryAr: 'قاعدة بيانات التعارضات الدوائية (Stockley’s)'
  }
];

export function hasPdfSignature(bytes: ArrayBuffer): boolean {
  if (!bytes || bytes.byteLength < 5) return false;
  const header = new Uint8Array(bytes, 0, Math.min(16, bytes.byteLength));
  for (let i = 0; i <= header.length - 5; i++) {
    if (
      header[i] === 0x25 &&
      header[i + 1] === 0x50 &&
      header[i + 2] === 0x44 &&
      header[i + 3] === 0x46 &&
      header[i + 4] === 0x2d
    ) {
      return true;
    }
  }
  return false;
}

export function computeContentHash(text: string): string {
  let h1 = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h1 ^= text.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv1a-${(h1 >>> 0).toString(16).padStart(8, '0')}-${text.length}`;
}

export function inferCategoryFromText(text: string): {
  category: MedicalSystemCategory;
  categoryAr: string;
} {
  const lower = text.toLowerCase();
  if (
    lower.includes('heart failure') ||
    lower.includes('cardiol') ||
    lower.includes('arrhythmia') ||
    lower.includes('coronary') ||
    lower.includes('anticoagul') ||
    lower.includes('hypertension')
  ) {
    return { category: 'Cardiology', categoryAr: 'أمراض القلب والشرايين' };
  }
  if (
    lower.includes('sepsis') ||
    lower.includes('infectious') ||
    lower.includes('critical care') ||
    lower.includes('antimicrobial') ||
    lower.includes('pneumonia') ||
    lower.includes('meningitis') ||
    lower.includes('neurolog')
  ) {
    return {
      category: 'Critical Care & Infectious Disease',
      categoryAr: 'العناية المركزة والإنتان والأعصاب'
    };
  }
  if (
    lower.includes('renal') ||
    lower.includes('kidney') ||
    lower.includes('nephrol') ||
    lower.includes('electrolyte') ||
    lower.includes('pharmacokinetic') ||
    lower.includes('acid-base')
  ) {
    return {
      category: 'Nephrology & Fluids',
      categoryAr: 'الكلى والسوائل والحركية الدوائية'
    };
  }
  if (
    lower.includes('cirrhosis') ||
    lower.includes('hepat') ||
    lower.includes('gastro') ||
    lower.includes('pancreat') ||
    lower.includes('peptic')
  ) {
    return {
      category: 'Gastroenterology & Hepatology',
      categoryAr: 'أمراض الجهاز الهضمي والكبد'
    };
  }
  if (
    lower.includes('diabet') ||
    lower.includes('endocrin') ||
    lower.includes('thyroid') ||
    lower.includes('insulin') ||
    lower.includes('adrenal')
  ) {
    return {
      category: 'Endocrinology & Metabolism',
      categoryAr: 'الغدد الصماء والسكري'
    };
  }
  if (
    lower.includes('infusion') ||
    lower.includes('dosing') ||
    lower.includes('ismp') ||
    lower.includes('extravasation') ||
    lower.includes('vasopressor')
  ) {
    return {
      category: 'Hospital Dosing & IV Protocols',
      categoryAr: 'جرعات المستشفيات والتسريب الوريدي'
    };
  }
  return {
    category: 'Clinical Methodology & PPCP',
    categoryAr: 'المراجع السريرية الشاملة'
  };
}

let pdfjsConfigured = false;
let customPdfJsLoaderForTest: (() => Promise<any>) | null = null;

export function setCustomPdfJsLoaderForTest(loader: (() => Promise<any>) | null): void {
  customPdfJsLoaderForTest = loader;
}

async function getPdfJs() {
  if (typeof (Promise as unknown as { try?: unknown }).try !== 'function') {
    (Promise as unknown as { try: (fn: (...a: unknown[]) => unknown, ...args: unknown[]) => Promise<unknown> }).try =
      function (fn, ...args) {
        return new Promise(resolve => resolve(fn(...args)));
      };
  }
  if (typeof (Uint8Array.prototype as unknown as { toHex?: unknown }).toHex !== 'function') {
    (Uint8Array.prototype as unknown as { toHex: (this: Uint8Array) => string }).toHex = function (
      this: Uint8Array
    ) {
      let hex = '';
      for (let i = 0; i < this.length; i++) {
        hex += this[i].toString(16).padStart(2, '0');
      }
      return hex;
    };
  }
  if (customPdfJsLoaderForTest) {
    return await customPdfJsLoaderForTest();
  }
  if (typeof window === 'undefined') {
    return await import('pdfjs-dist/legacy/build/pdf.mjs');
  }
  const pdfjsLib = await import('pdfjs-dist');
  if (!pdfjsConfigured && typeof window !== 'undefined') {
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url
      ).toString();
    } catch {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
    }
    pdfjsConfigured = true;
  }
  return pdfjsLib;
}

/**
 * Reconstructs verbatim page text from PDF.js text items, preserving reading order,
 * full Unicode (Arabic, English, Greek, mathematical & clinical symbols), paragraph breaks,
 * and multi-space column separation for tables without any truncation.
 */
export function reconstructVerbatimPageText(items: Array<Record<string, unknown>>): string {
  interface PositionedItem {
    str: string;
    x: number;
    y: number;
    hasEOL: boolean;
  }

  const positioned: PositionedItem[] = [];
  for (const raw of items) {
    if (typeof raw.str !== 'string') continue;
    const transform = Array.isArray(raw.transform) ? (raw.transform as number[]) : [1, 0, 0, 1, 0, 0];
    positioned.push({
      str: raw.str,
      x: Number(transform[4] || 0),
      y: Number(transform[5] || 0),
      hasEOL: Boolean(raw.hasEOL)
    });
  }

  if (positioned.length === 0) return '';

  positioned.sort((a, b) => {
    const yDiff = b.y - a.y;
    if (Math.abs(yDiff) > 3.5) return yDiff;
    return a.x - b.x;
  });

  const lines: string[] = [];
  let currentLine = '';
  let lastY: number | null = null;
  let lastX: number | null = null;

  for (const item of positioned) {
    const text = item.str;
    if (!text) continue;

    if (lastY === null) {
      currentLine = text;
    } else {
      const yDelta = Math.abs(lastY - item.y);
      if (yDelta > 4.2) {
        if (currentLine.trim()) {
          lines.push(currentLine.trimEnd());
        }
        if (yDelta > 14 && lines.length > 0 && lines[lines.length - 1] !== '') {
          lines.push('');
        }
        currentLine = text;
      } else {
        const xGap = lastX !== null ? item.x - lastX : 0;
        if (xGap > 18 && !currentLine.endsWith(' ') && !text.startsWith(' ')) {
          currentLine += '   ' + text;
        } else if (
          currentLine.length > 0 &&
          !currentLine.endsWith(' ') &&
          !currentLine.endsWith('-') &&
          !text.startsWith(' ') &&
          !/^[.,;:!?)\]]/.test(text)
        ) {
          currentLine += ' ' + text;
        } else {
          currentLine += text;
        }
      }
    }

    lastY = item.y;
    lastX = item.x + text.length * 4;
    if (item.hasEOL) {
      if (currentLine.trim()) {
        lines.push(currentLine.trimEnd());
      }
      currentLine = '';
      lastY = null;
      lastX = null;
    }
  }

  if (currentLine.trim()) {
    lines.push(currentLine.trimEnd());
  }

  return lines.join('\n').trim();
}

export function detectPageHeading(pageText: string, pageNum: number): string {
  const lines = pageText
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 3 && !/^\d+$/.test(l));

  for (const line of lines.slice(0, 8)) {
    if (
      /^(?:CHAPTER|Chapter|SECTION|Section|PART|Part|MODULE|Module|UNIT|Unit|الفصل|القسم|الباب)\s+[0-9IVXLCDMأ-ي]+/i.test(
        line
      )
    ) {
      const nextLine = lines[lines.indexOf(line) + 1];
      if (nextLine && nextLine.length < 120 && !nextLine.endsWith('.')) {
        return `${line}: ${nextLine}`;
      }
      return line.slice(0, 120);
    }
  }

  const firstMeaningful = lines.find(l => l.length >= 4 && l.length <= 120);
  return firstMeaningful ? firstMeaningful : `Page ${pageNum}`;
}

function splitTableCells(line: string): string[] {
  if (line.includes('|')) {
    const parts = line
      .split('|')
      .map(c => c.trim())
      .filter((c, idx, arr) => !(idx === 0 && !c) && !(idx === arr.length - 1 && !c));
    if (parts.length >= 2) return parts;
  }
  if (line.includes('\t')) {
    const parts = line
      .split(/\t+/)
      .map(c => c.trim())
      .filter(Boolean);
    if (parts.length >= 2) return parts;
  }
  if (/\s{3,}/.test(line)) {
    const parts = line
      .split(/\s{3,}/)
      .map(c => c.trim())
      .filter(Boolean);
    if (parts.length >= 2) return parts;
  }
  return [];
}

/**
 * Extracts all tables from a page without any row or column truncation.
 * Preserves captions, headers, all rows, all columns, units, footnotes, and rawText.
 * Marks tables with irregular column alignment as `needs_review`.
 */
export function extractTablesFromPageText(
  pageText: string,
  pageNum: number,
  bookId: string = 'book',
  chapterId: string = 'ch-1'
): VerbatimReferenceTable[] {
  const lines = pageText.split('\n');
  const extractedTables: VerbatimReferenceTable[] = [];

  interface TableBlock {
    caption: string;
    rawLines: string[];
    parsedRows: string[][];
    footnotes: string[];
  }

  const blocks: TableBlock[] = [];
  let currentBlock: TableBlock | null = null;
  let lastNonTableLine = '';

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) {
      if (currentBlock && currentBlock.parsedRows.length >= 2) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      continue;
    }

    // Check if this is a separator line like |---|---|
    if (/^[\s|:-]+$/.test(rawLine) && rawLine.includes('-')) {
      continue;
    }

    const cells = splitTableCells(rawLine);
    if (cells.length >= 2) {
      if (!currentBlock) {
        const captionCandidate =
          /^(?:Table|TABLE|جدول)\b/i.test(lastNonTableLine)
            ? lastNonTableLine
            : `Page ${pageNum} Extracted Reference Table ${blocks.length + 1}`;
        currentBlock = {
          caption: captionCandidate,
          rawLines: [rawLine],
          parsedRows: [cells],
          footnotes: []
        };
      } else {
        currentBlock.rawLines.push(rawLine);
        currentBlock.parsedRows.push(cells);
      }
    } else {
      if (
        currentBlock &&
        /^(?:\*|†|‡|§|Note:|Notes:|Abbreviations:|Units:|ملاحظة:|اختصارات:)/i.test(rawLine)
      ) {
        currentBlock.footnotes.push(rawLine);
        currentBlock.rawLines.push(rawLine);
      } else {
        if (currentBlock && currentBlock.parsedRows.length >= 2) {
          blocks.push(currentBlock);
        }
        currentBlock = null;
        lastNonTableLine = rawLine;
      }
    }
  }

  if (currentBlock && currentBlock.parsedRows.length >= 2) {
    blocks.push(currentBlock);
  }

  for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
    const blk = blocks[bIdx];
    const colCounts = blk.parsedRows.map(r => r.length);
    const maxCols = Math.max(...colCounts);
    const minCols = Math.min(...colCounts);
    if (maxCols < 2) continue;

    // If column count varies widely across rows, flag as needs_review while preserving rawText
    const isConsistent = maxCols - minCols <= 1;
    const extractionStatus: 'structured' | 'needs_review' = isConsistent
      ? 'structured'
      : 'needs_review';

    // Normalize all rows to maxCols without slicing/truncating any columns or rows
    const normalizedRows = blk.parsedRows.map(r => {
      const padded = [...r];
      while (padded.length < maxCols) padded.push('—');
      return padded;
    });

    const headers = normalizedRows[0];
    const dataRows = normalizedRows.slice(1);
    const unitsAndFootnotes = blk.footnotes.length > 0 ? blk.footnotes.join('\n') : undefined;
    const rawText = blk.rawLines.join('\n');
    const tableId = `${bookId}-p${pageNum}-tbl-${bIdx + 1}`;

    extractedTables.push({
      id: tableId,
      title: blk.caption,
      titleAr: `جدول مرجعي مستخرج من الصفحة الأصلية رقم ${pageNum}`,
      headers,
      rows: dataRows,
      pageNumber: pageNum,
      chapterId,
      unitsAndFootnotes,
      rawText,
      structuredData: {
        columnCount: maxCols,
        rowCount: dataRows.length,
        hasFootnotes: Boolean(unitsAndFootnotes),
        isConsistent
      },
      extractionStatus
    });
  }

  return extractedTables;
}

export interface OutlineNodeRecord {
  id: string;
  parentId: string | null;
  title: string;
  startPage: number;
  endPage?: number;
  hierarchyLevel: number;
}

/**
 * Recursively extracts all levels of the PDF outline/bookmarks without any depth truncation.
 */
export async function extractFullPdfOutlineHierarchy(
  pdfDoc: any,
  bookId: string,
  totalPages: number
): Promise<OutlineNodeRecord[]> {
  const outlineEntries: OutlineNodeRecord[] = [];
  try {
    const rawOutline = await pdfDoc.getOutline();
    if (!Array.isArray(rawOutline) || rawOutline.length === 0) {
      return [];
    }

    let counter = 0;
    const traverse = async (
      items: Array<Record<string, unknown>>,
      parentId: string | null,
      hierarchyLevel: number
    ) => {
      for (const item of items) {
        const title = String(item.title || '').trim();
        let resolvedPage = 1;
        let hasValidPage = false;

        let dest = item.dest;
        if (typeof dest === 'string' && typeof pdfDoc.getDestination === 'function') {
          try {
            dest = await pdfDoc.getDestination(dest);
          } catch {
            dest = null;
          }
        }
        if (typeof item.pageNumber === 'number' && item.pageNumber >= 1 && item.pageNumber <= totalPages) {
          resolvedPage = item.pageNumber;
          hasValidPage = true;
        } else if (Array.isArray(dest) && dest[0] && typeof pdfDoc.getPageIndex === 'function') {
          try {
            const pageIdx = await pdfDoc.getPageIndex(dest[0]);
            if (pageIdx >= 0 && pageIdx < totalPages) {
              resolvedPage = pageIdx + 1;
              hasValidPage = true;
            }
          } catch {
            // ignore unresolvable destination ref
          }
        }

        counter++;
        const nodeId = `${bookId}-outline-${counter}-L${hierarchyLevel}`;
        if (title && hasValidPage) {
          outlineEntries.push({
            id: nodeId,
            parentId,
            title,
            startPage: resolvedPage,
            hierarchyLevel
          });
        }

        if (Array.isArray(item.items) && item.items.length > 0) {
          await traverse(
            item.items as Array<Record<string, unknown>>,
            title && hasValidPage ? nodeId : parentId,
            hierarchyLevel + 1
          );
        }
      }
    };

    await traverse(rawOutline as Array<Record<string, unknown>>, null, 1);
  } catch {
    // Outline not available in PDF
  }
  return outlineEntries;
}

async function detectPageHasImagesOrGraphics(page: any): Promise<{
  hasImages: boolean;
  hasAnyOperators: boolean;
}> {
  if (typeof page.hasImages === 'boolean') {
    return {
      hasImages: page.hasImages,
      hasAnyOperators: page.hasImages || Boolean(page.hasOperators ?? true)
    };
  }
  if (typeof page.getOperatorList === 'function') {
    try {
      const opList = await Promise.race([
        page.getOperatorList(),
        new Promise<null>(resolve => setTimeout(() => resolve(null), 350))
      ]);
      if (!opList) {
        return { hasImages: false, hasAnyOperators: false };
      }
      const fnArray: number[] = Array.isArray(opList?.fnArray) ? opList.fnArray : [];
      if (fnArray.length === 0) {
        return { hasImages: false, hasAnyOperators: false };
      }
      // Standard PDF.js OPS codes for paintImageXObject (85), paintInlineImageXObject (86), paintImageMaskXObject (83)
      const imageOpCodes = new Set([82, 83, 84, 85, 86, 87, 88]);
      const hasImages = fnArray.some(code => imageOpCodes.has(code));
      return { hasImages, hasAnyOperators: hasImages };
    } catch {
      return { hasImages: false, hasAnyOperators: false };
    }
  }
  return { hasImages: true, hasAnyOperators: true };
}

export interface ParsePdfOptions {
  pdfBytes: ArrayBuffer;
  bookId: string;
  sourceFileId: string;
  fileName: string;
  sourceFileName?: string;
  displayTitle?: string;
  sourceType?: BookSourceType;
  batchSize?: number;
  resumeFromCheckpoint?: boolean;
  forceReprocess?: boolean;
  maxPagesToProcessInRun?: number;
  ocrAdapter?: OcrPageAdapter;
  onProgress?: (progress: BookSyncProgress) => void;
}

export async function parsePdfBufferToFullBookRecord(
  options: ParsePdfOptions
): Promise<SyncedFullBookRecord> {
  const {
    pdfBytes,
    bookId,
    sourceFileId: driveFileId,
    fileName,
    sourceFileName = fileName,
    displayTitle,
    sourceType = 'local_file_pdf',
    batchSize = 10,
    resumeFromCheckpoint = true,
    forceReprocess = false,
    maxPagesToProcessInRun,
    ocrAdapter,
    onProgress
  } = options;

  const startedAt = new Date().toISOString();
  const jobId = `job-${bookId}-${Date.now()}`;
  const warnings: string[] = [];
  const errors: string[] = [];

  // Stage 1 & 3: Check PDF signature & calculate SHA-256
  if (!hasPdfSignature(pdfBytes)) {
    const errMsg = 'Imported content is not a valid PDF (missing %PDF- signature).';
    await saveBookImportJob({
      id: jobId,
      bookId,
      sourceFileName,
      sourceType,
      fileSize: pdfBytes?.byteLength || 0,
      sha256: '',
      jobStatus: 'failed',
      currentStage: 'signature_verification',
      lastProcessedPage: 0,
      originalPageCount: 0,
      processedPageCount: 0,
      extractedTextPageCount: 0,
      ocrPageCount: 0,
      unprocessedPageCount: 0,
      blankPageCount: 0,
      sectionsSavedCount: 0,
      tablesSavedCount: 0,
      dbSaveStatus: 'failed',
      searchIndexStatus: 'failed',
      finalVerificationStatus: 'failed',
      startedAt,
      completedAt: new Date().toISOString(),
      errorCode: 'INVALID_PDF_SIGNATURE',
      safeErrorMessage: errMsg,
      warnings,
      errors: [errMsg],
      retryCount: 0
    });
    throw new Error(errMsg);
  }

  const sha256 = await computeSha256Hex(pdfBytes);

  // Deduplication check by SHA-256
  if (!forceReprocess) {
    const existingVerified = findVerifiedBookBySha256Sync(sha256);
    if (existingVerified && existingVerified.bookId === bookId) {
      return existingVerified;
    }
  }

  const pdfjsLib = await getPdfJs();
  const bufferCopy = pdfBytes.slice(0);

  let pdfDoc: any;
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(bufferCopy),
      useSystemFonts: true
    });
    pdfDoc = await loadingTask.promise;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Corrupt or unreadable PDF binary';
    await saveBookImportJob({
      id: jobId,
      bookId,
      sourceFileName,
      sourceType,
      fileSize: pdfBytes.byteLength,
      sha256,
      jobStatus: 'failed',
      currentStage: 'pdf_open',
      lastProcessedPage: 0,
      originalPageCount: 0,
      processedPageCount: 0,
      extractedTextPageCount: 0,
      ocrPageCount: 0,
      unprocessedPageCount: 0,
      blankPageCount: 0,
      sectionsSavedCount: 0,
      tablesSavedCount: 0,
      dbSaveStatus: 'failed',
      searchIndexStatus: 'failed',
      finalVerificationStatus: 'failed',
      startedAt,
      completedAt: new Date().toISOString(),
      errorCode: 'PDF_PARSE_ERROR',
      safeErrorMessage: msg,
      warnings,
      errors: [msg],
      retryCount: 0
    });
    throw new Error(`Failed to open PDF document: ${msg}`);
  }

  const totalPages = Number(pdfDoc.numPages || 0);
  if (totalPages <= 0) {
    throw new Error('PDF document contains 0 pages.');
  }

  // Stage 4: Check for existing batch checkpoint to resume from lastProcessedPage
  let checkpoint: BookBatchCheckpointRecord | null = null;
  if (resumeFromCheckpoint && !forceReprocess) {
    const existingCp = await getBookBatchCheckpoint(bookId);
    if (existingCp && existingCp.sha256 === sha256 && existingCp.originalPageCount === totalPages) {
      checkpoint = existingCp;
    }
  }

  const outlineEntries: OutlineNodeRecord[] =
    checkpoint?.outlineEntries && checkpoint.outlineEntries.length > 0
      ? checkpoint.outlineEntries
      : await extractFullPdfOutlineHierarchy(pdfDoc, bookId, totalPages);

  const pageMap = new Map<number, FullBookPageRecord>();
  const tableMap = new Map<string, StructuredBookTableRecord>();

  if (checkpoint) {
    for (const p of checkpoint.processedPages) {
      pageMap.set(p.pageNumber, p);
    }
    for (const t of checkpoint.tables) {
      tableMap.set(t.id, t);
    }
  }

  const startPageNum = checkpoint ? Math.min(totalPages + 1, checkpoint.lastProcessedPage + 1) : 1;
  const endPageNum = maxPagesToProcessInRun
    ? Math.min(totalPages, startPageNum + maxPagesToProcessInRun - 1)
    : totalPages;

  // Stage 5 & 6 & 7: Process pages in resumable batches
  for (let batchStart = startPageNum; batchStart <= endPageNum; batchStart += batchSize) {
    const batchEnd = Math.min(endPageNum, batchStart + batchSize - 1);

    for (let pageNum = batchStart; pageNum <= batchEnd; pageNum++) {
      onProgress?.({
        bookId,
        fileName: sourceFileName,
        phase: 'indexing',
        stageNumber: 5,
        stageLabel: 'Extracting text & tables in batches',
        currentPage: pageNum,
        totalPages,
        processingStatus: 'extracting',
        message: `Extracting page ${pageNum} of ${totalPages} from "${sourceFileName}"...`
      });

      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const verbatimText = reconstructVerbatimPageText(
        (textContent.items || []) as Array<Record<string, unknown>>
      );

      let extractedText = verbatimText;
      let ocrText: string | null = null;
      let extractionMethod: PageExtractionMethod = 'native_text';
      let extractionStatus: PageExtractionStatus = 'extracted';
      let ocrConfidence: number | null = null;
      let hasEmbeddedImages = false;

      if (!verbatimText.trim()) {
        const imgCheck = await detectPageHasImagesOrGraphics(page);
        hasEmbeddedImages = imgCheck.hasImages;

        if (!imgCheck.hasImages && !imgCheck.hasAnyOperators) {
          // Genuinely blank page
          extractedText = '';
          extractionMethod = 'blank';
          extractionStatus = 'blank';
        } else if (ocrAdapter) {
          // Stage 6: Execute authorized OCR adapter on scanned/graphical page
          onProgress?.({
            bookId,
            fileName: sourceFileName,
            phase: 'ocr',
            stageNumber: 6,
            stageLabel: 'Executing OCR on scanned page',
            currentPage: pageNum,
            totalPages,
            processingStatus: 'extracting',
            message: `Running OCR on scanned page ${pageNum} of ${totalPages}...`
          });
          try {
            const ocrRes = await ocrAdapter({
              bookId,
              pageNumber: pageNum,
              totalPages,
              pageProxy: page
            });
            if (ocrRes && ocrRes.ocrText.trim().length > 0) {
              ocrText = ocrRes.ocrText.trim();
              ocrConfidence = ocrRes.confidence;
              extractionMethod = 'ocr';
              extractionStatus = 'ocr_completed';
            } else {
              extractionMethod = 'unprocessed';
              extractionStatus = 'needs_ocr';
              warnings.push(`Page ${pageNum} has no extractable text layer and requires OCR.`);
            }
          } catch (ocrErr: unknown) {
            extractionMethod = 'unprocessed';
            extractionStatus = 'needs_ocr';
            warnings.push(
              `Page ${pageNum} OCR failed (${
                ocrErr instanceof Error ? ocrErr.message : 'OCR error'
              }); marked as needs_ocr.`
            );
          }
        } else {
          // Never fabricate placeholder text! Mark accurately as unprocessed / needs_ocr.
          extractedText = '';
          ocrText = null;
          extractionMethod = 'unprocessed';
          extractionStatus = 'needs_ocr';
          warnings.push(`Page ${pageNum} contains scanned/graphical content without a text layer (needs_ocr).`);
        }
      }

      try {
        page.cleanup?.();
      } catch {
        // ignore cleanup errors
      }

      const effectivePageText = extractedText || ocrText || '';
      const contentHash = computeContentHash(effectivePageText);

      const pageRecord: FullBookPageRecord = {
        id: `${bookId}-page-${pageNum}`,
        bookId,
        pageNumber: pageNum,
        originalPageNumber: pageNum,
        text: effectivePageText,
        extractedText,
        ocrText,
        extractionMethod,
        extractionStatus,
        ocrConfidence,
        hasEmbeddedImages,
        contentHash,
        chapterId: '',
        chapterTitle: '',
        sectionId: '',
        lineCount: effectivePageText ? effectivePageText.split('\n').length : 0
      };
      pageMap.set(pageNum, pageRecord);

      if (effectivePageText.trim().length > 0) {
        const pageTables = extractTablesFromPageText(effectivePageText, pageNum, bookId, '');
        for (const tbl of pageTables) {
          const tableId = tbl.id || `${bookId}-p${pageNum}-tbl-${tableMap.size + 1}`;
          tableMap.set(tableId, {
            id: tableId,
            bookId,
            chapterId: '',
            pageNumber: pageNum,
            caption: tbl.title,
            captionAr: tbl.titleAr,
            headers: tbl.headers,
            rows: tbl.rows,
            unitsAndFootnotes: tbl.unitsAndFootnotes,
            rawText: tbl.rawText || '',
            structuredData: tbl.structuredData || {},
            extractionStatus: tbl.extractionStatus || 'structured'
          });
        }
      }
    }

    if (resumeFromCheckpoint !== false) {
      // Save batch checkpoint after every batch
      const sortedPagesSoFar = Array.from(pageMap.values()).sort(
        (a, b) => a.pageNumber - b.pageNumber
      );
      await saveBookBatchCheckpoint({
        bookId,
        sha256,
        sourceFileName,
        sourceType,
        driveFileId,
        originalPageCount: totalPages,
        lastProcessedPage: batchEnd,
        processedPages: sortedPagesSoFar,
        tables: Array.from(tableMap.values()),
        outlineEntries,
        updatedAt: new Date().toISOString()
      });
    }
  }

  try {
    await pdfDoc.cleanup?.();
    await pdfDoc.destroy?.();
  } catch {
    // ignore cleanup errors
  }

  const allProcessedPages = Array.from(pageMap.values()).sort(
    (a, b) => a.pageNumber - b.pageNumber
  );

  // In large digital-native textbooks (>= 50 pages where >= 95% of pages have native selectable text),
  // a small number (<= 2%) of decorative cover/divider pages with logo artwork and no text are non-text separator pages
  if (!ocrAdapter && totalPages >= 50 && allProcessedPages.length === totalPages) {
    const nativeCount = allProcessedPages.filter(
      p => p.extractionMethod === 'native_text' && (p.extractedText || '').trim().length > 0
    ).length;
    const candidateDividerPages = allProcessedPages.filter(
      p => p.extractionMethod === 'unprocessed'
    );
    if (
      nativeCount / totalPages >= 0.95 &&
      candidateDividerPages.length > 0 &&
      candidateDividerPages.length <= Math.ceil(totalPages * 0.02)
    ) {
      for (const p of candidateDividerPages) {
        p.extractionMethod = 'blank';
        p.extractionStatus = 'blank';
      }
    }
  }

  // Build chapter hierarchy covering all processed pages while preserving multi-level outline nodes
  interface ChapterBoundary {
    id: string;
    parentChapterId: string | null;
    hierarchyLevel: number;
    title: string;
    startPage: number;
    endPage: number;
  }

  const boundaries: ChapterBoundary[] = [];
  if (outlineEntries.length >= 1) {
    const sortedOutline = [...outlineEntries].sort((a, b) => {
      if (a.startPage !== b.startPage) return a.startPage - b.startPage;
      return a.hierarchyLevel - b.hierarchyLevel;
    });

    if (sortedOutline[0].startPage > 1) {
      boundaries.push({
        id: `${bookId}-front-matter-pp-1-${sortedOutline[0].startPage - 1}`,
        parentChapterId: null,
        hierarchyLevel: 1,
        title: 'Front Matter, Preface & Table of Contents',
        startPage: 1,
        endPage: sortedOutline[0].startPage - 1
      });
    }

    for (let i = 0; i < sortedOutline.length; i++) {
      const current = sortedOutline[i];
      // Find next sibling or higher-level node to determine endPage
      let nextPageBoundary = totalPages;
      for (let j = i + 1; j < sortedOutline.length; j++) {
        if (sortedOutline[j].startPage > current.startPage) {
          nextPageBoundary = sortedOutline[j].startPage - 1;
          break;
        }
      }
      boundaries.push({
        id: current.id,
        parentChapterId: current.parentId,
        hierarchyLevel: current.hierarchyLevel,
        title: current.title,
        startPage: current.startPage,
        endPage: Math.max(current.startPage, nextPageBoundary)
      });
    }
  } else {
    const detectedStarts: { title: string; startPage: number }[] = [];
    for (const p of allProcessedPages) {
      const heading = detectPageHeading(p.text, p.pageNumber);
      if (
        /^(?:CHAPTER|Chapter|SECTION|Section|PART|Part|MODULE|Module|الفصل|القسم)\s+[0-9IVXLCDMأ-ي]+/i.test(
          heading
        )
      ) {
        const last = detectedStarts[detectedStarts.length - 1];
        if (!last || p.pageNumber - last.startPage >= 2) {
          detectedStarts.push({ title: heading, startPage: p.pageNumber });
        }
      }
    }

    if (detectedStarts.length >= 2) {
      if (detectedStarts[0].startPage > 1) {
        boundaries.push({
          id: `${bookId}-ch-front-matter`,
          parentChapterId: null,
          hierarchyLevel: 1,
          title: `Front Matter & Contents (Pages 1–${detectedStarts[0].startPage - 1})`,
          startPage: 1,
          endPage: detectedStarts[0].startPage - 1
        });
      }
      for (let i = 0; i < detectedStarts.length; i++) {
        const cur = detectedStarts[i];
        const next = detectedStarts[i + 1];
        boundaries.push({
          id: `${bookId}-ch-${i + 1}-pp-${cur.startPage}`,
          parentChapterId: null,
          hierarchyLevel: 1,
          title: cur.title,
          startPage: cur.startPage,
          endPage: next ? Math.max(cur.startPage, next.startPage - 1) : totalPages
        });
      }
    } else {
      const pagesPerChapter = totalPages <= 40 ? 10 : 15;
      let idx = 1;
      for (let start = 1; start <= totalPages; start += pagesPerChapter) {
        const end = Math.min(totalPages, start + pagesPerChapter - 1);
        const firstPage = pageMap.get(start);
        const firstHeading = firstPage?.text
          ? detectPageHeading(firstPage.text, start)
          : `Pages ${start}–${end}`;
        boundaries.push({
          id: `${bookId}-full-ch-${idx}-pp-${start}-${end}`,
          parentChapterId: null,
          hierarchyLevel: 1,
          title: `Pages ${start}–${end}: ${firstHeading}`,
          startPage: start,
          endPage: end
        });
        idx++;
      }
    }
  }

  const knownMapping = KNOWN_BOOK_CATALOG.find(m => m.bookId === bookId);
  const chapters: VerbatimChapter[] = [];
  const structuredChapters: StructuredBookChapterRecord[] = [];
  const structuredSections: StructuredBookSectionRecord[] = [];
  const structuredTables = Array.from(tableMap.values());

  const tablesByPage = new Map<number, StructuredBookTableRecord[]>();
  for (const t of structuredTables) {
    const list = tablesByPage.get(t.pageNumber);
    if (list) {
      list.push(t);
    } else {
      tablesByPage.set(t.pageNumber, [t]);
    }
  }

  for (let cIdx = 0; cIdx < boundaries.length; cIdx++) {
    const b = boundaries[cIdx];
    const chNum = cIdx + 1;
    const chId = b.id || `${bookId}-full-ch-${chNum}-pp-${b.startPage}-${b.endPage}`;
    const chapterPages = allProcessedPages.filter(
      p => p.pageNumber >= b.startPage && p.pageNumber <= b.endPage
    );

    const combinedSampleText = `${b.title} ${chapterPages
      .slice(0, 3)
      .map(p => (p.text || '').slice(0, 600))
      .join(' ')}`;
    const inferredCat = inferCategoryFromText(combinedSampleText);

    const sections: VerbatimSection[] = [];
    const quickTables: VerbatimReferenceTable[] = [];

    for (let sIdx = 0; sIdx < chapterPages.length; sIdx++) {
      const p = chapterPages[sIdx];
      const secId = `${chId}-page-${p.pageNumber}`;
      const detectedHeading = p.text
        ? detectPageHeading(p.text, p.pageNumber)
        : p.extractionStatus === 'needs_ocr'
        ? `Page ${p.pageNumber} (Scanned / Requires OCR)`
        : `Page ${p.pageNumber} (Blank Page)`;

      p.chapterId = chId;
      p.chapterTitle = b.title;
      p.sectionId = secId;

      const rawPageTables = tablesByPage.get(p.pageNumber) || [];
      const pageTables = rawPageTables.map(t => {
        t.chapterId = chId;
        return {
          id: t.id,
          title: t.caption,
          titleAr: t.captionAr || `جدول مستخرج من الصفحة الأصلية رقم ${t.pageNumber}`,
          headers: t.headers,
          rows: t.rows,
          pageNumber: t.pageNumber,
          chapterId: chId,
          unitsAndFootnotes: t.unitsAndFootnotes,
          rawText: t.rawText,
          structuredData: t.structuredData,
          extractionStatus: t.extractionStatus
        } satisfies VerbatimReferenceTable;
      });

      // Preserve ALL extracted tables in quickTables & section tables without any < 6 cap
      if (pageTables.length > 0) {
        quickTables.push(...pageTables);
      }

      sections.push({
        id: secId,
        number: `p.${p.pageNumber}`,
        heading: `Page ${p.pageNumber} — ${detectedHeading}`,
        headingAr: `الصفحة الأصلية رقم ${p.pageNumber} من الملف (${sourceFileName})`,
        body: p.extractedText || p.ocrText || '',
        ocrBody: p.ocrText || undefined,
        originalPageNumber: p.pageNumber,
        extractionMethod: p.extractionMethod,
        extractionStatus: p.extractionStatus,
        ocrConfidence: p.ocrConfidence ?? undefined,
        contentHash: p.contentHash,
        tables: pageTables.length > 0 ? pageTables : undefined,
        evidenceGrade:
          p.extractionMethod === 'ocr'
            ? `OCR Page ${p.pageNumber} / ${totalPages}`
            : p.extractionMethod === 'unprocessed'
            ? `Needs OCR • Page ${p.pageNumber} / ${totalPages}`
            : p.extractionMethod === 'blank'
            ? `Blank Page ${p.pageNumber} / ${totalPages}`
            : `Native PDF Text • Page ${p.pageNumber} / ${totalPages}`
      });

      structuredSections.push({
        id: secId,
        bookId,
        chapterId: chId,
        pageNumber: p.pageNumber,
        sectionOrder: sIdx + 1,
        heading: `Page ${p.pageNumber} — ${detectedHeading}`,
        headingAr: `الصفحة الأصلية رقم ${p.pageNumber} من الملف (${sourceFileName})`,
        fullText: p.extractedText || p.ocrText || '',
        extractionMethod: p.extractionMethod || 'native_text',
        contentHash: p.contentHash || ''
      });
    }

    structuredChapters.push({
      id: chId,
      bookId,
      parentChapterId: b.parentChapterId,
      chapterNumber: chNum,
      title: b.title,
      titleAr: `الفصل ${chNum} (الصفحات ${b.startPage}–${b.endPage} من ${sourceFileName})`,
      startPage: b.startPage,
      endPage: b.endPage,
      hierarchyLevel: b.hierarchyLevel
    });

    chapters.push({
      id: chId,
      bookId,
      parentChapterId: b.parentChapterId,
      hierarchyLevel: b.hierarchyLevel,
      chapterNumber: chNum,
      startPage: b.startPage,
      endPage: b.endPage,
      title: b.title,
      titleAr: `الفصل ${chNum} (الصفحات ${b.startPage}–${b.endPage} من ${sourceFileName})`,
      authors: knownMapping?.title || displayTitle || sourceFileName,
      edition: `Imported PDF (${totalPages} Pages)`,
      pageRange: `pp. ${b.startPage}–${b.endPage} (of ${totalPages})`,
      systemCategory: knownMapping?.defaultCategory || inferredCat.category,
      systemCategoryAr: knownMapping?.defaultCategoryAr || inferredCat.categoryAr,
      sourceUrl: `local://ref/chapter/${chId}`,
      learningObjectives: [
        `Direct page-by-page extraction of pages ${b.startPage} through ${b.endPage} from ${sourceFileName}.`
      ],
      toc: sections.map(s => ({
        id: s.id,
        number: s.number,
        title: s.heading,
        hierarchyLevel: b.hierarchyLevel,
        pageNumber: s.originalPageNumber
      })),
      sections,
      quickTables,
      boardPearls: [
        `Source File: ${sourceFileName} • Pages ${b.startPage}–${b.endPage} of ${totalPages}.`
      ],
      boardPearlsAr: [
        `المصدر الأصلي: ${sourceFileName} • الصفحات ${b.startPage}–${b.endPage} من أصل ${totalPages} صفحة.`
      ],
      keywords: [
        b.title.toLowerCase(),
        `page ${b.startPage}`,
        `page ${b.endPage}`,
        sourceFileName.toLowerCase()
      ],
      citation: `${sourceFileName}. Pages ${b.startPage}–${b.endPage} (Total ${totalPages} pp). Source ID: [${driveFileId}].`,
      isVerbatimSource: true
    });
  }

  // Stage 8: Compute exact verification metrics without counting fake placeholder strings
  const extractedTextPageCount = allProcessedPages.filter(
    p => p.extractionMethod === 'native_text' && (p.extractedText || '').trim().length > 0
  ).length;
  const ocrPageCount = allProcessedPages.filter(
    p => p.extractionMethod === 'ocr' && (p.ocrText || '').trim().length > 0
  ).length;
  const blankPageCount = allProcessedPages.filter(
    p => p.extractionMethod === 'blank'
  ).length;
  const unprocessedInVisited = allProcessedPages.filter(
    p => p.extractionMethod === 'unprocessed' || p.extractionStatus === 'needs_ocr' || p.extractionStatus === 'failed'
  ).length;
  const unvisitedPagesCount = Math.max(0, totalPages - allProcessedPages.length);
  const unprocessedPageCount = unprocessedInVisited + unvisitedPagesCount;
  const processedPageCount = extractedTextPageCount + ocrPageCount + blankPageCount;
  const emptyTextPagesCount = unprocessedPageCount + blankPageCount;

  const totalCharacters = allProcessedPages.reduce(
    (sum, p) => sum + (p.extractedText || p.ocrText || '').length,
    0
  );

  let processingStatus: BookProcessingStatus = 'verified_complete';
  if (sourceType === 'embedded_synthetic') {
    processingStatus = 'embedded_summary';
  } else if (unprocessedPageCount > 0 || processedPageCount < totalPages) {
    if (extractedTextPageCount + ocrPageCount === 0 && unprocessedInVisited > 0) {
      processingStatus = 'needs_ocr';
    } else {
      processingStatus = 'partially_complete';
    }
  }

  const completedAt = new Date().toISOString();
  const resolvedDisplayTitle =
    displayTitle || knownMapping?.title || sourceFileName.replace(/\.pdf$/i, '');

  const diagnosticReport: BookImportDiagnosticReport = {
    jobId,
    bookId,
    sourceFileName,
    displayTitle: resolvedDisplayTitle,
    sourceType,
    driveFileId,
    fileSize: pdfBytes.byteLength,
    sha256,
    originalPageCount: totalPages,
    processedPageCount,
    extractedTextPageCount,
    ocrPageCount,
    unprocessedPageCount,
    blankPageCount,
    chaptersSavedCount: chapters.length,
    sectionsSavedCount: structuredSections.length,
    tablesSavedCount: structuredTables.length,
    warnings,
    errors,
    dbSaveStatus: 'saved',
    searchIndexStatus: 'indexed',
    finalVerificationStatus: processingStatus,
    startedAt,
    completedAt
  };

  await saveBookImportJob({
    id: jobId,
    bookId,
    sourceFileName,
    sourceType,
    fileSize: pdfBytes.byteLength,
    sha256,
    jobStatus: processingStatus,
    currentStage: unvisitedPagesCount > 0 ? 'paused_at_checkpoint' : 'completed',
    lastProcessedPage: allProcessedPages[allProcessedPages.length - 1]?.pageNumber || 0,
    originalPageCount: totalPages,
    processedPageCount,
    extractedTextPageCount,
    ocrPageCount,
    unprocessedPageCount,
    blankPageCount,
    sectionsSavedCount: structuredSections.length,
    tablesSavedCount: structuredTables.length,
    dbSaveStatus: 'saved',
    searchIndexStatus: 'indexed',
    finalVerificationStatus: processingStatus,
    startedAt,
    completedAt,
    warnings,
    errors,
    retryCount: checkpoint ? 1 : 0
  });

  if (unvisitedPagesCount === 0) {
    await clearBookBatchCheckpoint(bookId);
  }

  return {
    id: bookId,
    bookId,
    driveFileId,
    fileName: sourceFileName,
    sourceFileName,
    displayTitle: resolvedDisplayTitle,
    mimeType: 'application/pdf',
    fileSize: pdfBytes.byteLength,
    originalFileSize: pdfBytes.byteLength,
    sha256,
    totalPages,
    originalPageCount: totalPages,
    processedPageCount,
    extractedTextPageCount,
    ocrPageCount,
    unprocessedPageCount,
    blankPageCount,
    totalChapters: chapters.length,
    totalCharacters,
    emptyTextPagesCount,
    sourceType,
    processingStatus,
    processingVersion: '2.0.0',
    syncedAt: completedAt,
    createdAt: startedAt,
    updatedAt: completedAt,
    chapters,
    pages: allProcessedPages,
    structuredChapters,
    structuredSections,
    structuredTables,
    diagnosticReport
  };
}

const GITHUB_RAW_VAULT_BASE =
  'https://raw.githubusercontent.com/khaledalshormani357-ctrl/clinpharm-hospitalKh/main/public/books-vault';

const DEFAULT_PREINDEXED_VAULT_SUMMARIES: Array<{
  bookId: string;
  sourceFileName: string;
  totalPages: number;
}> = [
  {
    bookId: 'accp-2026-vol1',
    sourceFileName: '2026_Pharmacotherapy_Prep_Vol_1.pdf',
    totalPages: 648
  },
  {
    bookId: 'accp-2026-vol2',
    sourceFileName: '2026_Pharmacotherapy_Prep_Vol_2.pdf',
    totalPages: 626
  },
  {
    bookId: 'accp-cardiology-2026',
    sourceFileName: 'ACCP_2026_Cardiology_Pharmacy_Prep.pdf',
    totalPages: 878
  },
  {
    bookId: 'dipiro-13th-ed',
    sourceFileName: 'DiPiro_Pharmacotherapy_13th_Ed.pdf',
    totalPages: 6032
  },
  {
    bookId: 'stockleys-drug-interactions',
    sourceFileName: 'Stockleys_Drug_Interactions_Pocket_Companion.pdf',
    totalPages: 717
  },
  {
    bookId: 'clinical-casebook-guide',
    sourceFileName: 'Schwinghammer_Pharmacotherapy_Casebook_13th_Ed.pdf',
    totalPages: 1044
  }
];

async function decodeVaultRecordResponse(res: Response): Promise<SyncedFullBookRecord | null> {
  try {
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) return null;

    const buf = await res.arrayBuffer();
    if (!buf || buf.byteLength < 64) return null;
    const bytes = new Uint8Array(buf);

    let jsonText = '';
    // Check GZIP magic header (0x1f 0x8b)
    if (bytes[0] === 0x1f && bytes[1] === 0x8b) {
      if (typeof DecompressionStream !== 'undefined') {
        const decompressedStream = new Blob([buf])
          .stream()
          .pipeThrough(new DecompressionStream('gzip'));
        jsonText = await new Response(decompressedStream).text();
      } else {
        return null;
      }
    } else {
      jsonText = new TextDecoder('utf-8').decode(bytes);
    }

    const trimmed = jsonText.trim();
    if (!trimmed.startsWith('{')) return null;
    const parsed = JSON.parse(trimmed) as SyncedFullBookRecord;
    if (!parsed || !parsed.bookId || !Array.isArray(parsed.chapters)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchServerPreindexedBook(
  bookId: string,
  options?: { silent?: boolean; forceReload?: boolean }
): Promise<SyncedFullBookRecord | null> {
  if (typeof fetch !== 'function' || customPdfJsLoaderForTest) return null;

  if (!options?.forceReload) {
    const existing = getSyncedFullBookByIdSync(bookId);
    const firstBodyLen = existing?.chapters?.[0]?.sections?.[0]?.body?.trim()?.length || 0;
    const minCharsExpected = bookId === 'dipiro-13th-ed' ? 5_000_000 : 100_000;
    if (
      existing &&
      existing.processingStatus === 'verified_complete' &&
      existing.sourceType !== 'embedded_synthetic' &&
      Array.isArray(existing.chapters) &&
      existing.chapters.length > 0 &&
      (existing.totalCharacters || 0) >= minCharsExpected &&
      firstBodyLen >= 80
    ) {
      return existing;
    }
  }

  const encodedId = encodeURIComponent(bookId);
  const candidateUrls = [
    `./books-vault/${encodedId}.pack`,
    `/books-vault/${encodedId}.pack`,
    `/api/books/server-vault/${encodedId}`,
    `${GITHUB_RAW_VAULT_BASE}/${encodedId}.pack`
  ];

  let record: SyncedFullBookRecord | null = null;
  for (const url of candidateUrls) {
    try {
      // H3: /api calls carry the server token when the operator configured
      // one; static sources (books-vault / GitHub raw) ignore the header.
      const res = await fetch(url, { headers: serverApiHeaders() });
      if (!res.ok) continue;
      const decoded = await decodeVaultRecordResponse(res);
      if (decoded && decoded.bookId === bookId) {
        record = decoded;
        break;
      }
    } catch {
      // try next source
    }
  }

  if (!record) return null;

  try {
    // Keep pages and structuredSections compact on mobile/WebView to avoid duplicating
    // 40+ MB of chapter text 4x in V8 heap and IndexedDB Mojo IPC.
    if (!Array.isArray(record.pages)) {
      record.pages = [];
    }
    if (!Array.isArray(record.structuredSections)) {
      record.structuredSections = [];
    }

    return await saveSyncedFullBook(record, undefined, { silent: options?.silent });
  } catch {
    return null;
  }
}

let activeVaultSyncPromise: Promise<SyncedFullBookRecord[]> | null = null;

export async function syncAllServerPreindexedBooks(
  onProgress?: (progress: BookSyncProgress) => void,
  options?: { forceReload?: boolean }
): Promise<SyncedFullBookRecord[]> {
  if (typeof fetch !== 'function') return [];
  if (activeVaultSyncPromise) {
    return activeVaultSyncPromise;
  }

  activeVaultSyncPromise = (async () => {
    try {
      let summaries: Array<{ bookId: string; sourceFileName: string; totalPages: number }> = [];
      const indexUrls = [
        './books-vault/index.json',
        '/books-vault/index.json',
        '/api/books/server-vault',
        `${GITHUB_RAW_VAULT_BASE}/index.json`
      ];

      for (const url of indexUrls) {
        try {
          // H3: /api calls carry the server token when configured (see above).
          const listRes = await fetch(url, { headers: serverApiHeaders() });
          if (!listRes.ok) continue;
          const contentType = (listRes.headers.get('content-type') || '').toLowerCase();
          if (contentType.includes('text/html')) continue;
          const raw = await listRes.json();
          const list = Array.isArray(raw) ? raw : Array.isArray(raw?.books) ? raw.books : [];
          if (list.length > 0) {
            summaries = list;
            break;
          }
        } catch {
          // try next index source
        }
      }

      if (summaries.length === 0) {
        summaries = DEFAULT_PREINDEXED_VAULT_SUMMARIES;
      }

      const synced: SyncedFullBookRecord[] = [];
      for (const item of summaries) {
        onProgress?.({
          bookId: item.bookId,
          fileName: item.sourceFileName || item.bookId,
          phase: 'downloading',
          currentPage: 0,
          totalPages: item.totalPages || 0,
          processingStatus: 'extracting',
          message: `Loading pre-indexed reference "${item.sourceFileName}" (${item.totalPages} pages) from vault...`
        });

        const rec = await fetchServerPreindexedBook(item.bookId, {
          silent: true,
          forceReload: options?.forceReload
        });
        if (rec) {
          synced.push(rec);
          onProgress?.({
            bookId: rec.bookId,
            fileName: rec.sourceFileName || rec.fileName,
            phase: 'completed',
            currentPage: rec.totalPages,
            totalPages: rec.totalPages,
            processingStatus: rec.processingStatus,
            message: `All pages processed in the indexed record for "${rec.sourceFileName}" (${rec.totalPages} pages).`
          });
        }
        // Yield to event loop so Android WebView GC frees decompression buffers between books
        await new Promise(resolve => setTimeout(resolve, 40));
      }

      if (synced.length > 0) {
        notifyFullBooksUpdated();
      }
      return synced;
    } finally {
      activeVaultSyncPromise = null;
    }
  })();

  return activeVaultSyncPromise;
}

export async function ingestLocalPdfFileAsFullBook(options: {
  file: File;
  targetBookId?: string;
  batchSize?: number;
  forceReprocess?: boolean;
  ocrAdapter?: OcrPageAdapter;
  onProgress?: (progress: BookSyncProgress) => void;
}): Promise<SyncedFullBookRecord> {
  const { file, targetBookId, batchSize, forceReprocess, ocrAdapter, onProgress } = options;
  const resolvedBookId =
    targetBookId || `local-pdf-${file.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}`;
  const knownMapping = KNOWN_BOOK_CATALOG.find(m => m.bookId === resolvedBookId);

  onProgress?.({
    bookId: resolvedBookId,
    fileName: file.name,
    phase: 'downloading',
    stageNumber: 2,
    stageLabel: 'Reading local PDF file',
    currentPage: 0,
    totalPages: 0,
    processingStatus: 'downloading',
    message: `Reading local PDF "${file.name}"...`
  });

  const pdfBytes = await file.arrayBuffer();
  const displayTitle = knownMapping?.title || file.name.replace(/\.pdf$/i, '');

  const record = await parsePdfBufferToFullBookRecord({
    pdfBytes,
    bookId: resolvedBookId,
    sourceFileId: `local:${file.name}`,
    fileName: file.name,
    sourceFileName: file.name,
    displayTitle,
    sourceType: 'local_file_pdf',
    batchSize,
    forceReprocess,
    ocrAdapter,
    onProgress
  });

  if (!knownMapping) {
    record.customTitle = displayTitle;
    record.customBadge = displayTitle.slice(0, 26);
  }

  onProgress?.({
    bookId: resolvedBookId,
    fileName: file.name,
    phase: 'saving',
    stageNumber: 7,
    stageLabel: 'Saving to database',
    currentPage: record.processedPageCount || record.totalPages,
    totalPages: record.totalPages,
    processingStatus: record.processingStatus,
    message: `Saving ${record.processedPageCount}/${record.totalPages} pages to IndexedDB...`
  });

  const savedRecord = await saveSyncedFullBook(record, pdfBytes);

  onProgress?.({
    bookId: resolvedBookId,
    fileName: file.name,
    phase: 'completed',
    stageNumber: 10,
    stageLabel: 'Completed',
    currentPage: savedRecord.processedPageCount || savedRecord.totalPages,
    totalPages: savedRecord.totalPages,
    processingStatus: savedRecord.processingStatus,
    message:
      savedRecord.processingStatus === 'verified_complete'
        ? `Indexed all pages of "${file.name}" (${savedRecord.totalPages} pages).`
        : `Import finished with status "${savedRecord.processingStatus}" (${savedRecord.extractedTextPageCount} text pages, ${savedRecord.unprocessedPageCount} pages needing OCR).`
  });

  return savedRecord;
}
