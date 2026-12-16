import React, { useEffect, useRef, useState } from 'react';
import {
  AppScreen,
  ChecklistItem,
  FileCategory,
  ParsedSyllabus,
  Semester,
  StudyFile,
  Subject,
  UserProfile,
} from './types/studydo';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  createSemester,
  createSubject,
  deleteSemester,
  deleteStudyFile,
  deleteSubject,
  fetchAllUserData,
  renameSemester,
  renameSubject,
  replaceSubjectChecklist,
  saveChecklistItemsSnapshot,
  toggleChecklistItem,
  uploadStudyFile,
} from './lib/storage';
import { exportAllAsZip } from './lib/exportZip';
import { LoginScreen } from './components/LoginScreen';
import { HomeScreen } from './components/HomeScreen';
import { SubjectScreen } from './components/SubjectScreen';
import { AiPreviewScreen } from './components/AiPreviewScreen';
import { FileViewerModal } from './components/FileViewerModal';
import { SearchModal } from './components/SearchModal';
import { BottomNav } from './components/BottomNav';
import { PinLockScreen } from './components/PinLockScreen';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [screen, setScreen] = useState<AppScreen>({ name: 'login' });
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [activeSemesterId, setActiveSemesterId] = useState<string>('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [files, setFiles] = useState<StudyFile[]>([]);

  const [viewerFile, setViewerFile] = useState<StudyFile | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [pinGate, setPinGate] = useState<'none' | 'setup' | 'unlock'>('none');
  const [savedPin, setSavedPin] = useState<string>('');
  const activeSessionUserRef = useRef<string | null>(null);

  const loadDataForUser = async (profile: UserProfile) => {
    if (activeSessionUserRef.current === profile.id) {
      return;
    }
    activeSessionUserRef.current = profile.id;

    const data = await fetchAllUserData(profile.id, profile.isDemo);
    let sems = data.semesters;
    if (sems.length === 0) {
      const firstSem = await createSemester(profile.id, 'Semester 1', profile.isDemo);
      sems = [firstSem];
    }
    setSemesters(sems);
    setActiveSemesterId((prev) => (prev && sems.some((s) => s.id === prev) ? prev : sems[0].id));
    setSubjects(data.subjects);
    setChecklistItems(data.checklist_items);
    setFiles(data.files);

    const existingPin = localStorage.getItem(`studydo_pin_${profile.id}`);
    const skipped = localStorage.getItem(`studydo_pin_skipped_${profile.id}`);
    const unlockedThisSession = sessionStorage.getItem(`studydo_pin_unlocked_${profile.id}`) === '1';
    if (existingPin) {
      setSavedPin(existingPin);
      setPinGate(unlockedThisSession ? 'none' : 'unlock');
    } else if (!skipped) {
      setSavedPin('');
      setPinGate(unlockedThisSession ? 'none' : 'setup');
    } else {
      setSavedPin('');
      setPinGate('none');
    }

    setScreen({ name: 'home' });
  };

  useEffect(() => {
    // Restore Demo Mode session if Android/browser reloaded the page
    if (localStorage.getItem('studydo_demo_active') === '1') {
      const demoUser: UserProfile = {
        id: 'demo-student',
        name: 'Student',
        email: 'demo@studydo.app',
        isDemo: true,
      };
      setUser(demoUser);
      void loadDataForUser(demoUser);
      return;
    }

    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const profile: UserProfile = {
          id: session.user.id,
          name:
            (session.user.user_metadata?.full_name as string) ||
            session.user.email?.split('@')[0] ||
            'Student',
          email: session.user.email || '',
          avatarUrl: session.user.user_metadata?.avatar_url as string | undefined,
          isDemo: false,
        };
        setUser(profile);
        void loadDataForUser(profile);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        activeSessionUserRef.current = null;
        return;
      }
      if (event === 'TOKEN_REFRESHED') {
        return;
      }
      if (session?.user && activeSessionUserRef.current !== session.user.id) {
        const profile: UserProfile = {
          id: session.user.id,
          name:
            (session.user.user_metadata?.full_name as string) ||
            session.user.email?.split('@')[0] ||
            'Student',
          email: session.user.email || '',
          avatarUrl: session.user.user_metadata?.avatar_url as string | undefined,
          isDemo: false,
        };
        setUser(profile);
        void loadDataForUser(profile);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setAuthError(error.message);
      setAuthLoading(false);
    }
  };

  const handleEmailLogin = async (email: string, password: string, isSignUp: boolean) => {
    if (!supabase) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      const { data, error } = isSignUp
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setAuthError(error.message);
      } else if (isSignUp && !data.session) {
        setAuthError('Account created! Check your email to confirm, or disable "Confirm email" in Supabase Auth settings.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    localStorage.setItem('studydo_demo_active', '1');
    const demoUser: UserProfile = {
      id: 'demo-student',
      name: 'Student',
      email: 'demo@studydo.app',
      isDemo: true,
    };
    setUser(demoUser);
    await loadDataForUser(demoUser);
  };

  const handleLogout = async () => {
    activeSessionUserRef.current = null;
    localStorage.removeItem('studydo_demo_active');
    if (user) {
      sessionStorage.removeItem(`studydo_pin_unlocked_${user.id}`);
    }
    if (user && !user.isDemo && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setPinGate('none');
    setScreen({ name: 'login' });
  };

  const handleAddSemester = async (name: string) => {
    if (!user) return;
    const sem = await createSemester(user.id, name, user.isDemo);
    setSemesters((prev) => [...prev, sem]);
    setActiveSemesterId(sem.id);
  };

  const handleRenameSemester = async (semesterId: string, newName: string) => {
    if (!user) return;
    await renameSemester(user.id, semesterId, newName, user.isDemo);
    setSemesters((prev) => prev.map((s) => (s.id === semesterId ? { ...s, name: newName } : s)));
  };

  const handleDeleteSemester = async (semesterId: string) => {
    if (!user || semesters.length <= 1) return;
    await deleteSemester(user.id, semesterId, user.isDemo);
    const remaining = semesters.filter((s) => s.id !== semesterId);
    const removedSubjectIds = new Set(
      subjects.filter((s) => s.semester_id === semesterId).map((s) => s.id),
    );
    setSemesters(remaining);
    setSubjects((prev) => prev.filter((s) => s.semester_id !== semesterId));
    setChecklistItems((prev) => prev.filter((c) => !removedSubjectIds.has(c.subject_id)));
    setFiles((prev) => prev.filter((f) => !removedSubjectIds.has(f.subject_id)));
    if (activeSemesterId === semesterId && remaining[0]) {
      setActiveSemesterId(remaining[0].id);
    }
  };

  const handleAddSubject = async (title: string) => {
    if (!user || !activeSemesterId) return;
    const sub = await createSubject(user.id, activeSemesterId, title, 'dark', user.isDemo);
    setSubjects((prev) => [...prev, sub]);
  };

  const handleRenameSubject = async (subjectId: string, newTitle: string) => {
    if (!user) return;
    await renameSubject(user.id, subjectId, newTitle, user.isDemo);
    setSubjects((prev) => prev.map((s) => (s.id === subjectId ? { ...s, title: newTitle } : s)));
  };

  const handleDeleteSubject = async (subjectId: string) => {
    if (!user) return;
    await deleteSubject(user.id, subjectId, user.isDemo);
    setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    setChecklistItems((prev) => prev.filter((c) => c.subject_id !== subjectId));
    setFiles((prev) => prev.filter((f) => f.subject_id !== subjectId));
  };

  const handleToggleItem = async (itemId: string, isDone: boolean) => {
    if (!user) return;
    setChecklistItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, is_done: isDone } : i)));
    await toggleChecklistItem(user.id, itemId, isDone, user.isDemo);
  };

  const handleSaveChecklistSnapshot = async (subjectId: string, updatedForSubject: ChecklistItem[]) => {
    if (!user) return;
    setChecklistItems((prev) => prev.filter((i) => i.subject_id !== subjectId).concat(updatedForSubject));
    await saveChecklistItemsSnapshot(user.id, subjectId, updatedForSubject, user.isDemo);
  };

  const handleUploadFile = async (subjectId: string, category: FileCategory, file: File) => {
    if (!user) return;
    const created = await uploadStudyFile(user.id, subjectId, category, file, user.isDemo);
    setFiles((prev) => [created, ...prev]);
  };

  const handleDeleteFile = async (file: StudyFile) => {
    if (!user) return;
    await deleteStudyFile(user.id, file, user.isDemo);
    setFiles((prev) => prev.filter((f) => f.id !== file.id));
  };

  const handleSaveAiSyllabus = async (
    parsed: ParsedSyllabus,
    targetSubjectId?: string,
    sourcePdf?: File,
  ) => {
    if (!user) return;
    let subId = targetSubjectId;
    if (!subId) {
      // Reuse existing subject in the active semester if title matches (prevents duplicate cards)
      const existing = subjects.find(
        (s) =>
          s.semester_id === activeSemesterId &&
          s.title.trim().toLowerCase() === parsed.subject.trim().toLowerCase(),
      );
      if (existing) {
        subId = existing.id;
      } else {
        const createdSub = await createSubject(user.id, activeSemesterId, parsed.subject, 'lavender', user.isDemo);
        setSubjects((prev) => [...prev, createdSub]);
        subId = createdSub.id;
      }
    } else {
      await renameSubject(user.id, subId, parsed.subject, user.isDemo);
      setSubjects((prev) => prev.map((s) => (s.id === subId ? { ...s, title: parsed.subject } : s)));
    }

    const newItems = await replaceSubjectChecklist(user.id, subId, parsed, user.isDemo);
    setChecklistItems((prev) => prev.filter((i) => i.subject_id !== subId).concat(newItems));

    if (sourcePdf) {
      const syllabusName = sourcePdf.name.toLowerCase().includes('syllabus')
        ? sourcePdf.name
        : `Syllabus - ${sourcePdf.name}`;
      const pdfFile = new File([sourcePdf], syllabusName, { type: sourcePdf.type || 'application/pdf' });
      const savedFile = await uploadStudyFile(user.id, subId, 'Notes', pdfFile, user.isDemo);
      setFiles((prev) => [savedFile, ...prev]);
    }

    setScreen({ name: 'subject', subjectId: subId, initialTab: 'Checklist' });
  };

  const handleExportAll = async () => {
    if (!user || exporting) return;
    setExporting(true);
    try {
      await exportAllAsZip(semesters, subjects, checklistItems, files, user.isDemo);
    } finally {
      setExporting(false);
    }
  };

  if (!user || screen.name === 'login') {
    return (
      <LoginScreen
        isSupabaseConfigured={isSupabaseConfigured}
        loading={authLoading}
        error={authError}
        onGoogleLogin={handleGoogleLogin}
        onEmailLogin={handleEmailLogin}
        onDemoLogin={handleDemoLogin}
      />
    );
  }

  if (pinGate !== 'none') {
    return (
      <PinLockScreen
        mode={pinGate}
        userName={user.name}
        expectedPin={savedPin}
        onUnlock={() => {
          sessionStorage.setItem(`studydo_pin_unlocked_${user.id}`, '1');
          setPinGate('none');
        }}
        onSavePin={(newPin) => {
          localStorage.setItem(`studydo_pin_${user.id}`, newPin);
          localStorage.removeItem(`studydo_pin_skipped_${user.id}`);
          sessionStorage.setItem(`studydo_pin_unlocked_${user.id}`, '1');
          setSavedPin(newPin);
          setPinGate('none');
        }}
        onSkipSetup={() => {
          localStorage.setItem(`studydo_pin_skipped_${user.id}`, '1');
          sessionStorage.setItem(`studydo_pin_unlocked_${user.id}`, '1');
          setPinGate('none');
        }}
        onForgotPin={() => {
          localStorage.removeItem(`studydo_pin_${user.id}`);
          sessionStorage.removeItem(`studydo_pin_unlocked_${user.id}`);
          setSavedPin('');
          setPinGate('none');
          void handleLogout();
        }}
      />
    );
  }

  const activeSubject =
    screen.name === 'subject' ? subjects.find((s) => s.id === screen.subjectId) : undefined;

  return (
    <div className="min-h-screen bg-studydo-mesh flex flex-col">
      <div className="flex-1 w-full max-w-5xl mx-auto flex flex-col">
          {screen.name === 'home' && (
            <HomeScreen
              user={user}
              semesters={semesters}
              activeSemesterId={activeSemesterId}
              onSelectSemester={setActiveSemesterId}
              onAddSemester={handleAddSemester}
              onRenameSemester={handleRenameSemester}
              onDeleteSemester={handleDeleteSemester}
              subjects={subjects}
              checklistItems={checklistItems}
              files={files}
              onOpenSubject={(subjectId) => setScreen({ name: 'subject', subjectId })}
              onAddSubject={handleAddSubject}
              onRenameSubject={handleRenameSubject}
              onDeleteSubject={handleDeleteSubject}
              onOpenAiUpload={() => setScreen({ name: 'ai-preview' })}
              onOpenSearch={() => setSearchOpen(true)}
              onOpenPinLock={() => {
                sessionStorage.removeItem(`studydo_pin_unlocked_${user.id}`);
                setPinGate(savedPin ? 'unlock' : 'setup');
              }}
              onLogout={handleLogout}
            />
          )}

          {screen.name === 'subject' && activeSubject && (
            <SubjectScreen
              subject={activeSubject}
              initialTab={screen.initialTab}
              items={checklistItems.filter((i) => i.subject_id === activeSubject.id)}
              files={files.filter((f) => f.subject_id === activeSubject.id)}
              onBack={() => setScreen({ name: 'home' })}
              onToggleItem={handleToggleItem}
              onSaveChecklistSnapshot={(items) => handleSaveChecklistSnapshot(activeSubject.id, items)}
              onUploadFile={(cat, f) => handleUploadFile(activeSubject.id, cat, f)}
              onDeleteFile={handleDeleteFile}
              onOpenFile={(f) => setViewerFile(f)}
              onOpenAiForSubject={() =>
                setScreen({ name: 'ai-preview', targetSubjectId: activeSubject.id })
              }
              userId={user.id}
            />
          )}

          {screen.name === 'ai-preview' && (
            <AiPreviewScreen
              isDemo={user.isDemo}
              targetSubjectTitle={
                screen.targetSubjectId
                  ? subjects.find((s) => s.id === screen.targetSubjectId)?.title
                  : undefined
              }
              onBack={() =>
                screen.targetSubjectId
                  ? setScreen({ name: 'subject', subjectId: screen.targetSubjectId })
                  : setScreen({ name: 'home' })
              }
              onSave={(parsed, sourcePdf) =>
                handleSaveAiSyllabus(parsed, screen.targetSubjectId, sourcePdf)
              }
            />
          )}
      </div>

      {screen.name === 'home' && (
        <BottomNav
          active="home"
          onHome={() => setScreen({ name: 'home' })}
          onSearch={() => setSearchOpen(true)}
          onAiUpload={() => setScreen({ name: 'ai-preview' })}
          onExportAll={handleExportAll}
          exporting={exporting}
        />
      )}

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        subjects={subjects}
        checklistItems={checklistItems}
        files={files}
        onSelectSubject={(subjectId) => setScreen({ name: 'subject', subjectId })}
        onOpenFile={(f) => setViewerFile(f)}
      />

      <FileViewerModal
        file={viewerFile}
        isDemo={user.isDemo}
        onClose={() => setViewerFile(null)}
      />
    </div>
  );
}

export default App;
