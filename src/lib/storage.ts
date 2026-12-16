import {
  ChecklistItem,
  FileCategory,
  ParsedSyllabus,
  Semester,
  StudyFile,
  Subject,
  SubjectTheme,
} from '../types/studydo';
import { supabase } from './supabase';

const LS_KEY = 'studydo_demo_data_v1';
const IDB_NAME = 'studydo_files_db';
const IDB_STORE = 'blobs';

interface DemoStore {
  semesters: Semester[];
  subjects: Subject[];
  checklist_items: ChecklistItem[];
  files: StudyFile[];
}

function uid(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// --- IndexedDB helpers for local demo file blobs ---
function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveLocalBlob(path: string, blob: Blob): Promise<void> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, path);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getLocalBlob(path: string): Promise<Blob | null> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(path);
    req.onsuccess = () => resolve((req.result as Blob) || null);
    req.onerror = () => reject(req.error);
  });
}

async function deleteLocalBlob(path: string): Promise<void> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(path);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function createInitialDemoData(userId: string): DemoStore {
  const sem3Id = uid();
  const sem4Id = uid();
  const dbmsId = uid();
  const osId = uid();
  const cnId = uid();

  const u1 = uid();
  const u1t1 = uid();
  const u1t2 = uid();
  const u2 = uid();
  const u2t1 = uid();

  const osU1 = uid();
  const osU1t1 = uid();

  return {
    semesters: [
      { id: sem3Id, user_id: userId, name: 'Semester 3' },
      { id: sem4Id, user_id: userId, name: 'Semester 4' },
    ],
    subjects: [
      { id: dbmsId, user_id: userId, semester_id: sem3Id, title: 'Database Management Systems', theme: 'dark' },
      { id: osId, user_id: userId, semester_id: sem3Id, title: 'Operating Systems', theme: 'lavender' },
      { id: cnId, user_id: userId, semester_id: sem3Id, title: 'Computer Networks', theme: 'white' },
    ],
    checklist_items: [
      { id: u1, user_id: userId, subject_id: dbmsId, parent_id: null, level: 'unit', title: 'Unit 1: Introduction & ER Model', position: 0, is_done: false },
      { id: u1t1, user_id: userId, subject_id: dbmsId, parent_id: u1, level: 'topic', title: 'DBMS Architecture', position: 0, is_done: false },
      { id: uid(), user_id: userId, subject_id: dbmsId, parent_id: u1t1, level: 'subtopic', title: '1-tier architecture', position: 0, is_done: true },
      { id: uid(), user_id: userId, subject_id: dbmsId, parent_id: u1t1, level: 'subtopic', title: '2-tier architecture', position: 1, is_done: true },
      { id: uid(), user_id: userId, subject_id: dbmsId, parent_id: u1t1, level: 'subtopic', title: '3-tier architecture', position: 2, is_done: false },
      { id: u1t2, user_id: userId, subject_id: dbmsId, parent_id: u1, level: 'topic', title: 'ER Diagrams & Keys', position: 1, is_done: false },
      { id: uid(), user_id: userId, subject_id: dbmsId, parent_id: u1t2, level: 'subtopic', title: 'Primary, Candidate & Foreign Keys', position: 0, is_done: true },
      { id: uid(), user_id: userId, subject_id: dbmsId, parent_id: u1t2, level: 'subtopic', title: 'Weak Entity Sets', position: 1, is_done: false },
      { id: u2, user_id: userId, subject_id: dbmsId, parent_id: null, level: 'unit', title: 'Unit 2: Normalization & SQL', position: 1, is_done: false },
      { id: u2t1, user_id: userId, subject_id: dbmsId, parent_id: u2, level: 'topic', title: 'Normal Forms (1NF to BCNF)', position: 0, is_done: false },
      { id: uid(), user_id: userId, subject_id: dbmsId, parent_id: u2t1, level: 'subtopic', title: 'Functional Dependencies', position: 0, is_done: false },
      { id: uid(), user_id: userId, subject_id: dbmsId, parent_id: u2t1, level: 'subtopic', title: 'BCNF Decomposition', position: 1, is_done: false },

      { id: osU1, user_id: userId, subject_id: osId, parent_id: null, level: 'unit', title: 'Unit 1: Process Management', position: 0, is_done: false },
      { id: osU1t1, user_id: userId, subject_id: osId, parent_id: osU1, level: 'topic', title: 'CPU Scheduling Algorithms', position: 0, is_done: false },
      { id: uid(), user_id: userId, subject_id: osId, parent_id: osU1t1, level: 'subtopic', title: 'FCFS & SJF', position: 0, is_done: true },
      { id: uid(), user_id: userId, subject_id: osId, parent_id: osU1t1, level: 'subtopic', title: 'Round Robin', position: 1, is_done: false },
    ],
    files: [],
  };
}

