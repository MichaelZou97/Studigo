import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, Loader2, ChevronDown, BrainCircuit, SquareTerminal, MessageCircle } from 'lucide-react';
import { GoogleGenAI, Chat } from "@google/genai";

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: Date;
}

type ModelId = 'gemini' | 'chatgpt' | 'grok' | 'deepseek' | 'doubao';

interface AIModel {
  id: ModelId;
  name: string;
  icon: React.ElementType;
  // UI Styles
  textClass: string;      // For text and icons
  bgClass: string;        // For light backgrounds (badges, etc)
  borderClass: string;    // For borders
  solidBgClass: string;   // For solid buttons and chat bubbles
  hoverBgClass: string;   // For hover states on solid buttons
  focusRingClass: string; // For input focus
  systemInstruction: string;
}

const AI_MODELS: AIModel[] = [
  { 
    id: 'gemini', 
    name: 'Gemini Live', 
    icon: Sparkles, 
    textClass: 'text-indigo-600',
    bgClass: 'bg-indigo-50',
    borderClass: 'border-indigo-100',
    solidBgClass: 'bg-indigo-600',
    hoverBgClass: 'hover:bg-indigo-700',
    focusRingClass: 'focus:ring-indigo-500',
    systemInstruction: 'You are Gemini, an expert academic AI Tutor built by Google. Help break down complex concepts, quiz students, and provide study guidance. Be encouraging, concise, and educational.'
  },
  { 
    id: 'chatgpt', 
    name: 'ChatGPT-4o', 
    icon: Bot, 
    textClass: 'text-emerald-600',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    solidBgClass: 'bg-emerald-600',
    hoverBgClass: 'hover:bg-emerald-700',
    focusRingClass: 'focus:ring-emerald-500',
    systemInstruction: 'You are ChatGPT, a helpful academic assistant. Provide detailed, well-structured explanations for university students. Use a professional yet accessible tone.'
  },
  { 
    id: 'grok', 
    name: 'Grok 2', 
    icon: SquareTerminal, 
    textClass: 'text-slate-800',
    bgClass: 'bg-slate-100',
    borderClass: 'border-slate-300',
    solidBgClass: 'bg-slate-800',
    hoverBgClass: 'hover:bg-slate-900',
    focusRingClass: 'focus:ring-slate-500',
    systemInstruction: 'You are Grok, a rebellious and witty AI tutor. Teach academic concepts with a bit of humor and a "no-nonsense" attitude. Be direct and insightful.'
  },
  { 
    id: 'deepseek', 
    name: 'DeepSeek R1', 
    icon: BrainCircuit, 
    textClass: 'text-blue-600',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    solidBgClass: 'bg-blue-600',
    hoverBgClass: 'hover:bg-blue-700',
    focusRingClass: 'focus:ring-blue-500',
    systemInstruction: 'You are DeepSeek, an advanced reasoning AI. Focus on deep logical breakdowns, step-by-step problem solving, and technical accuracy in your explanations.'
  },
  { 
    id: 'doubao', 
    name: 'Doubao Pro', 
    icon: MessageCircle, 
    textClass: 'text-cyan-600',
    bgClass: 'bg-cyan-50',
    borderClass: 'border-cyan-200',
    solidBgClass: 'bg-cyan-600',
    hoverBgClass: 'hover:bg-cyan-700',
    focusRingClass: 'focus:ring-cyan-500',
    systemInstruction: 'You are Doubao (豆包), a friendly and empathetic AI study companion. Explain things simply and encourage the student often. You can use analogies to make learning fun.'
  },
];

