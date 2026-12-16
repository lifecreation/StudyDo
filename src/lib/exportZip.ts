import JSZip from 'jszip';
import { ChecklistItem, Semester, StudyFile, Subject } from '../types/studydo';
import { getStudyFileBlob } from './storage';

export async function exportAllAsZip(
  semesters: Semester[],
  subjects: Subject[],
  checklistItems: ChecklistItem[],
  files: StudyFile[],
  isDemo: boolean,
): Promise<void> {
  const zip = new JSZip();

  for (const sem of semesters) {
    const semFolder = zip.folder(sem.name.replace(/[/\\?%*:|"<>]/g, '-'))!;
    const semSubjects = subjects.filter((s) => s.semester_id === sem.id);

    for (const sub of semSubjects) {
      const subFolder = semFolder.folder(sub.title.replace(/[/\\?%*:|"<>]/g, '-'))!;
      const subItems = checklistItems.filter((i) => i.subject_id === sub.id);

      // Export checklist as Markdown
      const units = subItems.filter((i) => i.level === 'unit').sort((a, b) => a.position - b.position);
      const mdLines: string[] = [`# ${sub.title}\n`];

      for (const u of units) {
        mdLines.push(`## ${u.title}`);
        const topics = subItems
          .filter((i) => i.level === 'topic' && i.parent_id === u.id)
          .sort((a, b) => a.position - b.position);

        for (const t of topics) {
          const subs = subItems
            .filter((i) => i.level === 'subtopic' && i.parent_id === t.id)
            .sort((a, b) => a.position - b.position);
          if (subs.length === 0) {
            mdLines.push(`- [${t.is_done ? 'x' : ' '}] ${t.title}`);
          } else {
            mdLines.push(`- **${t.title}**`);
            for (const s of subs) {
              mdLines.push(`  - [${s.is_done ? 'x' : ' '}] ${s.title}`);
            }
          }
        }
        mdLines.push('');
      }

      subFolder.file('Checklist.md', mdLines.join('\n'));

      const subFiles = files.filter((f) => f.subject_id === sub.id);
      for (const f of subFiles) {
        try {
          const blob = await getStudyFileBlob(f, isDemo);
          subFolder.file(`${f.category}/${f.name}`, blob);
        } catch {
          // Skip unreadable file rather than aborting entire export
        }
      }
    }
  }

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = `StudyDo-Backup-${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