function readDemoStore(userId: string): DemoStore {
  const raw = localStorage.getItem(LS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as DemoStore;
    } catch {
      // fall through to reset
    }
  }
  const initial = createInitialDemoData(userId);
  localStorage.setItem(LS_KEY, JSON.stringify(initial));
  return initial;
}

function writeDemoStore(store: DemoStore): void {
  localStorage.setItem(LS_KEY, JSON.stringify(store));
}

export async function fetchAllUserData(userId: string, isDemo: boolean): Promise<DemoStore> {
  if (isDemo || !supabase) {
    return readDemoStore(userId);
  }

  const [semRes, subRes, chkRes, fileRes] = await Promise.all([
    supabase.from('semesters').select('*').order('created_at', { ascending: true }),
    supabase.from('subjects').select('*').order('created_at', { ascending: true }),
    supabase.from('checklist_items').select('*').order('position', { ascending: true }),
    supabase.from('files').select('*').order('created_at', { ascending: false }),
  ]);

  if (semRes.error) throw semRes.error;
  if (subRes.error) throw subRes.error;
  if (chkRes.error) throw chkRes.error;
  if (fileRes.error) throw fileRes.error;

  return {
    semesters: semRes.data as Semester[],
    subjects: subRes.data as Subject[],
    checklist_items: chkRes.data as ChecklistItem[],
    files: fileRes.data as StudyFile[],
  };
}

export async function createSemester(userId: string, name: string, isDemo: boolean): Promise<Semester> {
  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    const sem: Semester = { id: uid(), user_id: userId, name };
    store.semesters.push(sem);
    writeDemoStore(store);
    return sem;
  }
  const { data, error } = await supabase
    .from('semesters')
    .insert({ user_id: userId, name })
    .select()
    .single();
  if (error) throw error;
  return data as Semester;
}

export async function renameSemester(
  userId: string,
  semesterId: string,
  name: string,
  isDemo: boolean,
): Promise<void> {
  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    store.semesters = store.semesters.map((s) => (s.id === semesterId ? { ...s, name } : s));
    writeDemoStore(store);
    return;
  }
  const { error } = await supabase.from('semesters').update({ name }).eq('id', semesterId);
  if (error) throw error;
}

export async function deleteSemester(
  userId: string,
  semesterId: string,
  isDemo: boolean,
): Promise<void> {
  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    const subjectIds = new Set(
      store.subjects.filter((s) => s.semester_id === semesterId).map((s) => s.id),
    );
    const filesToDelete = store.files.filter((f) => subjectIds.has(f.subject_id));
    for (const f of filesToDelete) {
      await deleteLocalBlob(f.storage_path).catch(() => {});
    }
    store.semesters = store.semesters.filter((s) => s.id !== semesterId);
    store.subjects = store.subjects.filter((s) => s.semester_id !== semesterId);
    store.checklist_items = store.checklist_items.filter((c) => !subjectIds.has(c.subject_id));
    store.files = store.files.filter((f) => !subjectIds.has(f.subject_id));
    writeDemoStore(store);
    return;
  }
  const { error } = await supabase.from('semesters').delete().eq('id', semesterId);
  if (error) throw error;
}

export async function createSubject(
  userId: string,
  semesterId: string,
  title: string,
  theme: SubjectTheme,
  isDemo: boolean,
): Promise<Subject> {
  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    const sub: Subject = { id: uid(), user_id: userId, semester_id: semesterId, title, theme };
    store.subjects.push(sub);
    writeDemoStore(store);
    return sub;
  }
  const { data, error } = await supabase
    .from('subjects')
    .insert({ user_id: userId, semester_id: semesterId, title, theme })
    .select()
    .single();
  if (error) throw error;
  return data as Subject;
}

