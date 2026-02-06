
import React, { useState, useEffect, useRef, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { VIP_CATEGORIES, BOARD_CATEGORIES } from '../constants';
import { supabase, isDemoMode } from '../lib/supabase';
import { UserContext } from '../App';
import { GoogleGenAI, Chat } from "@google/genai";

interface Message {
  id: number;
  sender: 'bot' | 'user';
  text: string;
}

const CommunityWrite: React.FC = () => {
  const { user, profile, refreshProfile } = useContext(UserContext);
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, sender: 'bot', text: "환영합니다, 모험가님! 🦾 AI 데이터 수집 센터에 오신 것을 환영합니다." },
    { id: 2, sender: 'bot', text: "기록하고 싶은 주제를 선택해 주세요. 선택하신 주제에 맞춰 제가 직접 실시간 심층 인터뷰를 진행하여 고품질 리포트를 작성해 드립니다." }
  ]);
  
  const [step, setStep] = useState<'SELECT' | 'CHATTING' | 'GENERATING' | 'DONE'>('SELECT');
  const [selectedCat, setSelectedCat] = useState('');
  const [userInput, setUserInput] = useState('');
  const [isBotTyping, setIsBotTyping] = useState(false);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isGold = profile?.role === 'GOLD' || profile?.role === 'ADMIN';

  useEffect(() => {
    if (!user && !isDemoMode) {
      navigate('/login');
    }
  }, [user, navigate]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (step === 'CHATTING') inputRef.current?.focus();
  }, [messages, step, isBotTyping]);

  const handleCategorySelect = async (name: string, isVip: boolean) => {
    if (isVip && !isGold) {
      setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: "⚠️ 고수의 방 카테고리는 GOLD 등급 이상만 작성이 가능합니다." }]);
      return;
    }

    if (!process.env.API_KEY) {
      setMessages(prev => [...prev, { 
        id: Date.now(), 
        sender: 'bot', 
        text: "🚨 [시스템 오류] API_KEY가 설정되지 않았습니다." 
      }]);
      return;
    }

    setSelectedCat(name);
    setStep('CHATTING');
    setIsBotTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const chat = ai.chats.create({
        model: 'gemini-3-flash-preview',
        config: {
          systemInstruction: `
            당신은 AI 부업 검증 플랫폼 'Ai BuUp'의 수석 분석 에이전트입니다.
            사용자가 '${name}' 주제에 대해 인터뷰를 진행합니다.
            한 번에 하나씩만 질문하세요. 충분한 정보가 수집되면 [REPORT_READY] 태그를 포함하세요.
          `,
        },
      });

      setChatSession(chat);
      const response = await chat.sendMessage({ message: `안녕하세요. [${name}]에 대한 인터뷰를 시작하겠습니다. 어떤 부업을 시도하셨나요?` });
      
      setMessages(prev => [
        ...prev,
        { id: Date.now(), sender: 'user', text: name },
        { id: Date.now() + 1, sender: 'bot', text: response.text || "응답 없음" }
      ]);
    } catch (err) {
      setStep('SELECT');
    } finally {
      setIsBotTyping(false);
    }
  };

  const handleSend = async () => {
    if (!userInput.trim() || isBotTyping || !chatSession) return;
    const currentInput = userInput;
    setUserInput('');
    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text: currentInput }]);
    setIsBotTyping(true);

    try {
      const response = await chatSession.sendMessage({ message: currentInput });
      const botText = response.text || "";
      setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: botText }]);
      if (botText.includes("[REPORT_READY]")) generateFinalReport();
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: "오류 발생" }]);
    } finally {
      setIsBotTyping(false);
    }
  };

  const generateFinalReport = async () => {
    setStep('GENERATING');
    setIsBotTyping(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const history = messages.map(m => `${m.sender}: ${m.text}`).join('\n');
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `인터뷰 내용을 바탕으로 마크다운 리포트를 작성해. 상단에 TITLE: [제목] 포함.\n\n${history}`,
      });
      const aiText = response.text || "";
      const titleMatch = aiText.match(/TITLE:\s*(.*)/i);
      const generatedTitle = titleMatch ? titleMatch[1].trim() : `[${selectedCat}] 리포트`;
      const cleanedContent = aiText.replace(/TITLE:.*\n?/i, '').trim();

      const newPost: any = {
        title: generatedTitle,
        author: profile?.nickname || user?.email?.split('@')[0] || '익명',
        category: selectedCat,
        content: cleanedContent,
        result: 'AI 정밀 분석 완료',
        user_id: user?.id,
        created_at: new Date().toISOString(),
        likes: 0
      };

      if (!isDemoMode && user) {
        await supabase.from('posts').insert([newPost]);
        refreshProfile();
      } else {
        const demoPost = { ...newPost, id: `post-${Date.now()}` };
        const existing = JSON.parse(localStorage.getItem('demo_posts') || '[]');
        localStorage.setItem('demo_posts', JSON.stringify([demoPost, ...existing]));
      }
      setStep('DONE');
      setTimeout(() => navigate(`/community?cat=${selectedCat}`), 1500);
    } catch (err) {
      setStep('CHATTING');
    } finally {
      setIsBotTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col pt-24 md:pt-32 pb-10">
      <div className="flex-1 max-w-2xl mx-auto w-full flex flex-col px-4 md:px-0 mb-4 overflow-hidden rounded-[2.5rem] md:rounded-[4rem] border border-white/5 bg-[#0a0a0a] shadow-2xl relative">
        <div className="bg-[#111] p-6 border-b border-white/5 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <Link to="/community" className="text-gray-600 hover:text-white transition-colors">
              <svg className="size-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
            </Link>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <span className="text-emerald-500 text-xs font-black">AI</span>
              </div>
              <div>
                <h2 className="text-white font-black text-sm uppercase tracking-tight">AI 감사관</h2>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 no-scrollbar min-h-[500px]">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === 'bot' ? 'justify-start' : 'justify-end'} animate-slideUp`}>
              <div className={`max-w-[85%] ${msg.sender === 'user' ? 'bg-emerald-500 text-black font-bold' : 'bg-[#151515] text-gray-300 border border-white/5'} px-6 py-4 rounded-[1.8rem] shadow-xl text-sm whitespace-pre-line`}>
                {msg.text.replace("[REPORT_READY]", "")}
              </div>
            </div>
          ))}

          {step === 'SELECT' && (
            <div className="space-y-8 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {BOARD_CATEGORIES.filter(c => c.id !== 'all').map(cat => (
                  <button key={cat.id} onClick={() => handleCategorySelect(cat.name, false)} className="bg-[#111] hover:bg-emerald-500 hover:text-black border border-white/5 p-4 rounded-2xl text-[10px] font-black uppercase tracking-tight text-gray-500 transition-all text-left shadow-lg">
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(isBotTyping || step === 'GENERATING') && (
            <div className="flex justify-start">
              <div className="bg-[#151515] px-6 py-4 rounded-[1.8rem] rounded-tl-none flex gap-1 items-center border border-white/5">
                <div className="size-1.5 bg-emerald-500 rounded-full animate-bounce"></div>
                <div className="size-1.5 bg-emerald-500 rounded-full animate-bounce"></div>
                <div className="size-1.5 bg-emerald-500 rounded-full animate-bounce"></div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {step === 'CHATTING' && (
          <div className="p-6 bg-[#111] border-t border-white/5">
            <div className="flex gap-3">
              <input type="text" value={userInput} onChange={(e) => setUserInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} disabled={isBotTyping} placeholder="답변을 입력하세요..." className="flex-1 bg-black border border-white/10 rounded-2xl px-6 py-4 text-sm text-white outline-none focus:border-emerald-500/50" />
              <button onClick={handleSend} disabled={!userInput.trim() || isBotTyping} className="size-14 rounded-2xl bg-emerald-500 text-black flex items-center justify-center hover:scale-105 shadow-lg"><svg className="size-6" fill="currentColor" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" /></svg></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommunityWrite;
