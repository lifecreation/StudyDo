import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Sparkles,
  Upload,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  PenLine,
  Check,
  AlertCircle,
} from 'lucide-react';
import { ParsedSyllabus } from '../types/studydo';
import { parseSyllabusWithAI } from '../lib/storage';

interface AiPreviewScreenProps {
  isDemo: boolean;
  targetSubjectTitle?: string;
  onBack: () => void;
  onSave: (parsed: ParsedSyllabus, sourcePdf?: File) => Promise<void>;
}

const EMPTY_MANUAL: ParsedSyllabus = {
  subject: 'New Subject',
  units: [
    {
      title: 'Unit 1: Introduction',
      topics: [{ title: 'Core Concepts', subtopics: ['Overview'] }],
    },
  ],
};

export const AiPreviewScreen: React.FC<AiPreviewScreenProps> = ({
  isDemo,
  targetSubjectTitle,
  onBack,
  onSave,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ParsedSyllabus | null>(null);

  const runExtraction = async (file: File) => {
    setSelectedFile(file);
    setLoading(true);
    setError(null);
    try {
      const result = await parseSyllabusWithAI(file, isDemo);
      setDraft({
        ...result,
        subject: targetSubjectTitle || result.subject,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI extraction failed');
    } finally {
      setLoading(false);
    }
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void runExtraction(file);
    }
    e.target.value = '';
  };

  const startManual = () => {
    setError(null);
    setDraft({
      ...EMPTY_MANUAL,
      subject: targetSubjectTitle || 'New Subject',
    });
  };

  const updateUnitTitle = (uIdx: number, title: string) => {
    if (!draft) return;
    const units = [...draft.units];
    units[uIdx] = { ...units[uIdx], title };
    setDraft({ ...draft, units });
  };

  const addUnit = () => {
    if (!draft) return;
    setDraft({
      ...draft,
      units: [...draft.units, { title: `Unit ${draft.units.length + 1}`, topics: [] }],
    });
  };

  const removeUnit = (uIdx: number) => {
    if (!draft) return;
    setDraft({ ...draft, units: draft.units.filter((_, i) => i !== uIdx) });
  };

  const moveUnit = (uIdx: number, dir: -1 | 1) => {
    if (!draft) return;
    const target = uIdx + dir;
    if (target < 0 || target >= draft.units.length) return;
    const units = [...draft.units];
    [units[uIdx], units[target]] = [units[target], units[uIdx]];
    setDraft({ ...draft, units });
  };

  const addTopic = (uIdx: number) => {
    if (!draft) return;
    const units = [...draft.units];
    units[uIdx] = {
      ...units[uIdx],
      topics: [...units[uIdx].topics, { title: 'New Topic', subtopics: [] }],
    };
    setDraft({ ...draft, units });
  };

  const updateTopicTitle = (uIdx: number, tIdx: number, title: string) => {
    if (!draft) return;
    const units = [...draft.units];
    const topics = [...units[uIdx].topics];
    topics[tIdx] = { ...topics[tIdx], title };
    units[uIdx] = { ...units[uIdx], topics };
    setDraft({ ...draft, units });
  };

  const removeTopic = (uIdx: number, tIdx: number) => {
    if (!draft) return;
    const units = [...draft.units];
    units[uIdx] = { ...units[uIdx], topics: units[uIdx].topics.filter((_, i) => i !== tIdx) };
    setDraft({ ...draft, units });
  };

  const addSubtopic = (uIdx: number, tIdx: number) => {
    if (!draft) return;
    const units = [...draft.units];
    const topics = [...units[uIdx].topics];
    topics[tIdx] = {
      ...topics[tIdx],
      subtopics: [...topics[tIdx].subtopics, 'New Subtopic'],
    };
    units[uIdx] = { ...units[uIdx], topics };
    setDraft({ ...draft, units });
  };

  const updateSubtopic = (uIdx: number, tIdx: number, sIdx: number, val: string) => {
    if (!draft) return;
    const units = [...draft.units];
    const topics = [...units[uIdx].topics];
    const subtopics = [...topics[tIdx].subtopics];
    subtopics[sIdx] = val;
    topics[tIdx] = { ...topics[tIdx], subtopics };
    units[uIdx] = { ...units[uIdx], topics };
    setDraft({ ...draft, units });
  };

  const removeSubtopic = (uIdx: number, tIdx: number, sIdx: number) => {
    if (!draft) return;
    const units = [...draft.units];
    const topics = [...units[uIdx].topics];
    topics[tIdx] = {
      ...topics[tIdx],
      subtopics: topics[tIdx].subtopics.filter((_, i) => i !== sIdx),
    };
    units[uIdx] = { ...units[uIdx], topics };
    setDraft({ ...draft, units });
  };

  const handleSave = async () => {
    if (!draft || !draft.subject.trim()) return;
    setSaving(true);
    try {
      await onSave(draft, selectedFile || undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-studydo-mesh pb-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-white shadow-soft border border-slate-100 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-extrabold text-[#181A20]">AI Syllabus Preview</h1>
          <div className="w-10" />
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFilePick}
          className="hidden"
        />

        {/* Upload / Initial Choice Card */}
        {!draft && !loading && (
          <div className="bg-white rounded-[32px] p-6 sm:p-8 shadow-card border border-slate-100 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-br from-[#2563EB] to-[#6366F1] text-white flex items-center justify-center shadow-lg">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[#181A20]">Upload Syllabus PDF</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
                Only the syllabus PDF goes to AI. Review, edit, or reorder units &amp; topics before saving.
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-left space-y-3">
                <div className="flex items-start gap-2 text-xs font-semibold text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => runExtraction(selectedFile)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-600 text-white text-xs font-bold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retry AI
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startManual}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#181A20] text-white text-xs font-bold"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    Create Manually
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#2563EB] text-white text-sm font-bold shadow-md hover:bg-blue-700 transition"
              >
                <Upload className="w-4 h-4" />
                Choose Syllabus PDF
              </button>
              <button
                type="button"
                onClick={startManual}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#F1F5F9] text-[#181A20] text-sm font-bold hover:bg-slate-200 transition"
              >
                <PenLine className="w-4 h-4" />
                Create Manually
              </button>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="bg-white rounded-[32px] p-10 shadow-soft border border-slate-100 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full border-4 border-[#2563EB] border-t-transparent animate-spin" />
            <div>
              <p className="text-base font-extrabold text-[#181A20]">Reading Syllabus PDF...</p>
              <p className="text-xs text-slate-500 mt-1">
                Extracting units, topics, and subtopics for preview.
              </p>
            </div>
          </div>
        )}

        {/* Editable Preview Tree */}
        {draft && !loading && (
          <div className="space-y-4">
            <div className="bg-white rounded-[28px] p-5 shadow-soft border border-slate-100 space-y-3">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Subject Title
              </label>
              <input
                type="text"
                value={draft.subject}
                onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-[#F6F8FC] text-base font-extrabold text-[#181A20] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            {draft.units.map((unit, uIdx) => (
              <div
                key={uIdx}
                className="bg-white rounded-[28px] p-5 shadow-soft border border-slate-100 space-y-3"
              >
                <div className="flex items-center gap-2">
                  <input
                    value={unit.title}
                    onChange={(e) => updateUnitTitle(uIdx, e.target.value)}
                    className="flex-1 px-3.5 py-2 rounded-xl bg-[#EFEFFF] text-sm font-extrabold text-[#181A20] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                  <button
                    type="button"
                    onClick={() => moveUnit(uIdx, -1)}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
                    title="Move up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveUnit(uIdx, 1)}
                    className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
                    title="Move down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeUnit(uIdx)}
                    className="p-2 rounded-xl hover:bg-rose-50 text-rose-500"
                    title="Remove unit"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="pl-2 sm:pl-4 space-y-2.5">
                  {unit.topics.map((topic, tIdx) => (
                    <div key={tIdx} className="rounded-2xl bg-[#F6F8FC] p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          value={topic.title}
                          onChange={(e) => updateTopicTitle(uIdx, tIdx, e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-xl bg-white text-xs sm:text-sm font-bold text-[#181A20] border border-slate-200 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addSubtopic(uIdx, tIdx)}
                          className="px-2.5 py-1.5 rounded-xl bg-blue-50 text-[#2563EB] text-[11px] font-bold"
                        >
                          + Sub
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTopic(uIdx, tIdx)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-white"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {topic.subtopics.length > 0 && (
                        <div className="space-y-1.5 pl-3">
                          {topic.subtopics.map((sub, sIdx) => (
                            <div key={sIdx} className="flex items-center gap-2">
                              <input
                                value={sub}
                                onChange={(e) => updateSubtopic(uIdx, tIdx, sIdx, e.target.value)}
                                className="flex-1 px-3 py-1.5 rounded-xl bg-white text-xs font-semibold text-slate-700 border border-slate-100 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => removeSubtopic(uIdx, tIdx, sIdx)}
                                className="p-1 text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => addTopic(uIdx)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F1F5F9] text-xs font-bold text-[#181A20] hover:bg-slate-200"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Topic
                  </button>
                </div>
              </div>
            ))}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={addUnit}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#181A20]"
              >
                <Plus className="w-4 h-4" />
                Add Unit
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#181A20] text-white text-sm font-bold shadow-nav hover:bg-slate-800 disabled:opacity-50 transition"
              >
                <Check className="w-4 h-4 text-emerald-400" />
                {saving ? 'Saving...' : 'Save Checklist'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