export async function renameSubject(
  userId: string,
  subjectId: string,
  title: string,
  isDemo: boolean,
): Promise<void> {
  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    store.subjects = store.subjects.map((s) => (s.id === subjectId ? { ...s, title } : s));
    writeDemoStore(store);
    return;
  }
  const { error } = await supabase.from('subjects').update({ title }).eq('id', subjectId);
  if (error) throw error;
}

export async function deleteSubject(userId: string, subjectId: string, isDemo: boolean): Promise<void> {
  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    const filesToDelete = store.files.filter((f) => f.subject_id === subjectId);
    for (const f of filesToDelete) {
      await deleteLocalBlob(f.storage_path).catch(() => {});
    }
    store.subjects = store.subjects.filter((s) => s.id !== subjectId);
    store.checklist_items = store.checklist_items.filter((c) => c.subject_id !== subjectId);
    store.files = store.files.filter((f) => f.subject_id !== subjectId);
    writeDemoStore(store);
    return;
  }
  const { error } = await supabase.from('subjects').delete().eq('id', subjectId);
  if (error) throw error;
}

export async function toggleChecklistItem(
  userId: string,
  itemId: string,
  isDone: boolean,
  isDemo: boolean,
): Promise<void> {
  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    store.checklist_items = store.checklist_items.map((item) =>
      item.id === itemId ? { ...item, is_done: isDone } : item,
    );
    writeDemoStore(store);
    return;
  }
  const { error } = await supabase.from('checklist_items').update({ is_done: isDone }).eq('id', itemId);
  if (error) throw error;
}

export async function replaceSubjectChecklist(
  userId: string,
  subjectId: string,
  parsed: ParsedSyllabus,
  isDemo: boolean,
): Promise<ChecklistItem[]> {
  const newItems: ChecklistItem[] = [];

  parsed.units.forEach((unit, uIdx) => {
    const unitId = uid();
    newItems.push({
      id: unitId,
      user_id: userId,
      subject_id: subjectId,
      parent_id: null,
      level: 'unit',
      title: unit.title,
      position: uIdx,
      is_done: false,
    });

    unit.topics.forEach((topic, tIdx) => {
      const topicId = uid();
      newItems.push({
        id: topicId,
        user_id: userId,
        subject_id: subjectId,
        parent_id: unitId,
        level: 'topic',
        title: topic.title,
        position: tIdx,
        is_done: false,
      });

      topic.subtopics.forEach((sub, sIdx) => {
        newItems.push({
          id: uid(),
          user_id: userId,
          subject_id: subjectId,
          parent_id: topicId,
          level: 'subtopic',
          title: sub,
          position: sIdx,
          is_done: false,
        });
      });
    });
  });

  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    store.checklist_items = store.checklist_items.filter((i) => i.subject_id !== subjectId).concat(newItems);
    writeDemoStore(store);
    return newItems;
  }

  // Delete existing items for subject then insert new tree
  const { error: delErr } = await supabase.from('checklist_items').delete().eq('subject_id', subjectId);
  if (delErr) throw delErr;

  if (newItems.length > 0) {
    const { error: insErr } = await supabase.from('checklist_items').insert(newItems);
    if (insErr) throw insErr;
  }
  return newItems;
}

export async function saveChecklistItemsSnapshot(
  userId: string,
  subjectId: string,
  items: ChecklistItem[],
  isDemo: boolean,
): Promise<void> {
  if (isDemo || !supabase) {
    const store = readDemoStore(userId);
    store.checklist_items = store.checklist_items.filter((i) => i.subject_id !== subjectId).concat(items);
    writeDemoStore(store);
    return;
  }

  const { error: delErr } = await supabase.from('checklist_items').delete().eq('subject_id', subjectId);
  if (delErr) throw delErr;

  if (items.length > 0) {
    const { error: insErr } = await supabase.from('checklist_items').insert(items);
    if (insErr) throw insErr;
  }
}

