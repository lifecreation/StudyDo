# StudyDo — Smart Syllabus Checklist & Study Vault

StudyDo is a mobile-first + desktop PWA built from `StudyDo PRD.pdf`. It converts syllabus PDFs into interactive tick-off checklists and keeps all subject files (Notes, PPTs, Practicals) organized in one place.

## Features Implemented
- **P0 — Google Login & Cloud Sync** (via Supabase Auth) + **Offline/Local Demo Mode**
- **P0 — Semesters & Subjects** (add, rename, delete, semester switcher)
- **P0 — Syllabus PDF → AI Checklist** (Supabase Edge Function `parse-syllabus` using Gemini, strict prompt rule, server-side JSON validation)
- **P0 — Preview & Edit** (edit subject title, add/edit/delete/reorder units, topics, subtopics before saving; Retry & Manual creation fallback)
- **P0 — Tick-off & Progress** (subtopic ticks update Unit %, Subject %, and Semester % immediately)
- **P0 — Notes, PPTs, Practicals Vault** (private Supabase Storage bucket + signed URLs, 50 MB per-file & 1 GB storage meter)
- **P0 — In-App File Viewer** (PDF via PDF.js, Images, Word `.docx` via `docx-preview`, Excel/CSV `.xlsx`/`.csv` via SheetJS with sheet tabs)
- **P1 — Search & Export All ZIP** (instant topic/file search + one-click ZIP export of all checklists and files)

## Quick Start (Local)
1. Install **Node.js LTS** (https://nodejs.org) if not already installed.
2. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
3. You can test the full UI immediately in **Local Demo Mode** without any API keys.

## Supabase + Gemini Production Setup
1. Create a Supabase project and run [`supabase/migrations/001_init_studydo.sql`](supabase/migrations/001_init_studydo.sql) in the SQL Editor.
2. Enable **Google** provider under **Authentication → Providers**.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Deploy the Edge Function and set secrets:
   ```bash
   supabase functions deploy parse-syllabus
   supabase secrets set GEMINI_API_KEY=your_key GEMINI_MODEL=gemini-2.5-flash-lite GEMINI_FALLBACK_MODEL=gemini-2.5-flash
   ```
5. Deploy frontend to **Vercel** or **GitHub Pages** (`npm run build`).
