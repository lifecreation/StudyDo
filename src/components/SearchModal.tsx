import React, { useMemo, useState } from 'react';
import { Search, X, FileText, CheckSquare, ArrowRight } from 'lucide-react';
import { ChecklistItem, StudyFile, Subject } from '../types/studydo';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  checklistItems: ChecklistItem[];
  files: StudyFile[];
  onSelectSubject: (subjectId: string) => void;
  onOpenFile: (file: StudyFile) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  subjects,
  checklistItems,
  files,
  onSelectSubject,
  onOpenFile,
}) => {
  const [query, setQuery] = useState('');

  const subjectMap = useMemo(() => {
    const map = new Map<string, Subject>();
    subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [subjects]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { items: [], files: [] };

    const matchedItems = checklistItems
      .filter((i) => i.title.toLowerCase().includes(q))
      .slice(0, 15);
    const matchedFiles = files
      .filter((f) => f.name.toLowerCase().includes(q))
      .slice(0, 15);

    return { items: matchedItems, files: matchedFiles };
  }, [query, checklistItems, files]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-start justify-center p-4 pt-12">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100">
          <Search className="w-5 h-5 text-[#2563EB] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any topic, unit, or file name..."
            className="w-full text-sm font-medium text-[#181A20] placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-4">
          {!query.trim() && (
            <p className="text-center text-xs text-slate-400 py-8">
              Type a topic (e.g. &ldquo;BCNF&rdquo;) or file name to jump right in.
            </p>
          )}

          {query.trim() && results.items.length === 0 && results.files.length === 0 && (
            <p className="text-center text-xs text-slate-400 py-8">No matching topics or files found.</p>
          )}

          {results.items.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Topics &amp; Units
              </p>
              <div className="space-y-1.5">
                {results.items.map((item) => {
                  const sub = subjectMap.get(item.subject_id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectSubject(item.subject_id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F6F8FC] hover:bg-blue-50 text-left transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <CheckSquare
                          className={`w-4 h-4 shrink-0 ${
                            item.is_done ? 'text-emerald-500' : 'text-[#2563EB]'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#181A20] truncate">{item.title}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {sub?.title || 'Subject'} · {item.level}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {results.files.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Files
              </p>
              <div className="space-y-1.5">
                {results.files.map((file) => {
                  const sub = subjectMap.get(file.subject_id);
                  return (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => {
                        onOpenFile(file);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#FFF2E6]/60 hover:bg-[#FFF2E6] text-left transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-4 h-4 text-[#FF9F68] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#181A20] truncate">{file.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {sub?.title || 'Subject'} · {file.category}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
