export type ChecklistLevel = 'unit' | 'topic' | 'subtopic';
export type FileCategory = 'Notes' | 'PPTs' | 'Practicals';
export type SubjectTheme = 'dark' | 'lavender' | 'white' | 'peach';

export interface Semester {
  id: string;
  user_id: string;
  name: string;
  created_at?: string;
}

export interface Subject {
  id: string;
  user_id: string;
  semester_id: string;
  title: string;
  theme: SubjectTheme;
  created_at?: string;
}

export interface ChecklistItem {
  id: string;
  user_id: string;
  subject_id: string;
  parent_id: string | null;
  level: ChecklistLevel;
  title: string;
  position: number;
  is_done: boolean;
  created_at?: string;
}

export interface StudyFile {
  id: string;
  user_id: string;
  subject_id: string;
  category: FileCategory;
  name: string;
  storage_path: string;
  mime_type: string;
  size: number;
  created_at?: string;
}

export interface ParsedTopic {
  title: string;
  subtopics: string[];
}

export interface ParsedUnit {
  title: string;
  topics: ParsedTopic[];
}

export interface ParsedSyllabus {
  subject: string;
  units: ParsedUnit[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  isDemo: boolean;
}

export type AppScreen =
  | { name: 'login' }
  | { name: 'home' }
  | { name: 'subject'; subjectId: string; initialTab?: 'Checklist' | FileCategory }
  | { name: 'ai-preview'; initialData?: ParsedSyllabus; targetSubjectId?: string };
