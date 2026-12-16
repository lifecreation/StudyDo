import { ChecklistItem } from '../types/studydo';

/**
 * Compute completion stats for a subject's checklist items.
 * Leaf items (subtopics, or topics without subtopics) drive the % so every tick updates unit & subject %.
 */
export function getSubjectProgress(items: ChecklistItem[]): {
  done: number;
  total: number;
  percent: number;
} {
  if (items.length === 0) return { done: 0, total: 0, percent: 0 };

  const subtopics = items.filter((i) => i.level === 'subtopic');
  const topics = items.filter((i) => i.level === 'topic');
  const topicsWithChildren = new Set(subtopics.map((s) => s.parent_id));
  const leafTopics = topics.filter((t) => !topicsWithChildren.has(t.id));

  const leaves = [...subtopics, ...leafTopics];
  if (leaves.length === 0) {
    // Fallback if only units exist
    const units = items.filter((i) => i.level === 'unit');
    const done = units.filter((u) => u.is_done).length;
    return {
      done,
      total: units.length,
      percent: units.length ? Math.round((done / units.length) * 100) : 0,
    };
  }

  const done = leaves.filter((l) => l.is_done).length;
  return {
    done,
    total: leaves.length,
    percent: Math.round((done / leaves.length) * 100),
  };
}

export function getUnitProgress(unitId: string, allSubjectItems: ChecklistItem[]): {
  done: number;
  total: number;
  percent: number;
} {
  const unitTopics = allSubjectItems.filter(
    (i) => i.level === 'topic' && i.parent_id === unitId,
  );
  const topicIds = new Set(unitTopics.map((t) => t.id));
  const unitSubtopics = allSubjectItems.filter(
    (i) => i.level === 'subtopic' && i.parent_id && topicIds.has(i.parent_id),
  );

  const topicsWithChildren = new Set(unitSubtopics.map((s) => s.parent_id));
  const leafTopics = unitTopics.filter((t) => !topicsWithChildren.has(t.id));
  const leaves = [...unitSubtopics, ...leafTopics];

  if (leaves.length === 0) {
    const unit = allSubjectItems.find((i) => i.id === unitId);
    return {
      done: unit?.is_done ? 1 : 0,
      total: 1,
      percent: unit?.is_done ? 100 : 0,
    };
  }

  const done = leaves.filter((l) => l.is_done).length;
  return {
    done,
    total: leaves.length,
    percent: Math.round((done / leaves.length) * 100),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export const FREE_STORAGE_LIMIT_BYTES = 1024 * 1024 * 1024; // 1 GB
export const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB per file
