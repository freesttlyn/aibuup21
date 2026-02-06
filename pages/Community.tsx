import React, { useState, useEffect, useMemo, useContext } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { BOARD_CATEGORIES, VIP_CATEGORIES } from '../constants';
import { CommunityPost } from '../types';
import { supabase, isDemoMode } from '../lib/supabase';
import { UserContext } from '../App';

const MOCK_POSTS: CommunityPost[] = [
  { 
    id: 'demo-1', 
    title: '유튜브 쇼츠 AI 자동화 3개월 차 수익 인증 (월 180만원)', 
    author: 'AI마스터', 
    category: '수익인증', 
    created_at: new Date().toISOString(), 
    result: '월 180만원 달성', 
    daily_time: '1.5시간', 
    tool: 'Midjourney + ElevenLabs',
    content: '상세 내용...' 
  }
];

const Community: React.FC = () => {
  const { profile, user } = useContext(UserContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTopButton, setShowTopButton] = useState(false);
  const currentCategory = searchParams.get('cat') || '전체';
  
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 10;

  useEffect(() => {
    fetchPosts();
    const handleScroll = () => setShowTopButton(window.scrollY > 400);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    const localPosts = JSON.parse(localStorage.getItem('demo_posts') || '[]');

    if (isDemoMode) {
      setTimeout(() => {
        setPosts([...localPosts, ...MOCK_POSTS]);
        setLoading(false);
      }, 500);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPosts([...localPosts, ...(data || [])]);
    } catch (error) {
      console.error("Posts fetch error:", error);
      setPosts([...localPosts, ...MOCK_POSTS]);
    } finally {
      setLoading(false);
    }
  };

  const filteredPosts = useMemo(() => {
    let result = posts;
    const vipNames = VIP_CATEGORIES.map(v => v.name);

    if (currentCategory === '전체') {
      // 메인 '전체' 보기에서는 VIP 게시물을 제외하거나 권한이 있는 경우만 표시
      const canSeeVip = profile?.role === 'GOLD' || profile?.role === 'ADMIN';
      if (!canSeeVip) {
        result = posts.filter(p => !vipNames.includes(p.category));
      } else {
        result = posts;
      }
    } else {
      result = posts.filter(p => p.category === currentCategory as any);
    }
    return result;
  }, [currentCategory, posts, profile]);

  const currentPagedPosts = useMemo(() => {
    const startIndex = (currentPage - 1) * postsPerPage;
    return filteredPosts.slice(startIndex, startIndex + postsPerPage);
  }, [filteredPosts, currentPage]);

  const totalPages = Math.ceil(filteredPosts.length / postsPerPage);

  const handleCategorySelect = (catName: string, isVip: boolean) => {
    if (isVip && (!profile || (profile.role !== 'GOLD' && profile.role !== 'ADMIN'))) {
      alert('🔒 고수의 방은 GOLD 등급 이상만 입장 가능합니다.');
      return;
    }
    setSearchParams({ cat: catName });
    setCurrentPage(1);
  };

  const getCategoryColor = (category: string) => {
    const vipNames = VIP_CATEGORIES.map(v => v.name);
    if (vipNames.includes(category)) return 'bg-yellow-500 text-black';
    switch (category) {
      case '강팔이피해사례': return 'bg-red-500 text-black';
      case 'Ai부업경험담': return 'bg-amber-500 text-black';
      case '미래비전공유': return 'bg-blue-500 text-white';
      case '검증요청게시판': return 'bg-emerald-500 text-black';
      case '수익인증': return 'bg-green-500 text-black';
      case '협업및신사업제안': return 'bg-cyan-500 text-black';
      default: return 'bg-white/10 text-gray-400';
    }
  };

  return (
    <div className="pt-28 md:pt-36 pb-32 min-h-screen bg-black relative">
      <div className="max-w-7xl mx-auto px-6">
        <header className="mb-16 text-center flex flex-col items-center">
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter uppercase italic">Community</h1>
          <p className="text-gray-400 mt-6 max-w-2xl text-xl font-light">
            실시간으로 공유되는 <span className="text-emerald-400 font-bold">진짜 데이터</span>.
          </p>
        </header>

        {/* 고수의 방 섹션 */}
        <div className="max-w-5xl mx-auto mb-10 p-10 bg-yellow-500/5 border border-yellow-500/20 rounded-[3rem] relative overflow-hidden shadow-[0_0_50px_rgba(234,179,8,0.05)]">
          <div className="absolute top-0 right-0 size-64 bg-yellow-500/10 blur-[100px] -mr-32 -mt-32 pointer-events-none" />
          <div className="flex flex-col items-center mb-10 text-center relative z-10">
            <h2 className="text-yellow-500 text-3xl font-black tracking-[0.3em] uppercase mb-2 flex items-center gap-4">
              <span className="text-xl">🔒</span> 고수의방
            </h2>
            <p className="text-yellow-500/50 text-[10px] font-bold tracking-widest">GOLD GRADE ONLY ACCESS</p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 relative z-10">
            {VIP_CATEGORIES.map(cat => (
              <button 
                key={cat.id} 
                onClick={() => handleCategorySelect(cat.name, true)}
                className={`px-8 py-4 rounded-2xl border transition-all text-xs font-black tracking-tight ${
                  currentCategory === cat.name 
                    ? 'bg-yellow-500 text-black border-yellow-500 shadow-xl shadow-yellow-500/20' 
                    : 'border-yellow-500/20 text-yellow-500/50 hover:text-yellow-500 hover:border-yellow-500 bg-black/40'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* 글쓰기 섹션 */}
        <div className="max-w-5xl mx-auto mb-20">
          <div className="relative group overflow-hidden rounded-[2.5rem] bg-neutral-900 border border-emerald-500/20 p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 transition-all hover:border-emerald-500/50">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10 text-center md:text-left">
              <span className="inline-block px-3 py-1 bg-emerald-500 text-black text-[9px] font-black rounded-full uppercase tracking-widest mb-4">AI Audit System</span>
              <h3 className="text-2xl md:text-3xl font-black mb-2 tracking-tight">AI 감사관과 <span className="text-emerald-400">대화하며</span> 작성하기</h3>
              <p className="text-gray-500 text-sm font-medium italic">복잡한 폼 대신 AI 질문에 답하기만 하면 고퀄리티 리포트가 완성됩니다.</p>
            </div>
            <button 
              onClick={() => navigate('/community/write')}
              className="relative z-10 bg-emerald-500 text-black px-12 py-5 rounded-2xl font-black text-xl hover:scale-105 transition-all shadow-[0_0_30px_rgba(16,185,129,0.3)] flex items-center gap-4 group/btn"
            >
              AI 글쓰기 <span>→</span>
            </button>
          </div>
        </div>

        {/* 카테고리 필터 */}
        <div className="max-w-5xl mx-auto mb-16 text-center">
          <div className="flex flex-wrap justify-center gap-2 md:gap-3">
            {BOARD_CATEGORIES.map(cat => (
              <button 
                key={cat.id} 
                onClick={() => handleCategorySelect(cat.name, false)}
                className={`px-6 py-3.5 rounded-xl border transition-all text-[11px] md:text-xs font-black tracking-tight ${
                  currentCategory === cat.name || (currentCategory === '전체' && cat.id === 'all')
                    ? 'bg-emerald-500 text-black border-emerald-500 shadow-lg shadow-emerald-500/20' 
                    : 'border-white/10 text-gray-500 hover:text-white hover:border-white/30 bg-neutral-900/50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <div className="size-8 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4 mx-auto" />
            <p className="text-gray-500 font-bold tracking-widest text-xs uppercase">Connecting to Intelligence Archive...</p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 gap-6 mb-12">
              {currentPagedPosts.length > 0 ? currentPagedPosts.map((post) => (
                <Link 
                  key={post.id} 
                  to={`/community/${post.id}`}
                  className="group p-8 md:p-10 bg-neutral-900/40 border border-white/5 rounded-[2.5rem] md:rounded-[3rem] transition-all glow-border"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3 mb-6">
                        <span className={`text-[9px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest ${getCategoryColor(post.category)}`}>
                          {post.category}
                        </span>
                        <span className="text-gray-600 text-[10px] font-bold">
                          {post.author} • {new Date(post.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="text-2xl md:text-3xl font-black mb-4 group-hover:text-emerald-400 transition-colors">{post.title}</h3>
                      <div className="flex flex-wrap gap-4 items-center">
                        {post.result && (
                          <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-black/50 rounded-2xl border border-white/5">
                            <span className="text-emerald-400 font-black text-sm">{post.result}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-gray-400 text-[10px] font-bold">
                          <span>💎</span> {post.likes || 0}
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <div className="group-hover:bg-emerald-500 group-hover:text-black text-gray-500 border border-white/10 px-8 py-3 rounded-full font-black text-xs transition-all">
                        View Report
                      </div>
                    </div>
                  </div>
                </Link>
              )) : (
                <div className="py-24 text-center border border-dashed border-white/10 rounded-[3rem]">
                  <p className="text-gray-500 font-black uppercase text-xs tracking-widest">No intelligence found in this category.</p>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mb-16">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`size-10 md:size-12 rounded-xl font-black text-sm transition-all border ${
                      currentPage === pageNum 
                        ? 'bg-emerald-500 border-emerald-500 text-black shadow-lg shadow-emerald-500/20' 
                        : 'border-white/5 text-gray-500 hover:text-white hover:border-white/20 hover:bg-white/5'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed bottom-8 right-8 z-[60] size-14 md:size-16 bg-neutral-900/80 backdrop-blur-xl border border-white/10 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl hover:scale-110 hover:border-emerald-500 group ${
          showTopButton ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'
        }`}
      >
        <svg className="size-6 md:size-8 text-emerald-500 group-hover:-translate-y-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      </button>
    </div>
  );
};

export default Community;
