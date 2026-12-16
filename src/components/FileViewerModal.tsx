import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Download,
  AlertCircle,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { renderAsync } from 'docx-preview';
import { StudyFile } from '../types/studydo';
import { getStudyFileBlob } from '../lib/storage';

interface FileViewerModalProps {
  file: StudyFile | null;
  isDemo: boolean;
  onClose: () => void;
}

type ViewerKind = 'pdf' | 'image' | 'docx' | 'sheet' | 'pptx' | 'unsupported';

interface PptShapeBlock {
  kind: 'title' | 'body' | 'table';
  lines: string[];
  rows?: string[][];
}

interface PptSlide {
  number: number;
  blocks: PptShapeBlock[];
  images: string[];
}

function detectKind(file: StudyFile): ViewerKind {
  const lower = file.name.toLowerCase();
  if (file.mime_type === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf';
  if (file.mime_type.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/.test(lower)) return 'image';
  if (lower.endsWith('.docx')) return 'docx';
  if (/\.(xlsx|xls|csv)$/.test(lower)) return 'sheet';
  if (lower.endsWith('.pptx')) return 'pptx';
  return 'unsupported';
}

function isZipBuffer(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer.slice(0, 4));
  return bytes[0] === 0x50 && bytes[1] === 0x4b; // "PK"
}

async function parsePptxSlides(buffer: ArrayBuffer): Promise<PptSlide[]> {
  if (!isZipBuffer(buffer)) {
    throw new Error(
      'This file is not a valid .pptx archive (it may be a legacy binary .ppt file). Please save or export it as .pptx or .pdf and upload again.',
    );
  }

  const zip = await JSZip.loadAsync(buffer);

  // Case-insensitive lookup map for zip entries
  const zipMap = new Map<string, JSZip.JSZipObject>();
  for (const key of Object.keys(zip.files)) {
    zipMap.set(key.toLowerCase(), zip.files[key]);
  }

  const slidePaths = Object.keys(zip.files)
    .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
    .sort((a, b) => {
      const na = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      const nb = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      return na - nb;
    });

  const parser = new DOMParser();
  const slides: PptSlide[] = [];

  for (let idx = 0; idx < slidePaths.length; idx++) {
    const slidePath = slidePaths[idx];
    const xmlStr = await zip.files[slidePath].async('text');
    const doc = parser.parseFromString(xmlStr, 'application/xml');

    const blocks: PptShapeBlock[] = [];

    // 1. Parse shapes (titles & body text boxes)
    const shapes = Array.from(doc.getElementsByTagNameNS('*', 'sp'));
    for (const sp of shapes) {
      const ph = sp.getElementsByTagNameNS('*', 'ph')[0];
      const phType = ph?.getAttribute('type') || '';
      const isTitle = phType === 'title' || phType === 'ctrTitle';

      const paragraphs = Array.from(sp.getElementsByTagNameNS('*', 'p'));
      const lines: string[] = [];
      for (const p of paragraphs) {
        const runs = Array.from(p.getElementsByTagNameNS('*', 't'));
        const text = runs.map((r) => r.textContent || '').join('').trim();
        if (text) lines.push(text);
      }

      if (lines.length > 0) {
        blocks.push({
          kind: isTitle ? 'title' : 'body',
          lines,
        });
      }
    }

    // 2. Parse tables (<a:tbl>)
    const tables = Array.from(doc.getElementsByTagNameNS('*', 'tbl'));
    for (const tbl of tables) {
      const trs = Array.from(tbl.getElementsByTagNameNS('*', 'tr'));
      const rows: string[][] = [];
      for (const tr of trs) {
        const tcs = Array.from(tr.getElementsByTagNameNS('*', 'tc'));
        const rowCells = tcs.map((tc) => {
          const ts = Array.from(tc.getElementsByTagNameNS('*', 't'));
          return ts.map((t) => t.textContent || '').join(' ').trim();
        });
        if (rowCells.some(Boolean)) rows.push(rowCells);
      }
      if (rows.length > 0) {
        blocks.push({ kind: 'table', lines: [], rows });
      }
    }

    // 3. Extract images via slide relationships (case-insensitive)
    const images: string[] = [];
    const relPath = slidePath.replace(/ppt\/slides\/(slide\d+\.xml)/i, 'ppt/slides/_rels/$1.rels').toLowerCase();
    const relEntry = zipMap.get(relPath);
    if (relEntry) {
      const relXml = await relEntry.async('text');
      const relDoc = parser.parseFromString(relXml, 'application/xml');
      const rels = Array.from(relDoc.getElementsByTagNameNS('*', 'Relationship'));
      for (const rel of rels) {
        const target = (rel.getAttribute('Target') || '').replace(/\\/g, '/');
        if (/\.(png|jpe?g|gif|webp|svg)$/i.test(target)) {
          const normalized = target.startsWith('../')
            ? `ppt/${target.slice(3)}`
            : target.startsWith('/')
              ? target.slice(1)
              : target.startsWith('ppt/')
                ? target
                : `ppt/slides/${target}`;
          const mediaFile = zipMap.get(normalized.toLowerCase());
          if (mediaFile) {
            const mediaBlob = await mediaFile.async('blob');
            images.push(URL.createObjectURL(mediaBlob));
          }
        }
      }
    }

    slides.push({
      number: idx + 1,
      blocks,
      images,
    });
  }

  return slides;
}

