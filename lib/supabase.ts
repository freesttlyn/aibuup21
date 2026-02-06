
import { createClient } from '@supabase/supabase-js';

const getEnv = (key: string): string => {
  if (typeof window !== 'undefined') {
    const local = localStorage.getItem(key);
    if (local) return local;
  }

  // Vite specific env loading
  const viteEnv = (import.meta as any).env;
  if (viteEnv && viteEnv[key]) return viteEnv[key];

  // Process env fallback (for certain build environments)
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key] as string;
  }

  return '';
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL');
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY');

export const isConfigured = 
  supabaseUrl && 
  supabaseUrl.startsWith('https://') && 
  supabaseAnonKey && 
  supabaseAnonKey.length > 10;

export const isDemoMode = !isConfigured;

export const supabase = createClient(
  isConfigured ? supabaseUrl : 'https://placeholder-project.supabase.co',
  isConfigured ? supabaseAnonKey : 'placeholder-key'
);