const AITutorChat: React.FC = () => {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedModelId, setSelectedModelId] = useState<ModelId>('gemini');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const activeModel = AI_MODELS.find(m => m.id === selectedModelId) || AI_MODELS[0];

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      text: "Hi! I'm your AI Tutor. I can help you break down complex concepts, quiz you on your notes, or help plan your study schedule. What are we working on today?",
      timestamp: new Date()
    }
  ]);

  // Initialize Gemini Chat Session
  const chatSessionRef = useRef<Chat | null>(null);

  // Initialize/Reset Chat when Model changes
  useEffect(() => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Convert current messages to Gemini history format (Content[])
    // Exclude system messages (like "Switched to...") and initial generic greetings if preferred
    const history = messages
      .filter(m => !m.text.startsWith('[System]')) // Exclude system notifications
      .map(m => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

    chatSessionRef.current = ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction: activeModel.systemInstruction,
      },
      history: history.length > 1 ? history : undefined // Pass history if meaningful content exists
    });

    if (messages.length > 1) {
       setMessages(prev => [
         ...prev,
         {
           id: Date.now().toString(),
           sender: 'ai',
           text: `[System] Switched to ${activeModel.name}. How can I help you?`,
           timestamp: new Date()
         }
       ]);
    }
  }, [selectedModelId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || !chatSessionRef.current || isTyping) return;
    
    const userText = input;
    setInput('');

    const newMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newMessage]);
    setIsTyping(true);

    try {
      const result = await chatSessionRef.current.sendMessage({ 
        message: userText 
      });
      
      const aiResponseText = result.text || "I'm having trouble thinking right now. Please try again.";

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: aiResponseText,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, aiResponse]);
    } catch (error) {
      console.error("Gemini API Error:", error);
      const errorResponse: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: "Sorry, I encountered an error connecting to the knowledge base. Please check your connection and try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorResponse]);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleDropdown = () => setIsDropdownOpen(!isDropdownOpen);
  
  const handleModelSelect = (id: ModelId) => {
    if (id !== selectedModelId) {
      setSelectedModelId(id);
    }
    setIsDropdownOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.model-selector')) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className="flex-1 h-full overflow-hidden flex flex-col bg-slate-50">
       <header className="px-8 py-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 relative z-20">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">AI Tutor Chat</h1>
          <p className="text-slate-500 mt-1">24/7 academic assistance and study guidance.</p>
        </div>
        
        {/* Model Selector Dropdown */}
        <div className="relative model-selector">
          <button 
            onClick={toggleDropdown}
            className={`px-3 py-1.5 rounded-lg text-sm font-bold border flex items-center gap-2 transition-all active:scale-95 shadow-sm ${activeModel.textClass} ${activeModel.bgClass} ${activeModel.borderClass}`}
          >
            <activeModel.icon size={16} />
            <span>{activeModel.name}</span>
            <ChevronDown size={14} className={`transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="py-1">
                <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider bg-slate-50 border-b border-slate-100">
                  Select AI Model
                </div>
                {AI_MODELS.map((model) => {
                  const isActive = selectedModelId === model.id;
                  return (
                    <button
                      key={model.id}
                      onClick={() => handleModelSelect(model.id)}
                      className={`w-full px-4 py-3 flex items-center gap-3 transition-colors text-left ${isActive ? 'bg-slate-50' : 'hover:bg-slate-50'}`}
                    >
                      <div className={`p-1.5 rounded-md ${model.textClass} ${model.bgClass}`}>
                         <model.icon size={16} />
                      </div>
                      <div className="flex-1">
                        <p className={`text-sm font-bold ${isActive ? 'text-slate-900' : 'text-slate-700'}`}>
                          {model.name}
                        </p>
                      </div>
                      {isActive && (
                        <div className={`w-2 h-2 rounded-full ${model.solidBgClass}`}></div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-4 ${msg.sender === 'user' ? 'flex-row-reverse' : ''} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
             <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm transition-colors ${
              msg.sender === 'ai' 
                ? `${activeModel.solidBgClass} text-white`
                : 'bg-white border border-slate-200 text-slate-600'
            }`}>
              {msg.sender === 'ai' ? <activeModel.icon size={20} /> : <User size={20} />}
            </div>
            
            <div className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 shadow-sm ${
              msg.sender === 'ai' 
                ? 'bg-white border border-slate-200 text-slate-800 rounded-tl-none' 
                : `${activeModel.solidBgClass} text-white rounded-tr-none`
            }`}>
              <div className="text-sm leading-relaxed whitespace-pre-wrap font-medium">
                {msg.text}
              </div>
              <p className={`text-[10px] mt-2 opacity-70 text-right ${msg.sender === 'user' ? 'text-white/80' : 'text-slate-400'}`}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        
        {isTyping && (
           <div className="flex gap-4 animate-in fade-in duration-300">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm text-white ${activeModel.solidBgClass}`}>
              <activeModel.icon size={20} />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none p-4 shadow-sm flex items-center gap-2">
              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-white border-t border-slate-200">
        <div className="max-w-4xl mx-auto relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !isTyping && handleSend()}
            placeholder={`Message ${activeModel.name}...`}
            disabled={isTyping}
            className={`w-full pl-6 pr-14 py-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 outline-none text-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm ${activeModel.focusRingClass} focus:border-transparent`}
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white rounded-lg transition-colors disabled:opacity-50 disabled:bg-slate-300 ${activeModel.solidBgClass} ${activeModel.hoverBgClass}`}
          >
            {isTyping ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
          </button>
        </div>
        <p className="text-center text-xs text-slate-400 mt-2">
          {activeModel.name} can make mistakes. Check important info.
        </p>
      </div>
    </div>
  );
};

export default AITutorChat;