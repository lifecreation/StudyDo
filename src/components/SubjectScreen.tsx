import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Upload,
  FileText,
  Image as ImageIcon,
  FileSpreadsheet,
  Presentation,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import { ChecklistItem, FileCategory, StudyFile, Subject } from '../types/studydo';
import {
  MAX_FILE_SIZE_BYTES,
  formatBytes,
  getSubjectProgress,
  getUnitProgress,
} from '../lib/progress';

interface SubjectScreenProps {
  subject: Subject;
  initialTab?: 'Checklist' | FileCategory;
  items: ChecklistItem[];
  files: StudyFile[];
  onBack: () => void;
  onToggleItem: (itemId: string, isDone: boolean) => Promise<void>;
  onSaveChecklistSnapshot: (items: ChecklistItem[]) => Promise<void>;
  onUploadFile: (category: FileCategory, file: File) => Promise<void>;
  onDeleteFile: (file: StudyFile) => Promise<void>;
  onOpenFile: (file: StudyFile) => void;
  onOpenAiForSubject: () => void;
  userId: string;
}

const TABS: Array<'Checklist' | FileCategory> = ['Checklist', 'Notes', 'PPTs', 'Practicals'];

export const SubjectScreen: React.FC<SubjectScreenProps> = ({
  subject,
  initialTab = 'Checklist',
  items,
  files,
  onBack,
  onToggleItem,
  onSaveChecklistSnapshot,
  onUploadFile,
  onDeleteFile,
  onOpenFile,
  onOpenAiForSubject,
  userId,
}) => {
  const [activeTab, setActiveTab] = useState<'Checklist' | FileCategory>(initialTab);
  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({});
  const [addingUnitTitle, setAddingUnitTitle] = useState('');
  const [showAddUnit, setShowAddUnit] = useState(false);
  const [addingChildTo, setAddingChildTo] = useState<{ parentId: string; level: 'topic' | 'subtopic' } | null>(null);
  const [childTitle, setChildTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const subjectProgress = useMemo(() => getSubjectProgress(items), [items]);
  const syllabusPdf = useMemo(
    () =>
      files.find((f) => f.name.toLowerCase().includes('syllabus') && f.name.toLowerCase().endsWith('.pdf')) ||
      files.find((f) => f.name.toLowerCase().endsWith('.pdf')),
    [files],
  );

  const units = useMemo(
    () => items.filter((i) => i.level === 'unit').sort((a, b) => a.position - b.position),
    [items],
  );

  const toggleUnitCollapse = (unitId: string) => {
    setCollapsedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  const makeId = () =>
    crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingUnitTitle.trim()) return;
    const newUnit: ChecklistItem = {
      id: makeId(),
      user_id: userId,
      subject_id: subject.id,
      parent_id: null,
      level: 'unit',
      title: addingUnitTitle.trim(),
      position: units.length,
      is_done: false,
    };
    await onSaveChecklistSnapshot([...items, newUnit]);
    setAddingUnitTitle('');
    setShowAddUnit(false);
  };

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingChildTo || !childTitle.trim()) return;
    const siblings = items.filter(
      (i) => i.parent_id === addingChildTo.parentId && i.level === addingChildTo.level,
    );
    const newItem: ChecklistItem = {
      id: makeId(),
      user_id: userId,
      subject_id: subject.id,
      parent_id: addingChildTo.parentId,
      level: addingChildTo.level,
      title: childTitle.trim(),
      position: siblings.length,
      is_done: false,
    };
    await onSaveChecklistSnapshot([...items, newItem]);
    setChildTitle('');
    setAddingChildTo(null);
  };

  const handleDeleteChecklistNode = async (nodeId: string) => {
    const toRemove = new Set<string>([nodeId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const item of items) {
        if (item.parent_id && toRemove.has(item.parent_id) && !toRemove.has(item.id)) {
          toRemove.add(item.id);
          changed = true;
        }
      }
    }
    await onSaveChecklistSnapshot(items.filter((i) => !toRemove.has(i.id)));
  };

  const handleMoveNode = async (node: ChecklistItem, direction: -1 | 1) => {
    const siblings = items
      .filter((i) => i.parent_id === node.parent_id && i.level === node.level)
      .sort((a, b) => a.position - b.position);
    const idx = siblings.findIndex((s) => s.id === node.id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return;

    const copy = [...siblings];
    [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
    const posMap = new Map(copy.map((s, p) => [s.id, p]));

    const updated = items.map((i) => (posMap.has(i.id) ? { ...i, position: posMap.get(i.id)! } : i));
    await onSaveChecklistSnapshot(updated);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected || activeTab === 'Checklist') return;
    setUploadError(null);

    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setUploadError(
        `File "${selected.name}" (${formatBytes(selected.size)}) exceeds the 50 MB per-file free-tier limit.`,
      );
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      await onUploadFile(activeTab, selected);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const categoryFiles = useMemo(
    () => (activeTab === 'Checklist' ? [] : files.filter((f) => f.category === activeTab)),
    [files, activeTab],
  );

  const getFileIcon = (file: StudyFile) => {
    const lower = file.name.toLowerCase();
    if (file.mime_type.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/.test(lower)) {
      return <ImageIcon className="w-5 h-5 text-pink-600" />;
    }
    if (/\.(xlsx|xls|csv)$/.test(lower)) {
      return <FileSpreadsheet className="w-5 h-5 text-emerald-600" />;
    }
    if (/\.(ppt|pptx)$/.test(lower)) {
      return <Presentation className="w-5 h-5 text-orange-600" />;
    }
    return <FileText className="w-5 h-5 text-[#2563EB]" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FF9F68] via-[#FFB385] to-[#FFC6A3] flex flex-col">
      {/* Top Warm Header (compact app style) */}
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 pb-5 text-[#181A20]">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-white/40 hover:bg-white/70 backdrop-blur-sm flex items-center justify-center transition"
            title="Back to Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            {syllabusPdf && (
              <button
                type="button"
                onClick={() => onOpenFile(syllabusPdf)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white text-[#181A20] text-xs font-bold shadow-md hover:bg-slate-100 transition"
              >
                <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
                Read Syllabus PDF
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAiForSubject}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#181A20] text-white text-xs font-bold shadow-md hover:bg-slate-800 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#FF9F68]" />
              Scan Syllabus PDF
            </button>
          </div>
        </div>

        <div className="mt-5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
            {subject.title}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="px-3.5 py-1.5 rounded-full bg-[#181A20] text-white text-xs font-bold tabular-nums">
              {subjectProgress.percent}% Done ({subjectProgress.done}/{subjectProgress.total})
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-white/55 text-[#181A20] text-xs font-bold">
              {units.length} Units
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-white/55 text-[#181A20] text-xs font-bold">
              {files.length} Files
            </span>
          </div>
        </div>
      </div>

      {/* White Rounded-Top Content Sheet */}
      <div className="flex-1 bg-[#F6F8FC] rounded-t-[28px] shadow-2xl px-4 sm:px-6 pt-4 pb-20">
        <div className="max-w-5xl mx-auto space-y-4">
          {/* Category Pills: Checklist, Notes, PPTs, Practicals */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {TABS.map((tab) => {
              const active = activeTab === tab;
              const count =
                tab === 'Checklist'
                  ? items.length
                  : files.filter((f) => f.category === tab).length;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab);
                    setUploadError(null);
                  }}
                  className={`px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-2 clay-press ${
                    active
                      ? 'clay-dark text-white'
                      : 'clay-white text-slate-600'
                  }`}
                >
                  <span>{tab}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* CHECKLIST TAB */}
          {activeTab === 'Checklist' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-500">
                  Tick subtopics to update Unit &amp; Subject progress
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddUnit(true)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#2563EB] text-white text-xs font-bold shadow-sm hover:bg-blue-700 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Unit
                </button>
              </div>

              {showAddUnit && (
                <form
                  onSubmit={handleAddUnit}
                  className="bg-white rounded-3xl p-4 shadow-soft border border-blue-100 flex gap-2"
                >
                  <input
                    autoFocus
                    type="text"
                    value={addingUnitTitle}
                    onChange={(e) => setAddingUnitTitle(e.target.value)}
                    placeholder="e.g. Unit 3: Transactions & Concurrency"
                    className="flex-1 px-3.5 py-2 rounded-2xl bg-[#F6F8FC] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  <button type="submit" className="px-4 py-2 rounded-2xl bg-[#181A20] text-white text-xs font-bold">
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddUnit(false)}
                    className="px-3 py-2 rounded-2xl bg-slate-100 text-slate-600 text-xs font-bold"
                  >
                    ✕
                  </button>
                </form>
              )}

              {units.length === 0 ? (
                <div className="bg-white rounded-[28px] p-8 text-center shadow-soft border border-slate-100">
                  <p className="text-base font-extrabold text-[#181A20]">Checklist is empty</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Scan your syllabus PDF with AI or add units manually.
                  </p>
                  <div className="mt-4 flex justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={onOpenAiForSubject}
                      className="px-4 py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-bold"
                    >
                      Scan Syllabus PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddUnit(true)}
                      className="px-4 py-2.5 rounded-full bg-slate-100 text-[#181A20] text-xs font-bold"
                    >
                      + Add Unit Manually
                    </button>
                  </div>
                </div>
              ) : (
                units.map((unit) => {
                  const unitProg = getUnitProgress(unit.id, items);
                  const isCollapsed = collapsedUnits[unit.id];
                  const topics = items
                    .filter((i) => i.level === 'topic' && i.parent_id === unit.id)
                    .sort((a, b) => a.position - b.position);

                  return (
                    <div
                      key={unit.id}
                      className="clay-white rounded-3xl p-3.5 sm:p-4 space-y-2.5"
                    >
                      {/* Unit Header */}
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => toggleUnitCollapse(unit.id)}
                          className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                        >
                          <div className="mt-0.5 p-1 rounded-lg bg-[#EFEFFF] text-[#2563EB]">
                            {isCollapsed ? (
                              <ChevronRight className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm sm:text-base font-extrabold text-[#181A20] leading-snug">
                              {unit.title}
                            </h3>
                            <div className="mt-2 flex items-center gap-2.5">
                              <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden max-w-[180px]">
                                <div
                                  className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                                  style={{ width: `${unitProg.percent}%` }}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-[#2563EB] tabular-nums">
                                {unitProg.percent}% ({unitProg.done}/{unitProg.total})
                              </span>
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveNode(unit, -1)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
                            title="Move unit up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveNode(unit, 1)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"
                            title="Move unit down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setAddingChildTo({ parentId: unit.id, level: 'topic' })}
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-[#2563EB]"
                            title="Add Topic"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteChecklistNode(unit.id)}
                            className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500"
                            title="Delete Unit"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Topics inside Unit */}
                      {!isCollapsed && (
                        <div className="pl-2 sm:pl-4 space-y-2.5 pt-1 border-t border-slate-100">
                          {addingChildTo?.parentId === unit.id && addingChildTo.level === 'topic' && (
                            <form onSubmit={handleAddChild} className="flex gap-2 pt-2">
                              <input
                                autoFocus
                                value={childTitle}
                                onChange={(e) => setChildTitle(e.target.value)}
                                placeholder="New topic title..."
                                className="flex-1 px-3 py-1.5 rounded-xl bg-[#F6F8FC] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                              />
                              <button type="submit" className="px-3 py-1.5 rounded-xl bg-[#181A20] text-white text-xs font-bold">
                                Add
                              </button>
                              <button
                                type="button"
                                onClick={() => setAddingChildTo(null)}
                                className="px-2 py-1.5 text-xs text-slate-400 font-bold"
                              >
                                ✕
                              </button>
                            </form>
                          )}

                          {topics.map((topic) => {
                            const subtopics = items
                              .filter((i) => i.level === 'subtopic' && i.parent_id === topic.id)
                              .sort((a, b) => a.position - b.position);
                            const hasSubtopics = subtopics.length > 0;

                            return (
                              <div key={topic.id} className="rounded-2xl bg-[#F6F8FC] p-3 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    {!hasSubtopics && (
                                      <button
                                        type="button"
                                        onClick={() => onToggleItem(topic.id, !topic.is_done)}
                                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition shrink-0 ${
                                          topic.is_done
                                            ? 'bg-emerald-500 border-emerald-500 text-white'
                                            : 'bg-white border-slate-300'
                                        }`}
                                      >
                                        {topic.is_done && <Check className="w-3.5 h-3.5" />}
                                      </button>
                                    )}
                                    <span
                                      className={`text-xs sm:text-sm font-bold ${
                                        !hasSubtopics && topic.is_done
                                          ? 'line-through text-slate-400'
                                          : 'text-[#181A20]'
                                      }`}
                                    >
                                      {topic.title}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setAddingChildTo({ parentId: topic.id, level: 'subtopic' })
                                      }
                                      className="p-1 rounded-md hover:bg-white text-[#2563EB]"
                                      title="Add Subtopic"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteChecklistNode(topic.id)}
                                      className="p-1 rounded-md hover:bg-white text-rose-500"
                                      title="Delete Topic"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {addingChildTo?.parentId === topic.id &&
                                  addingChildTo.level === 'subtopic' && (
                                    <form onSubmit={handleAddChild} className="flex gap-2 pl-2">
                                      <input
                                        autoFocus
                                        value={childTitle}
                                        onChange={(e) => setChildTitle(e.target.value)}
                                        placeholder="New subtopic..."
                                        className="flex-1 px-3 py-1.5 rounded-xl bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                                      />
                                      <button
                                        type="submit"
                                        className="px-3 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
                                      >
                                        Add
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setAddingChildTo(null)}
                                        className="px-2 py-1.5 text-xs text-slate-400 font-bold"
                                      >
                                        ✕
                                      </button>
                                    </form>
                                  )}

                                {hasSubtopics && (
                                  <div className="space-y-1.5 pl-1">
                                    {subtopics.map((sub) => (
                                      <div
                                        key={sub.id}
                                        className="flex items-center justify-between gap-2 bg-white rounded-xl px-3 py-2 border border-slate-100"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => onToggleItem(sub.id, !sub.is_done)}
                                          className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                                        >
                                          <span
                                            className={`w-5 h-5 rounded-lg flex items-center justify-center transition shrink-0 ${
                                              sub.is_done
                                                ? 'bg-emerald-500 text-white shadow-[0_3px_8px_rgba(16,185,129,0.35),inset_0_2px_4px_rgba(255,255,255,0.5)]'
                                                : 'bg-[#EEF3FB] clay-groove'
                                            }`}
                                          >
                                            {sub.is_done && <Check className="w-3.5 h-3.5" />}
                                          </span>
                                          <span
                                            className={`text-xs font-semibold break-words leading-relaxed ${
                                              sub.is_done ? 'line-through text-slate-400' : 'text-[#181A20]'
                                            }`}
                                          >
                                            {sub.title}
                                          </span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleDeleteChecklistNode(sub.id)}
                                          className="p-1 text-slate-300 hover:text-rose-500 transition shrink-0"
                                          title="Delete Subtopic"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* FILES TABS (Notes, PPTs, Practicals) */}
          {activeTab !== 'Checklist' && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx,.xls,.csv,.ppt,.pptx"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex items-center justify-between gap-3 bg-white rounded-3xl p-4 shadow-soft border border-slate-100">
                <div>
                  <h3 className="text-sm font-extrabold text-[#181A20]">{activeTab} Vault</h3>
                  <p className="text-[11px] text-slate-500">
                    PDF, Images, Word (.docx), Excel (.xlsx/.csv) — opens in-app!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-bold shadow-md hover:bg-blue-700 disabled:opacity-50 transition shrink-0"
                >
                  <Upload className="w-4 h-4" />
                  {uploading ? 'Uploading...' : `Upload ${activeTab}`}
                </button>
              </div>

              {uploadError && (
                <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              {categoryFiles.length === 0 ? (
                <div className="bg-white rounded-[28px] p-8 text-center shadow-soft border border-slate-100">
                  <p className="text-sm font-extrabold text-[#181A20]">No {activeTab} uploaded yet</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Tap &ldquo;Upload {activeTab}&rdquo; above to keep your files organized here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {categoryFiles.map((file) => (
                    <div
                      key={file.id}
                      onClick={() => onOpenFile(file)}
                      className="bg-white rounded-2xl p-4 shadow-soft border border-slate-100 flex items-center justify-between gap-3 cursor-pointer hover:border-blue-200 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-[#F6F8FC] flex items-center justify-center shrink-0">
                          {getFileIcon(file)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-[#181A20] truncate">{file.name}</p>
                          <p className="text-[11px] font-semibold text-slate-400">
                            {formatBytes(file.size)} · Tap to open in-app
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => onOpenFile(file)}
                          className="p-2 rounded-full bg-[#EFEFFF] text-[#2563EB] hover:bg-blue-100 transition"
                          title="Open in viewer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteFile(file)}
                          className="p-2 rounded-full bg-rose-50 text-rose-500 hover:bg-rose-100 transition"
                          title="Delete file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
