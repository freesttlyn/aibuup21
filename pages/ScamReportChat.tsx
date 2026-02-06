
import React, { useState, useEffect, useRef, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase, isDemoMode } from '../lib/supabase';
import { UserContext } from '../App';
import { GoogleGenAI } from "@google/genai";

interface Message {
  id: number;
  sender: 'bot' | 'user';
  text: string;
}

const QUESTIONS = [
  "실행한 부업명이 무엇인가요?",
  "강의 비용은 얼마였나요?",
  "강의에서 무엇을 배웠나요? 생각나시는대로 서술해 주세요.",
  "강팔이가 제시한 장밋빛 미래를 문장으로 표현하면?",
  "모험가님이 실행한 결과는 어떠했나요?",
  "강팔이에게 속았다고 생각하시나요?",
  "왜 그렇게 생각하시나요?",
  "이런 강팔이를 만났을 때, 주의할 사항을 한 수 가르쳐 주세요.",
  "마지막으로 하고 싶은 말씀 부탁드려요."
];

const ScamReportChat: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useContext(UserContext);
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, sender: 'bot', text: "안녕하세요. 강팔이 피해 사례 공유를 위한 정밀 분석 채팅방입니다. 🛡️" },
    { id: 2, sender: 'bot', text: "공유해주신 데이터는 다른 분들의 추가 피해를 막는 강력한 방패가 됩니다." },
  ]);
  const [currentStep, setCurrentStep] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [answers, setAnswers] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => askQuestion(0), 800);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    if (!isBotTyping && !isSubmitting) inputRef.current?.focus();
  }, [messages, isBotTyping]);

  const askQuestion = (index: number) => {
    setIsBotTyping(true);
    setTimeout(() => {
      setIsBotTyping(false);
      setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: QUESTIONS[index] }]);
    }, 1000);
  };

  const handleSend = () => {
    if (!userInput.trim() || isSubmitting || isBotTyping) return;
    const currentInput = userInput;
    setUserInput('');
    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text: currentInput }]);
    const newAnswers = [...answers, currentInput];
    setAnswers(newAnswers);

    if (currentStep < QUESTIONS.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      askQuestion(nextStep);
    } else {
      generateReport(newAnswers);
    }
  };

  const generateReport = async (finalAnswers: string[]) => {
    setIsSubmitting(true);
    setIsBotTyping(true);
    setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: "데이터 분석을 시작합니다. 잠시만 기다려주세요..." }]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const qaPairs = QUESTIONS.map((q, i) => `질문: ${q}\n답변: ${finalAnswers[i]}`).join('\n\n');
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: `당신은 AI 부업 감사관입니다. 다음 인터뷰 내용을 바탕으로 마크다운 형식의 '사기 피해 고발 리포트'를 작성하세요. 상단에 TITLE: [제목]을 포함하세요.\n\n${qaPairs}`,
      });

      const aiText = response.text || "";
      const titleMatch = aiText.match(/TITLE:\s*(.*)/i);
      const generatedTitle = titleMatch ? titleMatch[1].trim() : `[피해사례] ${finalAnswers[0]} 제보`;
      const cleanedContent = aiText.replace(/TITLE:.*\n?/i, '').trim();

      const postData: any = {
        title: generatedTitle,
        author: profile?.nickname || user?.email?.split('@')[0] || '익명',
        category: '강팔이피해사례',
        content: cleanedContent,
        result: 'AI 검증 완료',
        cost: finalAnswers[1],
        user_id: user?.id,
        created_at: new Date().toISOString(),
        likes: 0
      };

      if (!isDemoMode && user) {
        await supabase.from('posts').insert([postData]);
        refreshProfile();
      } else {
        const demoPost = { ...postData, id: `post-${Date.now()}` };
        const existing = JSON.parse(localStorage.getItem('demo_posts') || '[]');
        localStorage.setItem('demo_posts', JSON.stringify([demoPost, ...existing]));
      }

      setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: "리포트 생성이 완료되었습니다. 게시판으로 이동합니다." }]);
      setTimeout(() => navigate('/community?cat=강팔이피해사례'), 2000);
    } catch (err) {
      setMessages(prev => [...prev, { id: Date.now(), sender: 'bot', text: "오류가 발생했습니다. 잠시 후 다시 시도해 주세요." }]);
      setIsSubmitting(false);
    } finally {
      setIsBotTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-black pt-24 md:pt-32 flex flex-col">
      <div className="flex-1 max-w-2xl mx-auto w-full flex flex-col px-4 md:px-0 mb-8 overflow-hidden rounded-[3rem] border border-white/10 bg-neutral-900/50 shadow-2xl">
        <div className="bg-[#1a1a1a] p-6 border-b border-white/5 flex items-center justify-between">
          <Link to="/community" className="text-gray-500 hover:text-white">←</Link>
          <span className="text-emerald-500 font-black text-xs uppercase tracking-widest">AI Audit System</span>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar min-h-[500px]">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === 'bot' ? 'justify-start' : 'justify-end'}`}>
              <div className={`max-w-[85%] px-5 py-3 rounded-[1.5rem] text-sm ${msg.sender === 'bot' ? 'bg-[#222] text-gray-300' : 'bg-emerald-500 text-black font-bold'}`}>
                {msg.text}
              </div>
            </div>
          ))}
          {isBotTyping && <div className="text-emerald-500 text-[10px] animate-pulse">AI 감사관 분석 중...</div>}
          <div ref={chatEndRef} />
        </div>
        <div className="p-6 bg-[#1a1a1a]">
          <div className="flex gap-3">
            <input 
              ref={inputRef}
              type="text" 
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="답변을 입력하세요..."
              disabled={isSubmitting || isBotTyping}
              className="flex-1 bg-black border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-emerald-500/50"
            />
            <button 
              onClick={handleSend}
              disabled={isSubmitting || !userInput.trim() || isBotTyping}
              className="px-6 py-3 bg-emerald-500 text-black rounded-xl font-black text-xs"
            >
              SEND
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScamReportChat;
