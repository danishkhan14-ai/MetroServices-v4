import React, { useEffect, useRef, useState } from 'react';
import { getGeminiResponse, ChatTurn } from '../services/geminiService.ts';
import { Theme } from '../types.ts';
import { useI18n } from '../lib/i18n.tsx';

const GeminiAssistant: React.FC<{ theme: Theme }> = ({ theme }) => {
  const isDark = theme === 'dark';
  const { t, lang } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [messages, isOpen]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput('');
    const history = messages;                       // earlier turns, so the assistant remembers the conversation
    setMessages(prev => [...prev, { role: 'user', text }]);
    setIsLoading(true);
    const response = await getGeminiResponse(text, history, lang);
    setMessages(prev => [...prev, { role: 'bot', text: response }]);
    setIsLoading(false);
  };

  return (
    <div className="fixed bottom-20 md:bottom-8 right-4 md:right-8 z-[100] flex flex-col items-end">
      {isOpen && (
        <div role="dialog" aria-label={t('chat.title')}
          className={`mb-4 w-[calc(100vw-2rem)] sm:w-[380px] h-[450px] max-h-[70vh] rounded-3xl shadow-2xl overflow-hidden border flex flex-col animate-fade-in ${isDark ? 'bg-[#1E293B] border-[#334155]' : 'bg-white border-[#E2E8F0]'}`}>
          <div className="p-5 bg-blue-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-xl" aria-hidden="true">🚇</div>
              <div>
                <h2 className="font-black text-xs uppercase tracking-widest leading-none">{t('chat.title')}</h2>
                <p className="text-[10px] opacity-70 font-bold">{t('chat.sub')}</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} aria-label={t('common.back')} className="hover:rotate-90 transition-transform">✕</button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="flex justify-start">
              <div className={`max-w-[85%] p-4 rounded-2xl rounded-bl-none text-xs font-medium leading-relaxed ${isDark ? 'bg-[#334155] text-white' : 'bg-[#F1F5F9] text-[#1E293B]'}`}>{t('chat.welcome')}</div>
            </div>
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] p-4 rounded-2xl text-xs font-medium leading-relaxed whitespace-pre-line ${m.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : (isDark ? 'bg-[#334155] text-white rounded-bl-none' : 'bg-[#F1F5F9] text-[#1E293B] rounded-bl-none')}`}>{m.text}</div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className={`p-4 rounded-2xl ${isDark ? 'bg-[#334155]' : 'bg-[#F1F5F9]'}`}>
                  <span className="flex gap-1" aria-label="…">
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="px-4 pt-3 flex flex-wrap gap-2">
            {['Passport help', 'Catering price', 'Red bricks rate', 'Track my request'].map(chip => (
              <button key={chip} type="button" onClick={() => setInput(chip)} className={`px-3 py-1.5 rounded-full text-[11px] font-bold border ${isDark ? 'border-[#334155] text-slate-200 hover:bg-[#334155]' : 'border-slate-200 text-slate-600 hover:bg-indigo-50'}`}>{chip}</button>
            ))}
          </div>
          <div className={`p-4 border-t flex gap-3 ${isDark ? 'border-[#334155]' : 'border-[#E2E8F0]'}`}>
            <input type="text" value={input} maxLength={500} aria-label={t('chat.ph')}
              onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder={t('chat.ph')}
              className={`flex-1 px-5 py-3 rounded-2xl text-xs font-bold outline-none border focus:border-blue-500 ${isDark ? 'bg-[#0F172A] border-[#334155] text-white' : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#1E293B]'}`} />
            <button onClick={handleSend} disabled={isLoading} aria-label="Send"
              className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center hover:bg-blue-700 transition-all active:scale-90 shadow-xl shadow-blue-500/20 disabled:opacity-60">➤</button>
          </div>
        </div>
      )}

      <button onClick={() => setIsOpen(!isOpen)} aria-label={t('chat.title')} aria-expanded={isOpen}
        className="w-16 h-16 bg-blue-600 text-white rounded-3xl shadow-2xl flex items-center justify-center text-2xl hover:scale-110 active:scale-95 transition-all">
        {isOpen ? '✕' : '🚇'}
      </button>
    </div>
  );
};

export default GeminiAssistant;
