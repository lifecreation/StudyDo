-- StudyDo Database Schema & Row Level Security
-- Matches StudyDo PRD: semesters, subjects, checklist_items, files + private storage bucket

create extension if not exists "pgcrypto";

-- 1. Semesters
create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.semesters enable row level security;

create policy "Users can view own semesters"
  on public.semesters for select
  using (auth.uid() = user_id);

create policy "Users can insert own semesters"
  on public.semesters for insert
  with check (auth.uid() = user_id);

create policy "Users can update own semesters"
  on public.semesters for update
  using (auth.uid() = user_id);

create policy "Users can delete own semesters"
  on public.semesters for delete
  using (auth.uid() = user_id);

-- 2. Subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  semester_id uuid not null references public.semesters(id) on delete cascade,
  title text not null,
  theme text not null default 'dark',
  created_at timestamptz not null default now()
);

alter table public.subjects enable row level security;

create policy "Users can view own subjects"
  on public.subjects for select
  using (auth.uid() = user_id);

create policy "Users can insert own subjects"
  on public.subjects for insert
  with check (auth.uid() = user_id);

create policy "Users can update own subjects"
  on public.subjects for update
  using (auth.uid() = user_id);

create policy "Users can delete own subjects"
  on public.subjects for delete
  using (auth.uid() = user_id);

-- 3. Checklist Items (unit / topic / subtopic)
create table if not exists public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  parent_id uuid references public.checklist_items(id) on delete cascade,
  level text not null check (level in ('unit', 'topic', 'subtopic')),
  title text not null,
  position integer not null default 0,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_checklist_subject_pos
  on public.checklist_items(subject_id, position);

alter table public.checklist_items enable row level security;

create policy "Users can view own checklist items"
  on public.checklist_items for select
  using (auth.uid() = user_id);

create policy "Users can insert own checklist items"
  on public.checklist_items for insert
  with check (auth.uid() = user_id);

create policy "Users can update own checklist items"
  on public.checklist_items for update
  using (auth.uid() = user_id);

create policy "Users can delete own checklist items"
  on public.checklist_items for delete
  using (auth.uid() = user_id);

-- 4. Files (Notes, PPTs, Practicals)
create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  category text not null check (category in ('Notes', 'PPTs', 'Practicals')),
  name text not null,
  storage_path text not null,
  mime_type text not null,
  size bigint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_files_subject_category
  on public.files(subject_id, category);

alter table public.files enable row level security;

create policy "Users can view own files"
  on public.files for select
  using (auth.uid() = user_id);

create policy "Users can insert own files"
  on public.files for insert
  with check (auth.uid() = user_id);

create policy "Users can update own files"
  on public.files for update
  using (auth.uid() = user_id);

create policy "Users can delete own files"
  on public.files for delete
  using (auth.uid() = user_id);

-- 5. Private Storage Bucket & RLS
insert into storage.buckets (id, name, public)
values ('studydo-files', 'studydo-files', false)
on conflict (id) do nothing;

create policy "Users can upload own study files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'studydo-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can read own study files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'studydo-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own study files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'studydo-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
