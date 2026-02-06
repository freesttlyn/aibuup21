
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SPLINE_URL, ABOUT_BANNERS, MOCK_NEWS } from '../constants';
import { supabase, isConfigured } from '../lib/supabase';
import { NewsItem } from '../types';

const Home: React.FC = () => {
  const [newsList, setNewsList] = useState<NewsItem[]>(MOCK_NEWS);

  useEffect(() => {
    fetchLatestNews();
  }, []);

  const fetchLatestNews = async () => {
    if (!isConfigured) return;
    try {
      const { data, error } = await supabase
        .from('news')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(6);
      
      if (!error && data && data.length > 0) {
        setNewsList(data);
      }
    } catch (e) {
      console.warn("News fetch failed, staying with mock data");
    }
  };

  const marqueeNews = [...newsList, ...newsList, ...newsList, ...newsList];

  const getBannerLink = (category: string) => {
    if (category === 'NEWS_PAGE') return '/news';
    if (category === '전체') return '/community';
    return `/community?cat=${category}`;
  };

  return (
    <div className="relative w-full">
      {/* Hero Section */}
      <section className="relative h-screen w-full flex items-center justify-center overflow-hidden bg-black">
        <div className="absolute inset-0 z-10 overflow-hidden opacity-40 scan-effect">
          <iframe 
            src={SPLINE_URL} 
            frameBorder="0" 
            className="absolute top-0 left-0 w-full h-[115%] scale-105"
            style={{ transformOrigin: 'top' }}
            title="Vetting Robot" 
          />
        </div>
        
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/80 to-black z-15 pointer-events-none" />
        
        <div className="relative z-20 px-6 text-center max-w-5xl mx-auto">
          <div className="animate-bounce mb-4">
             <span className="inline-block px-4 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-black mb-4 border border-emerald-500/30">
              TRUST BUT VERIFY
            </span>
          </div>
          <h1 className="text-5xl md:text-[9rem] font-black mb-8 tracking-tighter leading-none break-keep transition-all duration-700 hover:tracking-normal">
            AI 부업의<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-400 to-purple-500">진실을 봅니다.</span>
          </h1>
          <div className="flex flex-col md:flex-row justify-center gap-4 md:gap-6 mt-12">
            <Link to="/vetting" className="group bg-white text-black px-10 md:px-16 py-5 md:py-6 rounded-full font-black text-lg md:text-2xl hover:bg-emerald-400 transition-all shadow-2xl shadow-emerald-500/40 flex items-center justify-center gap-4 break-keep">
              검증 리포트 보기 <span className="group-hover:translate-x-3 transition-transform">→</span>
            </Link>
            <Link to="/community" className="bg-white/5 backdrop-blur-xl border border-white/10 px-10 md:px-16 py-5 md:py-6 rounded-full font-black text-lg md:text-2xl hover:bg-white/10 transition-all flex items-center justify-center break-keep">
              커뮤니티 이동
            </Link>
          </div>
        </div>
      </section>

      {/* Intro Description */}
      <section className="py-40 bg-black border-y border-white/5 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent" />
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-emerald-500 font-black text-xl mb-12 uppercase tracking-[0.5em] break-keep">Ai BuUp Mission</h2>
          <div className="space-y-12 text-2xl md:text-4xl text-gray-300 leading-tight font-black break-keep">
            <p>
              성공한 1%의 수익 인증이 아닌, <br/>
              <span className="text-white underline decoration-emerald-500 decoration-4 underline-offset-8">나머지 99%의 리얼한 데이터</span>를 수집합니다.
            </p>
            <p className="text-emerald-400 italic">"도구를 파는 사람의 말보다,<br/> 직접 도구를 휘두르는 사람의 말을 믿습니다."</p>
          </div>
        </div>
      </section>

      {/* AI Trend News Marquee Section */}
      <section className="py-24 bg-black overflow-hidden border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 mb-12 flex justify-between items-end">
          <div>
            <h2 className="text-4xl md:text-5xl font-black tracking-tighter break-keep uppercase italic">Latest <span className="text-emerald-500">Trends</span></h2>
            <p className="text-gray-500 mt-2 font-medium tracking-widest uppercase text-xs">Intelligence Feed Updated Real-time</p>
          </div>
          <Link to="/news" className="text-gray-500 hover:text-emerald-400 font-black text-xs transition-colors mb-2 uppercase tracking-widest border-b border-gray-800 pb-1">
            View All Feed +
          </Link>
        </div>

        <div className="relative">
          <div className="animate-marquee py-4">
            {marqueeNews.map((news, idx) => (
              <Link 
                key={`${news.id}-${idx}`}
                to={`/news/${news.id}`}
                className="w-[350px] md:w-[450px] mx-6 group relative rounded-[2.5rem] overflow-hidden bg-neutral-900 border border-white/10 hover:border-emerald-500/50 transition-all duration-500 glass-card"
              >
                <div className="h-64 md:h-72 overflow-hidden">
                  <img src={news.image_url} alt={news.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
                  <div className="absolute top-6 left-6">
                    <span className="bg-emerald-500 text-black text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-2xl">
                      {news.category}
                    </span>
                  </div>
                </div>
                <div className="p-10">
                  <div className="text-gray-500 text-[10px] font-bold mb-4 uppercase tracking-[0.3em]">{news.date}</div>
                  <h3 className="text-2xl md:text-3xl font-black mb-4 leading-tight group-hover:text-emerald-400 transition-colors line-clamp-2 italic">
                    {news.title}
                  </h3>
                  <p className="text-gray-400 text-sm font-light line-clamp-2 leading-relaxed opacity-60">
                    {news.summary}
                  </p>
                </div>
              </Link>
            ))}
          </div>
          <div className="absolute inset-y-0 left-0 w-32 md:w-64 bg-gradient-to-r from-black to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-32 md:w-64 bg-gradient-to-l from-black to-transparent z-10 pointer-events-none" />
        </div>
      </section>

      {/* Banners Section */}
      <section className="bg-black py-32">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14">
            {ABOUT_BANNERS.map((banner, index) => (
              <Link 
                key={banner.id} 
                to={getBannerLink(banner.category)}
                className="group relative block rounded-[3.5rem] p-px overflow-hidden transition-all duration-500 hover:scale-[1.03] glow-border shadow-2xl"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${banner.color} opacity-10 group-hover:opacity-100 transition-opacity duration-500`} />
                <div className="relative h-full w-full bg-neutral-950 rounded-[3.45rem] p-12 md:p-16 overflow-hidden">
                  <div className={`absolute -right-20 -top-20 size-96 bg-gradient-to-br ${banner.color} opacity-5 blur-[120px] group-hover:opacity-20 transition-opacity duration-700`} />
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex justify-between items-start mb-16">
                      <div className="size-24 bg-white/5 border border-white/10 rounded-[2rem] flex items-center justify-center text-6xl group-hover:bg-white/10 transition-all shadow-2xl group-hover:rotate-12 transform">
                        {banner.icon}
                      </div>
                      <span className="text-white/5 font-black text-8xl tracking-tighter italic select-none group-hover:text-white/10 transition-colors">0{index + 1}</span>
                    </div>
                    <h3 className="text-4xl md:text-5xl font-black mb-8 tracking-tighter group-hover:text-emerald-400 transition-colors whitespace-pre-line leading-none italic uppercase">
                      {banner.title}
                    </h3>
                    <p className="text-gray-400 text-xl leading-relaxed font-light mb-16 break-keep opacity-70">
                      {banner.desc}
                    </p>
                    <div className="mt-auto flex items-center gap-4 text-emerald-500 font-black text-sm uppercase tracking-[0.4em] group-hover:gap-6 transition-all">
                      Access Database <span>→</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-20 bg-neutral-950 text-center border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 flex flex-col items-center">
          <Link to="/" className="text-3xl font-black tracking-tighter text-white mb-8">Ai BuUp</Link>
          <p className="text-gray-600 text-xs font-medium tracking-widest uppercase mb-4">Protecting human intelligence against artificial greed.</p>
          <p className="text-gray-800 text-[10px] font-black">© 2025 AI BUUP ECOSYSTEM. ALL RIGHTS RESERVED.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
