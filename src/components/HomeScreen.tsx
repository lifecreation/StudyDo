import React, { useState } from 'react';
import {
  Plus,
  Bell,
  Sparkles,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FolderOpen,
  MoreVertical,
  Pencil,
  Trash2,
  LogOut,
  HardDrive,
  Zap,
  Lock,
} from 'lucide-react';
import { ChecklistItem, Semester, StudyFile, Subject, UserProfile } from '../types/studydo';
import { FREE_STORAGE_LIMIT_BYTES, formatBytes, getSubjectProgress } from '../lib/progress';

interface HomeScreenProps {
  user: UserProfile;
  semesters: Semester[];
  activeSemesterId: string;
  onSelectSemester: (id: string) => void;
  onAddSemester: (name: string) => Promise<void>;
  onRenameSemester: (id: string, name: string) => Promise<void>;
  onDeleteSemester: (id: string) => Promise<void>;
  subjects: Subject[];
  checklistItems: ChecklistItem[];
  files: StudyFile[];
  onOpenSubject: (subjectId: string) => void;
  onAddSubject: (title: string) => Promise<void>;
  onRenameSubject: (subjectId: string, newTitle: string) => Promise<void>;
  onDeleteSubject: (subjectId: string) => Promise<void>;
  onOpenAiUpload: () => void;
  onOpenSearch: () => void;
  onOpenPinLock: () => void;
  onLogout: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  semesters,
  activeSemesterId,
  onSelectSemester,
  onAddSemester,
  onRenameSemester,
  onDeleteSemester,
  subjects,
  checklistItems,
  files,
  onOpenSubject,
  onAddSubject,
  onRenameSubject,
  onDeleteSubject,
  onOpenAiUpload,
  onOpenSearch,
  onOpenPinLock,
  onLogout,
}) => {
  const [addingSem, setAddingSem] = useState(false);
  const [newSemName, setNewSemName] = useState('');
  const [editingSemId, setEditingSemId] = useState<string | null>(null);
  const [editSemName, setEditSemName] = useState('');
  const [addingSub, setAddingSub] = useState(false);
  const [newSubTitle, setNewSubTitle] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifRead, setNotifRead] = useState(false);

  const semSubjects = subjects.filter((s) => s.semester_id === activeSemesterId);

  // Semester overall progress
  const semSubjectIds = new Set(semSubjects.map((s) => s.id));
  const semItems = checklistItems.filter((i) => semSubjectIds.has(i.subject_id));
  const semProgress = getSubjectProgress(semItems);

  // Storage usage across all files
  const totalBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
  const storagePercent = Math.min(100, Math.round((totalBytes / FREE_STORAGE_LIMIT_BYTES) * 100));
  const nearStorageLimit = storagePercent >= 80;

  const handleCreateSem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSemName.trim()) return;
    await onAddSemester(newSemName.trim());
    setNewSemName('');
    setAddingSem(false);
  };

  const handleSaveSemRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSemId || !editSemName.trim()) return;
    await onRenameSemester(editingSemId, editSemName.trim());
    setEditingSemId(null);
  };

  const handleCreateSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubTitle.trim()) return;
    await onAddSubject(newSubTitle.trim());
    setNewSubTitle('');
    setAddingSub(false);
  };

  const handleRenameSubmit = async (subjectId: string) => {
    if (renameText.trim()) {
      await onRenameSubject(subjectId, renameText.trim());
    }
    setRenamingId(null);
  };

  const getCardStyle = (index: number) => {
    const mod = index % 4;
    if (mod === 0) {
      return {
        wrapper: 'clay-dark text-white',
        subtext: 'text-slate-300',
        pill: 'bg-white/15 text-white',
        barBg: 'bg-black/30 clay-groove',
        barFill: 'bg-[#FF9F68]',
        arrowBg: 'bg-white text-[#181A20] clay-pill',
      };
    }
    if (mod === 1) {
      return {
        wrapper: 'clay-lavender text-[#181A20]',
        subtext: 'text-indigo-950/70',
        pill: 'bg-white/70 text-[#181A20] clay-pill',
        barBg: 'bg-white/60 clay-groove',
        barFill: 'bg-[#2563EB]',
        arrowBg: 'bg-[#181A20] text-white',
      };
    }
    if (mod === 2) {
      return {
        wrapper: 'clay-mint text-[#181A20]',
        subtext: 'text-emerald-950/70',
        pill: 'bg-white/75 text-emerald-900 clay-pill',
        barBg: 'bg-white/60 clay-groove',
        barFill: 'bg-emerald-600',
        arrowBg: 'bg-[#181A20] text-white',
      };
    }
    return {
      wrapper: 'clay-white text-[#181A20]',
      subtext: 'text-slate-500',
      pill: 'bg-[#F1F5F9] text-slate-700',
      barBg: 'bg-slate-100 clay-groove',
      barFill: 'bg-[#2563EB]',
      arrowBg: 'bg-[#2563EB] text-white',
    };
  };

  return (
    <div className="flex-1 pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-4">
        {/* Top Greeting Bar (matching reference header) */}
        <header className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onLogout}
              title="Tap to sign out"
              className="w-12 h-12 rounded-full clay-lavender text-[#4C1D95] text-sm font-extrabold flex items-center justify-center shrink-0 overflow-hidden clay-press"
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full rounded-full object-cover" />
              ) : (
                user.name.slice(0, 2).toUpperCase()
              )}
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-[#181A20] truncate leading-tight">
                Hello, {user.name.split(' ')[0]}
              </h1>
              <p className="text-xs font-semibold text-slate-600 flex items-center gap-1 mt-0.5">
                <Zap className="w-3.5 h-3.5 text-[#8B5CF6] fill-[#8B5CF6]" />
                <span>Progress: {semProgress.percent}%</span>
              </p>
            </div>
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPinLock}
              className="w-11 h-11 rounded-full clay-white flex items-center justify-center text-[#181A20] clay-press"
              title="App PIN Lock"
            >
              <Lock className="w-4 h-4 stroke-[1.9]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setNotifRead(true);
              }}
              className="relative w-11 h-11 rounded-full clay-white flex items-center justify-center text-[#181A20] clay-press"
              title="Notifications"
            >
              <Bell className="w-5 h-5 stroke-[1.75]" />
              {!notifRead && (semProgress.total > semProgress.done || nearStorageLimit) && (
                <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-[#F87171] ring-2 ring-[#F6F8FC]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-13 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-100 p-3.5 z-30 space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-extrabold text-[#181A20]">Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[11px] font-bold text-slate-400 hover:text-slate-600"
                  >
                    Close
                  </button>
                </div>

                {nearStorageLimit && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100 text-[11px] font-semibold text-rose-700">
                    Storage alert: {formatBytes(totalBytes)} of 1 GB free limit used.
                  </div>
                )}

                {semSubjects.filter((s) => {
                  const p = getSubjectProgress(checklistItems.filter((i) => i.subject_id === s.id));
                  return p.total > p.done;
                }).length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">
                    All caught up! No pending topics in this semester.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {semSubjects.map((sub) => {
                      const p = getSubjectProgress(
                        checklistItems.filter((i) => i.subject_id === sub.id),
                      );
                      const remaining = p.total - p.done;
                      if (remaining <= 0) return null;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onOpenSubject(sub.id);
                          }}
                          className="w-full text-left p-2.5 rounded-xl bg-[#F6F8FC] hover:bg-blue-50 transition flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#181A20] truncate">{sub.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {remaining} {remaining === 1 ? 'topic' : 'topics'} remaining
                            </p>
                          </div>
                          <span className="text-[10px] font-extrabold text-[#2563EB] shrink-0">
                            {p.percent}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Semester Switcher Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {semesters.map((sem) => {
            const active = sem.id === activeSemesterId;
            if (editingSemId === sem.id) {
              return (
                <form
                  key={sem.id}
                  onSubmit={handleSaveSemRename}
                  className="flex items-center gap-1.5 clay-white rounded-full px-2.5 py-1 shrink-0"
                >
                  <input
                    autoFocus
                    type="text"
                    value={editSemName}
                    onChange={(e) => setEditSemName(e.target.value)}
                    className="w-24 px-2 py-0.5 text-xs font-bold text-[#181A20] bg-transparent focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 rounded-full bg-[#2563EB] text-white text-[11px] font-bold"
                  >
                    Save
                  </button>
                  {semesters.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSemId(null);
                        void onDeleteSemester(sem.id);
                      }}
                      className="p-1 rounded-full text-rose-500 hover:bg-rose-50"
                      title="Delete semester"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditingSemId(null)}
                    className="px-1.5 text-xs text-slate-400 font-bold"
                  >
                    ✕
                  </button>
                </form>
              );
            }

            return (
              <div
                key={sem.id}
                className={`inline-flex items-center rounded-full whitespace-nowrap clay-press ${
                  active ? 'clay-dark text-white' : 'clay-white text-slate-600'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectSemester(sem.id)}
                  className={`py-2 text-xs font-bold ${active ? 'pl-4 pr-2' : 'px-4'}`}
                >
                  {sem.name}
                </button>
                {active && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSemId(sem.id);
                      setEditSemName(sem.name);
                    }}
                    className="pr-3 pl-1 py-2 text-slate-300 hover:text-white transition"
                    title="Edit semester"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {addingSem ? (
            <form onSubmit={handleCreateSem} className="flex items-center gap-1.5">
              <input
                autoFocus
                type="text"
                value={newSemName}
                onChange={(e) => setNewSemName(e.target.value)}
                placeholder="Sem 5"
                className="w-24 px-3 py-1.5 rounded-full text-xs font-semibold bg-white border border-blue-300 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-full bg-[#2563EB] text-white text-xs font-bold"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setAddingSem(false)}
                className="px-2 py-1.5 text-xs text-slate-400 font-bold"
              >
                ✕
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingSem(true)}
              className="px-3.5 py-2 rounded-full bg-white/80 border border-dashed border-slate-300 text-xs font-bold text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] whitespace-nowrap flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Semester
            </button>
          )}
        </div>

        {/* Compact Overview Grid: Clay Sky Banner + 2 Clay Stat Blocks */}
        <div className="grid grid-cols-2 md:grid-cols-12 gap-3">
          {/* Hero Syllabus Banner (Quivio sky-blue clay style) */}
          <div
            onClick={onOpenAiUpload}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onOpenAiUpload()}
            className="col-span-2 md:col-span-6 relative cursor-pointer rounded-3xl clay-sky p-4 text-[#181A20] overflow-hidden group clay-press flex items-center justify-between gap-3"
          >
            <div className="relative space-y-1 min-w-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/75 text-[#2563EB] text-[10px] font-extrabold clay-pill">
                <Sparkles className="w-3 h-3 text-[#F59E0B]" />
                Syllabus Scanner
              </span>
              <h2 className="text-base sm:text-lg font-extrabold leading-tight">
                Upload Syllabus PDF
              </h2>
              <p className="text-[11px] font-medium text-slate-700 line-clamp-1">
                Turn units &amp; topics into a tick-off checklist
              </p>
            </div>
            <div className="relative w-10 h-10 rounded-full clay-dark text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          {/* Stat Card 1: Topics Done */}
          <div className="col-span-1 md:col-span-3 rounded-3xl clay-peach p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-bold text-orange-950/75">Topics Done</span>
              <div className="w-7 h-7 rounded-xl bg-white/75 clay-pill flex items-center justify-center text-orange-600 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <p className="text-xl font-extrabold text-[#181A20] tabular-nums leading-none">
                {semProgress.done}
                <span className="text-xs font-bold text-slate-500">/{semProgress.total}</span>
              </p>
              <p className="text-[10px] font-bold text-orange-900/70 mt-1">
                {semProgress.percent}% completed
              </p>
            </div>
          </div>

          {/* Stat Card 2: Files & Storage */}
          <div className="col-span-1 md:col-span-3 rounded-3xl clay-lavender p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-bold text-indigo-950/75">Files Vault</span>
              <div className="w-7 h-7 rounded-xl bg-white/75 clay-pill flex items-center justify-center text-indigo-700 shrink-0">
                <HardDrive className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2">
              <p className="text-xl font-extrabold text-[#181A20] tabular-nums leading-none">
                {files.length} <span className="text-xs font-bold text-slate-500">files</span>
              </p>
              <p
                className={`text-[10px] font-bold mt-1 ${
                  nearStorageLimit ? 'text-rose-600' : 'text-indigo-800'
                }`}
              >
                {formatBytes(totalBytes)} / 1 GB
              </p>
            </div>
          </div>
        </div>

        {/* Subjects Section Header */}
        <div className="flex items-center justify-between pt-1">
          <div>
            <h2 className="text-lg font-extrabold text-[#181A20]">Your Subjects</h2>
            <p className="text-xs text-slate-500">Tap any subject to tick topics or open notes</p>
          </div>
          <button
            type="button"
            onClick={() => setAddingSub(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] text-white text-xs font-bold shadow-md hover:bg-blue-700 transition"
          >
            <Plus className="w-4 h-4" />
            Add Subject
          </button>
        </div>

        {/* Inline Add Subject Form */}
        {addingSub && (
          <form
            onSubmit={handleCreateSub}
            className="bg-white rounded-3xl p-4 shadow-soft border border-blue-100 flex flex-col sm:flex-row gap-2.5"
          >
            <input
              autoFocus
              type="text"
              value={newSubTitle}
              onChange={(e) => setNewSubTitle(e.target.value)}
              placeholder="e.g. Data Structures & Algorithms"
              className="flex-1 px-4 py-2.5 rounded-2xl bg-[#F6F8FC] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-2xl bg-[#181A20] text-white text-xs font-bold"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setAddingSub(false)}
                className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-600 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Subject Cards Grid */}
        {semSubjects.length === 0 ? (
          <div className="bg-white rounded-[28px] p-8 text-center shadow-soft border border-slate-100">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EFEFFF] text-[#2563EB] flex items-center justify-center mb-3">
              <BookOpen className="w-7 h-7" />
            </div>
            <h3 className="text-base font-extrabold text-[#181A20]">No subjects in this semester</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Upload a syllabus PDF to auto-generate a subject &amp; checklist, or add a subject manually.
            </p>
            <div className="mt-4 flex justify-center gap-2.5">
              <button
                type="button"
                onClick={onOpenAiUpload}
                className="px-4 py-2.5 rounded-full bg-[#2563EB] text-white text-xs font-bold"
              >
                Upload Syllabus PDF
              </button>
              <button
                type="button"
                onClick={() => setAddingSub(true)}
                className="px-4 py-2.5 rounded-full bg-slate-100 text-[#181A20] text-xs font-bold"
              >
                Add Manually
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {semSubjects.map((sub, idx) => {
              const subItems = checklistItems.filter((i) => i.subject_id === sub.id);
              const subFiles = files.filter((f) => f.subject_id === sub.id);
              const prog = getSubjectProgress(subItems);
              const unitCount = subItems.filter((i) => i.level === 'unit').length;
              const style = getCardStyle(idx);

              return (
                <div
                  key={sub.id}
                  onClick={() => {
                    if (renamingId !== sub.id) onOpenSubject(sub.id);
                  }}
                  className={`relative rounded-3xl px-4 py-3.5 cursor-pointer clay-press flex flex-col justify-between gap-2.5 ${style.wrapper}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {renamingId === sub.id ? (
                        <div className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            autoFocus
                            value={renameText}
                            onChange={(e) => setRenameText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(sub.id)}
                            className="flex-1 px-2 py-1 rounded-lg text-xs font-bold text-[#181A20] bg-white border border-blue-300 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleRenameSubmit(sub.id)}
                            className="px-2 py-1 rounded-lg bg-[#2563EB] text-white text-[11px] font-bold"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <h3 className="text-sm font-extrabold leading-snug line-clamp-1">
                          {sub.title}
                        </h3>
                      )}
                      <p className={`text-[10px] font-semibold mt-0.5 ${style.subtext}`}>
                        {unitCount} Units · {subFiles.length} Files · {prog.done}/{prog.total} done
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${style.pill}`}>
                        {prog.percent}%
                      </span>
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setMenuOpenId(menuOpenId === sub.id ? null : sub.id)}
                          className="p-1 rounded-full hover:bg-black/10 transition"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {menuOpenId === sub.id && (
                          <div className="absolute right-0 mt-1 w-32 bg-white text-[#181A20] rounded-xl shadow-xl border border-slate-100 py-1 z-20">
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingId(sub.id);
                                setRenameText(sub.title);
                                setMenuOpenId(null);
                              }}
                              className="w-full px-3 py-1.5 text-left text-xs font-bold flex items-center gap-2 hover:bg-slate-50"
                            >
                              <Pencil className="w-3 h-3 text-blue-600" />
                              Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setMenuOpenId(null);
                                onDeleteSubject(sub.id);
                              }}
                              className="w-full px-3 py-1.5 text-left text-xs font-bold text-rose-600 flex items-center gap-2 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${style.barBg}`}>
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${style.barFill}`}
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${style.arrowBg}`}
                    >
                      <FolderOpen className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