export const FileViewerModal: React.FC<FileViewerModalProps> = ({ file, isDemo, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  // PDF state
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Docx state
  const [docxBuffer, setDocxBuffer] = useState<ArrayBuffer | null>(null);
  const docxRef = useRef<HTMLDivElement>(null);

  // SheetJS state
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [activeSheet, setActiveSheet] = useState<string>('');
  const [sheetRows, setSheetRows] = useState<Record<string, string[][]>>({});

  // PPTX state
  const [pptxSlides, setPptxSlides] = useState<PptSlide[]>([]);
  const [slideNum, setSlideNum] = useState(1);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    let createdUrl: string | null = null;
    const createdSlideUrls: string[] = [];

    const load = async () => {
      setLoading(true);
      setError(null);
      setZoom(1);
      setPageNum(1);
      setNumPages(0);
      setPdfDoc(null);
      setDocxBuffer(null);
      setSheetNames([]);
      setSheetRows({});
      setPptxSlides([]);
      setSlideNum(1);

      try {
        const blob = await getStudyFileBlob(file, isDemo);
        if (cancelled) return;

        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);

        const kind = detectKind(file);

        if (kind === 'pdf') {
          const pdfjsLib = await import('pdfjs-dist');
          pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
            'pdfjs-dist/build/pdf.worker.min.mjs',
            import.meta.url,
          ).toString();
          const buf = await blob.arrayBuffer();
          const doc = await pdfjsLib.getDocument({ data: buf }).promise;
          if (cancelled) return;
          setPdfDoc(doc);
          setNumPages(doc.numPages);
        } else if (kind === 'docx') {
          const buf = await blob.arrayBuffer();
          if (cancelled) return;
          setDocxBuffer(buf);
        } else if (kind === 'sheet') {
          const buf = await blob.arrayBuffer();
          const wb = XLSX.read(buf, { type: 'array' });
          const rowsBySheet: Record<string, string[][]> = {};
          for (const name of wb.SheetNames) {
            const ws = wb.Sheets[name];
            rowsBySheet[name] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as string[][];
          }
          if (cancelled) return;
          setSheetNames(wb.SheetNames);
          setActiveSheet(wb.SheetNames[0] || '');
          setSheetRows(rowsBySheet);
        } else if (kind === 'pptx') {
          const buf = await blob.arrayBuffer();
          const slides = await parsePptxSlides(buf);
          slides.forEach((s) => createdSlideUrls.push(...s.images));
          if (cancelled) return;
          if (slides.length === 0) {
            throw new Error('No slides found in this PPTX file.');
          }
          setPptxSlides(slides);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to open file');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
      createdSlideUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [file, isDemo]);

  // Render DOCX once loading is false and docxRef is mounted
  useEffect(() => {
    if (loading || !docxBuffer || !docxRef.current) return;
    let cancelled = false;

    const renderDocx = async () => {
      if (!docxRef.current) return;
      docxRef.current.innerHTML = '';
      try {
        await renderAsync(docxBuffer, docxRef.current, undefined, {
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: false,
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to render Word document');
        }
      }
    };

    void renderDocx();
    return () => {
      cancelled = true;
    };
  }, [loading, docxBuffer]);

  // Render current PDF page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;

    const renderPage = async () => {
      const page = await pdfDoc.getPage(pageNum);
      if (cancelled || !canvasRef.current) return;
      const viewport = page.getViewport({ scale: 1.35 * zoom });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      await page.render({ canvasContext: ctx, viewport }).promise;
    };

    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, pageNum, zoom]);

  if (!file) return null;
  const kind = detectKind(file);
  const currentSlide = pptxSlides[slideNum - 1];

  return (
    <div className="fixed inset-0 z-50 bg-[#181A20] text-white flex flex-col">
      {/* Top Toolbar */}
      <header className="flex items-center justify-between gap-3 px-4 py-3 bg-[#181A20] border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
            title="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">{file.name}</p>
            <p className="text-[11px] text-slate-400">{file.category}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {kind === 'pdf' && numPages > 0 && (
            <div className="flex items-center gap-1 bg-white/10 rounded-full px-2 py-1 mr-1">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                className="p-1 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold tabular-nums px-1">
                {pageNum} / {numPages}
              </span>
              <button
                type="button"
                disabled={pageNum >= numPages}
                onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                className="p-1 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {kind === 'pptx' && pptxSlides.length > 0 && (
            <div className="flex items-center gap-1 bg-white/10 rounded-full px-2 py-1 mr-1">
              <button
                type="button"
                disabled={slideNum <= 1}
                onClick={() => setSlideNum((s) => Math.max(1, s - 1))}
                className="p-1 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold tabular-nums px-1">
                Slide {slideNum} / {pptxSlides.length}
              </span>
              <button
                type="button"
                disabled={slideNum >= pptxSlides.length}
                onClick={() => setSlideNum((s) => Math.min(pptxSlides.length, s + 1))}
                className="p-1 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {(kind === 'pdf' || kind === 'image' || kind === 'docx' || kind === 'pptx') && (
            <div className="flex items-center gap-1 bg-white/10 rounded-full px-2 py-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))}
                className="p-1 hover:text-blue-300"
                title="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold tabular-nums w-11 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(1)))}
                className="p-1 hover:text-blue-300"
                title="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          )}

          {blobUrl && (
            <a
              href={blobUrl}
              download={file.name}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto bg-[#0F1117] flex flex-col items-center p-4">
        {loading && (
          <div className="my-auto flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full border-4 border-[#2563EB] border-t-transparent animate-spin" />
            <p className="text-xs text-slate-400">Loading {file.name}...</p>
          </div>
        )}

        {error && (
          <div className="my-auto max-w-md bg-rose-950/60 border border-rose-500/40 rounded-3xl p-6 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
            <p className="text-sm font-bold">Could not preview file</p>
            <p className="text-xs text-rose-200 leading-relaxed">{error}</p>
            {blobUrl && (
              <a
                href={blobUrl}
                download={file.name}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#2563EB] text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                Download File
              </a>
            )}
          </div>
        )}

        {!loading && !error && kind === 'pdf' && (
          <div className="my-auto overflow-auto max-w-full">
            <canvas ref={canvasRef} className="rounded-xl shadow-2xl bg-white mx-auto" />
          </div>
        )}

        {!loading && !error && kind === 'image' && blobUrl && (
          <div className="my-auto overflow-auto">
            <img
              src={blobUrl}
              alt={file.name}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              className="max-h-[80vh] rounded-2xl shadow-2xl transition-transform"
            />
          </div>
        )}

        {!loading && !error && kind === 'docx' && (
          <div
            className="w-full max-w-4xl bg-white text-[#181A20] rounded-2xl shadow-2xl p-3 sm:p-6 overflow-auto"
            style={{ zoom }}
          >
            <div ref={docxRef} />
          </div>
        )}

        {!loading && !error && kind === 'pptx' && currentSlide && (
          <div className="w-full max-w-4xl my-auto space-y-4">
            <div
              className="bg-white text-[#181A20] rounded-3xl shadow-2xl p-6 sm:p-8 min-h-[380px] flex flex-col space-y-4 border border-slate-200"
              style={{ zoom }}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <span className="px-3 py-1 rounded-full bg-[#EFEFFF] text-[#2563EB] text-xs font-extrabold">
                  Slide {currentSlide.number} of {pptxSlides.length}
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  Tip: Upload as PDF for exact slide formatting
                </span>
              </div>

              <div className="space-y-4 flex-1">
                {currentSlide.blocks.length === 0 && currentSlide.images.length === 0 && (
                  <p className="text-xs text-slate-400 italic">Empty slide</p>
                )}

                {currentSlide.blocks.map((block, bIdx) => {
                  if (block.kind === 'title') {
                    return (
                      <div key={bIdx} className="border-b border-slate-100 pb-2">
                        {block.lines.map((line, lIdx) => (
                          <h2 key={lIdx} className="text-xl sm:text-2xl font-extrabold text-[#181A20]">
                            {line}
                          </h2>
                        ))}
                      </div>
                    );
                  }

                  if (block.kind === 'table' && block.rows) {
                    return (
                      <div key={bIdx} className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full border-collapse text-xs">
                          <tbody>
                            {block.rows.map((row, rIdx) => (
                              <tr key={rIdx} className={rIdx === 0 ? 'bg-slate-100 font-bold' : ''}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="border border-slate-200 px-3 py-2">
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }

                  return (
                    <div key={bIdx} className="space-y-1.5 bg-[#F6F8FC] rounded-2xl p-3.5">
                      {block.lines.map((line, lIdx) => (
                        <p key={lIdx} className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed flex gap-2">
                          <span className="text-[#2563EB] font-bold">•</span>
                          <span>{line}</span>
                        </p>
                      ))}
                    </div>
                  );
                })}

                {currentSlide.images.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {currentSlide.images.map((imgUrl, idx) => (
                      <img
                        key={idx}
                        src={imgUrl}
                        alt={`Slide ${currentSlide.number} visual ${idx + 1}`}
                        className="rounded-xl border border-slate-100 max-h-64 object-contain mx-auto"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Slide quick strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 justify-center">
              {pptxSlides.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => setSlideNum(s.number)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                    slideNum === s.number
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  {s.number}
                </button>
              ))}
            </div>
          </div>
        )}

        {!loading && !error && kind === 'sheet' && (
          <div className="w-full max-w-5xl bg-white text-[#181A20] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
            {sheetNames.length > 1 && (
              <div className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 border-b border-slate-200 overflow-x-auto">
                {sheetNames.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setActiveSheet(name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                      activeSheet === name
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            <div className="flex-1 overflow-auto">
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {(sheetRows[activeSheet] || []).map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className={rIdx === 0 ? 'bg-slate-50 font-bold' : 'hover:bg-blue-50/40'}
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="border border-slate-200 px-3 py-2 whitespace-nowrap max-w-[260px] truncate"
                        >
                          {String(cell ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!loading && !error && kind === 'unsupported' && (
          <div className="my-auto max-w-md bg-white/10 rounded-3xl p-6 text-center space-y-3">
            <p className="text-base font-extrabold">Legacy format (.doc / .ppt)</p>
            <p className="text-xs text-slate-300 leading-relaxed">
              Modern <strong>.docx</strong> and <strong>.pptx</strong> files open directly in-app. For legacy binary <strong>.doc / .ppt</strong> files, download the file or re-save it as .docx, .pptx, or .pdf before uploading.
            </p>
            {blobUrl && (
              <a
                href={blobUrl}
                download={file.name}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-bold"
              >
                <Download className="w-4 h-4" />
                Download File
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