export async function uploadStudyFile(
  userId: string,
  subjectId: string,
  category: FileCategory,
  file: File,
  isDemo: boolean,
): Promise<StudyFile> {
  const storagePath = `${userId}/${subjectId}/${uid()}-${file.name}`;
  const mimeType = file.type || 'application/octet-stream';

  if (isDemo || !supabase) {
    await saveLocalBlob(storagePath, file);
    const store = readDemoStore(userId);
    const record: StudyFile = {
      id: uid(),
      user_id: userId,
      subject_id: subjectId,
      category,
      name: file.name,
      storage_path: storagePath,
      mime_type: mimeType,
      size: file.size,
      created_at: new Date().toISOString(),
    };
    store.files.unshift(record);
    writeDemoStore(store);
    return record;
  }

  const { error: upErr } = await supabase.storage.from('studydo-files').upload(storagePath, file, {
    contentType: mimeType,
    upsert: false,
  });
  if (upErr) throw upErr;

  const { data, error: dbErr } = await supabase
    .from('files')
    .insert({
      user_id: userId,
      subject_id: subjectId,
      category,
      name: file.name,
      storage_path: storagePath,
      mime_type: mimeType,
      size: file.size,
    })
    .select()
    .single();
  if (dbErr) throw dbErr;

  return data as StudyFile;
}

export async function deleteStudyFile(
  userId: string,
  file: StudyFile,
  isDemo: boolean,
): Promise<void> {
  if (isDemo || !supabase) {
    await deleteLocalBlob(file.storage_path).catch(() => {});
    const store = readDemoStore(userId);
    store.files = store.files.filter((f) => f.id !== file.id);
    writeDemoStore(store);
    return;
  }

  await supabase.storage.from('studydo-files').remove([file.storage_path]);
  const { error } = await supabase.from('files').delete().eq('id', file.id);
  if (error) throw error;
}

export async function getStudyFileBlob(file: StudyFile, isDemo: boolean): Promise<Blob> {
  if (isDemo || !supabase) {
    const blob = await getLocalBlob(file.storage_path);
    if (!blob) throw new Error('File blob not found in local browser storage');
    return blob;
  }

  const { data, error } = await supabase.storage
    .from('studydo-files')
    .createSignedUrl(file.storage_path, 3600);
  if (error || !data?.signedUrl) throw error || new Error('Could not create signed URL');

  const res = await fetch(data.signedUrl);
  if (!res.ok) throw new Error('Failed to fetch file from storage');
  return await res.blob();
}

