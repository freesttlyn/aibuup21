
import { createClient } from '@supabase/supabase-js';

const getEnv = (key: string): string => {
  // 1. 브라우저 로컬 저장소 확인 (개발용)
  if (typeof window !== 'undefined') {
    const local = localStorage.getItem(key);
    if (local) return local;
  }

  // 2. Vite 환경 변수 확인 (배포용)
  const viteEnv = (import.meta as any).env;
  if (viteEnv && viteEnv[key]) return viteEnv[key];

  // 3. 시스템 환경 변수 확인
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key] as string;
  }

  return '';
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL');
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY');

// 설정이 올바르게 되었는지 확인
export const isConfigured = 
  supabaseUrl && 
  supabaseUrl.startsWith('https://') && 
  supabaseAnonKey && 
  supabaseAnonKey.length > 10;

export const isDemoMode = !isConfigured;

// 수퍼베이스 손님용 도구(클라이언트) 생성
export const supabase = createClient(
  isConfigured ? supabaseUrl : 'https://placeholder-project.supabase.co',
  isConfigured ? supabaseAnonKey : 'placeholder-key'
);
