import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, User, Bot, Sparkles, LogOut, Lightbulb, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { createInterviewSession, generateInterviewQuestions } from '../services/geminiService';
import { ChatMessage, InterviewConfig, InterviewQuestion } from '../types';
import { Chat } from '@google/genai';

const Interview: React.FC = () => {
  const [config, setConfig] = useState<InterviewConfig>({
    candidateName: '',
    role: '',
    difficulty: 'Mid'
  });
  const [isStarted, setIsStarted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  
  // New state for question generation
  const [potentialQuestions, setPotentialQuestions] = useState<InterviewQuestion[]>([]);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [isQuestionsExpanded, setIsQuestionsExpanded] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const startInterview = async () => {
    if (!config.candidateName || !config.role) return;
    
    setIsLoading(true);
    try {
      const questionContext = potentialQuestions.map(q => q.question);
      const chat = createInterviewSession(config.role, config.difficulty, questionContext);
      setChatSession(chat);
      setIsStarted(true);

      // Initial greeting from AI
      const result = await chat.sendMessage({ message: `Hi, I am ${config.candidateName}. I am ready for the ${config.role} interview.` });
      const responseText = result.text;

      if (responseText) {
          setMessages([
            {
                id: 'init',
                role: 'model',
                text: responseText,
                timestamp: new Date()
            }
          ]);
      }
    } catch (error) {
      console.error("Failed to start session", error);
      alert("Failed to start AI session. Check API Key.");
      setIsStarted(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateQuestions = async () => {
    if (!config.role) return;
    setIsGeneratingQuestions(true);
    try {
      const questions = await generateInterviewQuestions(config.role, config.difficulty);
      setPotentialQuestions(questions);
      setIsQuestionsExpanded(true);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingQuestions(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || !chatSession) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const result = await chatSession.sendMessage({ message: userMsg.text });
      const responseText = result.text;
      
      if (responseText) {
         const aiMsg: ChatMessage = {
            id: (Date.now() + 1).toString(),
            role: 'model',
            text: responseText,
            timestamp: new Date()
          };
          setMessages(prev => [...prev, aiMsg]);
      }
    } catch (error) {
      console.error("Error sending message", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const endSession = () => {
      setIsStarted(false);
      setMessages([]);
      setChatSession(null);
      setPotentialQuestions([]);
      setIsQuestionsExpanded(true);
      setConfig({ candidateName: '', role: '', difficulty: 'Mid' });
  };

  if (!isStarted) {
    return (
      <div className="max-w-2xl mx-auto h-full flex flex-col justify-center animate-in fade-in duration-500 py-12">
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-xl text-center space-y-8">
          <div className="w-16 h-16 bg-brand-50 rounded-2xl flex items-center justify-center mx-auto text-brand-600 mb-4">
            <Sparkles size={32} />
          </div>
          
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">AI Interviewer</h2>
            <p className="text-gray-500">Configure the session to begin the automated interview.</p>
          </div>

          <div className="space-y-4 text-left">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Candidate Name</label>
              <input
                type="text"
                value={config.candidateName}
                onChange={e => setConfig({...config, candidateName: e.target.value})}
                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-500 outline-none transition-shadow"
                placeholder="e.g. John Doe"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role Applied For</label>
              <input
                type="text"
                value={config.role}
                onChange={e => setConfig({...config, role: e.target.value})}
                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-500 outline-none transition-shadow"
                placeholder="e.g. Senior Frontend Engineer"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
              <select
                value={config.difficulty}
                onChange={e => setConfig({...config, difficulty: e.target.value as any})}
                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-brand-500 outline-none bg-white transition-shadow"
              >
                <option value="Junior">Junior</option>
                <option value="Mid">Mid-Level</option>
                <option value="Senior">Senior</option>
              </select>
            </div>

            {/* Questions Generator Trigger */}
            <div className="pt-2 flex items-center justify-between">
              {potentialQuestions.length > 0 ? (
                 <button
                   onClick={() => setIsQuestionsExpanded(!isQuestionsExpanded)}
                   className="text-sm text-slate-500 hover:text-brand-600 flex items-center transition-colors"
                 >
                   {isQuestionsExpanded ? <ChevronUp size={16} className="mr-1" /> : <ChevronDown size={16} className="mr-1" />}
                   {isQuestionsExpanded ? 'Hide Questions' : 'Show Generated Questions'}
                 </button>
               ) : <div />}
               
              <button
                onClick={handleGenerateQuestions}
                disabled={isGeneratingQuestions || !config.role}
                className="text-brand-600 hover:text-brand-700 hover:bg-brand-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {isGeneratingQuestions ? (
                  <Loader2 className="animate-spin mr-2" size={14} />
                ) : (
                  <Lightbulb className="mr-2" size={14} />
                )}
                {isGeneratingQuestions ? 'Generating...' : potentialQuestions.length > 0 ? 'Regenerate Ideas' : 'Preview Potential Questions'}
              </button>
            </div>

            {/* Questions Preview */}
            {potentialQuestions.length > 0 && isQuestionsExpanded && (
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-100 animate-in fade-in slide-in-from-top-2 origin-top">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center">
                    <Lightbulb size={12} className="mr-1.5" />
                    Suggested Topics & Questions
                  </h4>
                  <span className="text-[10px] text-slate-400">AI Context</span>
                </div>
                <ul className="space-y-3">
                  {potentialQuestions.map((q, i) => (
                    <li key={i} className="text-sm text-slate-700 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                         <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium border uppercase tracking-wide ${
                            q.type === 'Technical' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                            q.type === 'Behavioral' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                            'bg-gray-50 text-gray-700 border-gray-100'
                          }`}>
                            {q.type}
                          </span>
                      </div>
                      <span className="leading-relaxed pl-1">{q.question}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <button
            onClick={startInterview}
            disabled={isLoading || !config.candidateName || !config.role}
            className="w-full bg-brand-600 text-white py-4 rounded-xl font-semibold hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl transform active:scale-[0.98]"
          >
            {isLoading ? <span className="animate-pulse">Initializing...</span> : <span>Start Interview Session</span>}
            {!isLoading && <ArrowRight size={20} />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-300">
      {/* Header */}
      <div className="bg-slate-900 text-white p-4 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center relative">
                <Bot size={20} className="text-brand-400" />
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-900"></span>
            </div>
            <div>
                <h3 className="font-semibold">AI Interviewer</h3>
                <p className="text-xs text-slate-400">{config.role} • {config.difficulty}</p>
            </div>
        </div>
        <button 
            onClick={endSession}
            className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
            title="End Session"
        >
            <LogOut size={20} />
        </button>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              msg.role === 'user' ? 'bg-brand-100 text-brand-600' : 'bg-slate-200 text-slate-600'
            }`}>
              {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
            </div>
            <div className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${
              msg.role === 'user' 
                ? 'bg-brand-600 text-white rounded-tr-none' 
                : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
            }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                    <Bot size={16} />
                </div>
                <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-none p-4 shadow-sm">
                    <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                        <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                        <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
                    </div>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-200 shrink-0">
        <div className="flex items-center space-x-2">
            <button className="p-3 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-colors">
                <Mic size={20} />
            </button>
            <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Type your answer..."
                className="flex-1 p-3 bg-gray-50 border border-gray-200 rounded-full focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
                disabled={isLoading}
            />
            <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="p-3 bg-brand-600 text-white rounded-full hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all"
            >
                <Send size={20} />
            </button>
        </div>
        <p className="text-center text-xs text-gray-400 mt-2">
            AI can make mistakes. Please verify important information.
        </p>
      </div>
    </div>
  );
};

// Helper for ArrowRight in start button
const ArrowRight = ({ size }: { size: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
);

export default Interview;