export async function parseSyllabusWithAI(file: File, isDemo: boolean): Promise<ParsedSyllabus> {
  let edgeErrorMsg: string | null = null;

  if (!isDemo && supabase) {
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const pdfBase64 = btoa(binary);

      const { data, error } = await supabase.functions.invoke('parse-syllabus', {
        body: { pdfBase64 },
      });
      if (!error && data && !data.error) {
        return data as ParsedSyllabus;
      }
      edgeErrorMsg = error?.message || data?.error || 'Edge Function unavailable';
    } catch (err) {
      edgeErrorMsg = err instanceof Error ? err.message : 'Edge Function unavailable';
    }
  }

  // Local PDF parser fallback using pdfjs-dist with Y-coordinate line reconstruction
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const lines: string[] = [];
  for (let p = 1; p <= Math.min(pdf.numPages, 15); p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();

    // Group text items by Y coordinate (rounded to 3px) to reconstruct actual visual lines
    const rows = new Map<number, Array<{ x: number; str: string }>>();
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const x = item.transform[4] as number;
      const y = Math.round((item.transform[5] as number) / 4) * 4;
      const existing = rows.get(y) || [];
      existing.push({ x, str: item.str });
      rows.set(y, existing);
    }

    const sortedYs = Array.from(rows.keys()).sort((a, b) => b - a);
    for (const y of sortedYs) {
      const rowItems = rows.get(y)!.sort((a, b) => a.x - b.x);
      const lineText = rowItems.map((r) => r.str).join(' ').replace(/\s+/g, ' ').trim();
      if (lineText) lines.push(lineText);
    }
  }

  if (lines.length === 0) {
    throw new Error(
      edgeErrorMsg
        ? `Scanned PDF detected and AI Edge Function is not reachable (${edgeErrorMsg}). Deploy parse-syllabus or create manually.`
        : 'Scanned PDF detected. Deploy Supabase + Gemini Edge Function for OCR syllabus extraction, or create manually.',
    );
  }

  // Detect subject title from first course-like heading (e.g., "CAP206:DATABASE MANAGEMENT SYSTEMS")
  let subjectGuess = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Extracted Subject';
  for (const line of lines.slice(0, 6)) {
    if (
      !/^(L:\d|T:\d|Course Outcomes|CO\d|Page|Session)/i.test(line) &&
      line.length >= 5 &&
      line.length <= 100
    ) {
      subjectGuess = line.replace(/:/g, ': ').replace(/\s+/g, ' ').trim();
      break;
    }
  }

  const unitRegex = /^(Unit|Module|Chapter)\s*[-:]?\s*([IVXLCDM]+|\d+)\b\s*(.*)$/i;
  const practicalStartRegex = /^(List of Practicals|List of Experiments|Practicals)\b/i;
  const stopSectionRegex = /^(Text Books|References|Suggested Readings|Course Outcomes)\b/i;

  const units: ParsedSyllabus['units'] = [];
  let currentUnitTitle = '';
  let currentBuffer: string[] = [];
  let inPracticals = false;
  let inIgnoredSection = false;
  const practicalItems: string[] = [];

  const flushUnit = () => {
    if (!currentUnitTitle) return;
    const joined = currentBuffer
      .join(' ')
      .replace(/,{2,}/g, ',')
      .replace(/\s+/g, ' ')
      .trim();

    let topicHeading = 'Topics';
    let rawBody = joined;

    // Split "Fundamentals of DBMS : topic1, topic2, ..."
    const colonIdx = joined.indexOf(':');
    if (colonIdx > 0 && colonIdx < 65) {
      topicHeading = joined.slice(0, colonIdx).trim();
      rawBody = joined.slice(colonIdx + 1).trim();
    }

    // Split by comma outside parentheses
    const subtopics = rawBody
      .split(/,(?![^(]*\))/)
      .map((s) => s.trim())
      .filter((s) => s.length > 1);

    const fullUnitTitle =
      topicHeading !== 'Topics' && !currentUnitTitle.toLowerCase().includes(topicHeading.toLowerCase())
        ? `${currentUnitTitle}: ${topicHeading}`
        : currentUnitTitle;

    units.push({
      title: fullUnitTitle,
      topics: [
        {
          title: topicHeading,
          subtopics,
        },
      ],
    });
    currentBuffer = [];
  };

  for (const line of lines) {
    if (/^(Session|Page\s*\d+|L:\s*\d+\s*T:\s*\d+)/i.test(line)) continue;
    if (/^CO\d+\s*::/i.test(line)) continue;

    if (stopSectionRegex.test(line)) {
      if (/^Course Outcomes/i.test(line)) {
        inIgnoredSection = true;
        continue;
      }
      flushUnit();
      currentUnitTitle = '';
      inPracticals = false;
      inIgnoredSection = true;
      continue;
    }

    if (practicalStartRegex.test(line)) {
      flushUnit();
      currentUnitTitle = '';
      inIgnoredSection = false;
      inPracticals = true;
      continue;
    }

    const unitMatch = line.match(unitRegex);
    if (unitMatch) {
      flushUnit();
      inPracticals = false;
      inIgnoredSection = false;
      currentUnitTitle = `${unitMatch[1]} ${unitMatch[2].toUpperCase()}`;
      if (unitMatch[3]?.trim()) {
        currentBuffer.push(unitMatch[3].trim());
      }
      continue;
    }

    if (inIgnoredSection) continue;

    if (inPracticals) {
      if (/^List of programs/i.test(line)) continue;
      const cleaned = line.replace(/^[•\-–*\d.]+\s*/, '').trim();
      if (cleaned.length > 2) practicalItems.push(cleaned);
      continue;
    }

    if (currentUnitTitle) {
      currentBuffer.push(line);
    }
  }

  flushUnit();

  if (practicalItems.length > 0) {
    units.push({
      title: 'Practicals / Experiments',
      topics: [
        {
          title: 'List of Programs',
          subtopics: practicalItems,
        },
      ],
    });
  }

  if (units.length === 0) {
    units.push({
      title: 'Unit 1: Syllabus Topics',
      topics: [
        {
          title: 'Extracted Topics',
          subtopics: lines.slice(0, 15),
        },
      ],
    });
  }

  return { subject: subjectGuess, units };
}
