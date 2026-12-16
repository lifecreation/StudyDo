import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://cckbwlprajdhvlbtjshi.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNja2J3bHByYWpkaHZsYnRqc2hpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0NDU4NTgsImV4cCI6MjExMzAyMTg1OH0.FDVF7yYWtJH5-ow0Ojxx3p_VdtOj41aGYABdLSSB4pU';

const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const supabaseUrl =
  envUrl && !envUrl.includes('your-project-id') ? envUrl : DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  envKey && !envKey.includes('your-supabase-anon-key') ? envKey : DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
