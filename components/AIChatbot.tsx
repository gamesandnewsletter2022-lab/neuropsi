
import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Brain, Sparkles, RefreshCw, User, Minimize2 } from 'lucide-react';
import { geminiService } from '../services/geminiService';

const AIChatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isThinking]);

  const handleSend = async () => {
    if (!message.trim() || isThinking) return;
    
    const userMsg = message;
    setMessage('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsThinking(true);

    try {
      const response = await geminiService.chatWithGemini(userMsg);
      setMessages(prev => [...prev, { role: 'ai', text: response || "Sem resposta." }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: 'ai', text: "Erro ao conectar com o cérebro IA." }]);
    } finally {
      setIsThinking(false);
    }
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-blue-600 text-white rounded-full shadow-[0_10px_30px_rgba(37,99,235,0.4)] flex items-center justify-center hover:scale-110 transition-all z-[100] active:scale-95 group"
      >
        <MessageCircle size={28} />
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white animate-bounce" />
        <span className="absolute right-20 bg-gray-900 text-white text-[10px] font-black uppercase px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
          Assistente Clínico IA
        </span>
      </button>
    );
  }

  return (
    <div className={`fixed bottom-8 right-8 w-96 bg-white dark:bg-gray-900 rounded-[2.5rem] shadow-2xl border border-gray-100 dark:border-gray-800 flex flex-col z-[100] transition-all duration-500 overflow-hidden ${isMinimized ? 'h-20' : 'h-[600px]'}`}>
      <header className="p-6 bg-blue-600 text-white flex items-center justify-between cursor-pointer" onClick={() => setIsMinimized(!isMinimized)}>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-xl"><Brain size={20}/></div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest">NeuroIA Chat</h3>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
              <span className="text-[8px] font-black opacity-70 uppercase tracking-tighter">Gemini 3 Pro Active</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }} className="p-2 hover:bg-white/10 rounded-lg"><Minimize2 size={16}/></button>
          <button onClick={(e) => { e.stopPropagation(); setIsOpen(false); }} className="p-2 hover:bg-white/10 rounded-lg"><X size={16}/></button>
        </div>
      </header>

      {!isMinimized && (
        <>
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar bg-gray-50/30 dark:bg-gray-950/20">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-40">
                <Sparkles size={40} className="text-blue-600" />
                <p className="text-[10px] font-black uppercase tracking-widest leading-relaxed px-10 text-gray-500">
                  Olá! Sou o assistente de inteligência da NeuroPsiq. Posso ajudar com protocolos, CID ou revisão de casos.
                </p>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2`}>
                <div className={`max-w-[85%] p-4 rounded-3xl text-xs font-medium leading-relaxed ${
                  m.role === 'user' 
                    ? 'bg-blue-600 text-white rounded-tr-none' 
                    : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-tl-none border shadow-sm'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {isThinking && (
              <div className="flex justify-start animate-pulse">
                <div className="bg-white dark:bg-gray-800 p-4 rounded-3xl rounded-tl-none border shadow-sm flex items-center gap-3">
                  <RefreshCw size={14} className="animate-spin text-blue-600" />
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-tighter italic">Processando raciocínio...</span>
                </div>
              </div>
            )}
          </div>

          <div className="p-6 bg-white dark:bg-gray-900 border-t dark:border-gray-800">
            <div className="relative">
              <input 
                type="text" 
                value={message}
                onChange={e => setMessage(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                placeholder="Dúvida clínica ou diagnóstica..."
                className="w-full pl-6 pr-14 py-4 bg-gray-50 dark:bg-gray-950 border-none rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"
              />
              <button 
                onClick={handleSend}
                disabled={!message.trim() || isThinking}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all disabled:opacity-30 shadow-lg"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AIChatbot;
