import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Brain, DollarSign, Activity, AlertTriangle, Terminal, RefreshCw, ServerOff } from 'lucide-react';

const API_URL = "http://localhost:8000/chat";

const PsycheSalesAI = () => {
  // --- STATE MANAGEMENT ---
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      sender: "ai", 
      text: "I've got this rare vintage Cyberpunk-2077 edition watch. It's a beauty. I'm looking for $5,000. Don't waste my time." 
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState(null);
  
  // The "Hidden" State (Visualized in Dashboard)
  const [agentState, setAgentState] = useState({
    patience: 100,       // 0-100
    sentiment: "neutral", // neutral, happy, angry, done
    dealProb: 30,        // 0-100%
    lastThought: "User connected. Initializing sales protocols.",
    currentOffer: 0
  });

  const scrollRef = useRef(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // --- API CONNECTION ---
  const processAIResponse = async (userText) => {
    setIsTyping(true);
    setError(null);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userText,
          current_patience: agentState.patience,
          current_offer: agentState.currentOffer,
          sentiment: agentState.sentiment
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to connect to Neural Link (Backend Offline)");
      }

      const data = await response.json();

      // Update State with Real Data from Python
      setAgentState({
        patience: data.patience,
        sentiment: data.sentiment,
        dealProb: data.deal_prob,
        lastThought: data.last_thought,
        currentOffer: data.current_offer
      });

      // Add AI Message
      setMessages(prev => [...prev, { id: Date.now(), sender: "ai", text: data.reply }]);

    } catch (err) {
      console.error(err);
      setError("Error: Backend disconnected. Is 'python backend.py' running?");
      // Add system message
      setMessages(prev => [...prev, { 
        id: Date.now(), 
        sender: "system", 
        text: "CONNECTION ERROR: Could not reach the Agent's brain." 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim() || agentState.sentiment === "done" || isTyping) return;

    const userMsg = { id: Date.now(), sender: "user", text: input };
    setMessages(prev => [...prev, userMsg]);
    const userText = input;
    setInput("");
    
    processAIResponse(userText);
  };

  const resetSimulation = () => {
    setMessages([{ id: 1, sender: "ai", text: "System Reset. I'm looking for $5,000. Make me an offer." }]);
    setAgentState({
      patience: 100,
      sentiment: "neutral",
      dealProb: 30,
      lastThought: "System reboot. Memory cleared.",
      currentOffer: 0
    });
    setError(null);
  };

  return (
    <div className="flex flex-col md:flex-row h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans selection:bg-purple-500 selection:text-white">
      
      {/* --- LEFT PANEL: CHAT --- */}
      <div className="flex-1 flex flex-col h-full relative z-10">
        {/* Header */}
        <header className="p-4 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-600 to-blue-600 flex items-center justify-center shadow-lg shadow-purple-900/50">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-white">PsycheSales AI</h1>
              <p className="text-xs text-slate-400">LangGraph Agent • Negotiation Mode</p>
            </div>
          </div>
          <button 
            onClick={resetSimulation}
            className="p-2 hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-white"
            title="Reset Session"
          >
            <RefreshCw size={18} />
          </button>
        </header>

        {/* Chat Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
          <AnimatePresence>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3 }}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} ${msg.sender === 'system' ? 'justify-center' : ''}`}
              >
                {msg.sender === 'system' ? (
                   <span className="text-xs text-red-400 bg-red-900/20 px-3 py-1 rounded-full border border-red-900/50 flex items-center gap-2">
                     <ServerOff size={12}/> {msg.text}
                   </span>
                ) : (
                  <div className={`max-w-[80%] md:max-w-[70%] p-3.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                    msg.sender === 'user' 
                      ? 'bg-blue-600 text-white rounded-br-none' 
                      : 'bg-slate-800 border border-slate-700 text-slate-200 rounded-bl-none'
                  }`}>
                    {msg.text}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isTyping && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="flex justify-start"
            >
              <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl rounded-bl-none p-3 flex gap-1 items-center">
                <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-slate-900 border-t border-slate-800">
          <form onSubmit={handleSend} className="relative flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={agentState.sentiment === "done" || isTyping}
              placeholder={
                 error ? "Fix backend to continue..." :
                 agentState.sentiment === "done" ? "Session Terminated" : "Type your offer..."
              }
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-4 py-3 pr-12 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all placeholder:text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button 
              type="submit"
              disabled={!input.trim() || agentState.sentiment === "done" || isTyping}
              className="absolute right-2 p-2 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg text-white hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-900/20"
            >
              <Send size={18} />
            </button>
          </form>
          {error && <p className="text-center text-xs text-red-500 mt-2">{error}</p>}
        </div>
      </div>

      {/* --- RIGHT PANEL: PSYCHE DASHBOARD --- */}
      <div className="w-full md:w-[400px] bg-slate-950 border-l border-slate-800 flex flex-col relative overflow-hidden transition-all duration-500">
        
        {/* Background Gradients */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl -z-0 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -z-0 pointer-events-none"></div>

        <div className="p-6 flex-1 flex flex-col gap-6 relative z-10 overflow-y-auto">
          
          <div className="flex items-center gap-2 text-purple-400 font-mono text-xs uppercase tracking-widest mb-2">
            <Activity size={14} />
            Internal State Monitor
          </div>

          {/* 1. PATIENCE CORE */}
          <div className="bg-slate-900/80 backdrop-blur-sm border border-slate-800 rounded-2xl p-5 shadow-xl relative overflow-hidden group">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold text-slate-300">Patience Core</h3>
              <span className={`text-xs font-mono px-2 py-0.5 rounded border ${
                agentState.patience > 50 
                  ? 'text-green-400 border-green-900/50 bg-green-900/20' 
                  : agentState.patience > 20 
                    ? 'text-yellow-400 border-yellow-900/50 bg-yellow-900/20' 
                    : 'text-red-400 border-red-900/50 bg-red-900/20'
              }`}>
                {agentState.patience}%
              </span>
            </div>
            
            {/* Progress Bar */}
            <div className="relative h-4 bg-slate-800 rounded-full overflow-hidden">
              <motion.div 
                className={`absolute top-0 left-0 h-full rounded-full shadow-[0_0_15px_rgba(0,0,0,0.5)] ${
                  agentState.patience > 50 ? 'bg-gradient-to-r from-green-500 to-emerald-400' :
                  agentState.patience > 20 ? 'bg-gradient-to-r from-orange-500 to-yellow-400' :
                  'bg-gradient-to-r from-red-600 to-red-500'
                }`}
                initial={{ width: "100%" }}
                animate={{ width: `${agentState.patience}%` }}
                transition={{ type: "spring", stiffness: 50, damping: 15 }}
              />
            </div>
            
            <AnimatePresence>
              {agentState.patience < 30 && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }} 
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 flex items-center gap-2 text-xs text-red-400 font-bold"
                >
                  <AlertTriangle size={12} />
                  CRITICAL LEVELS DETECTED
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 2. SENTIMENT & PROBABILITY */}
          <div className="grid grid-cols-2 gap-4">
            {/* Sentiment */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
              <span className="text-xs text-slate-500 uppercase">Mood</span>
              <motion.div
                key={agentState.sentiment}
                initial={{ scale: 0.5, rotate: -20, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                className="text-4xl"
              >
                {agentState.sentiment === 'neutral' && '😐'}
                {agentState.sentiment === 'happy' && '🤝'}
                {agentState.sentiment === 'angry' && '🤬'}
                {agentState.sentiment === 'done' && '🚫'}
              </motion.div>
              <span className={`text-xs font-medium capitalize ${
                agentState.sentiment === 'happy' ? 'text-green-400' : 
                agentState.sentiment === 'angry' ? 'text-red-400' : 'text-slate-300'
              }`}>
                {agentState.sentiment}
              </span>
            </div>

            {/* Deal Prob */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center gap-2">
              <span className="text-xs text-slate-500 uppercase">Deal Prob</span>
              <div className="relative flex items-center justify-center">
                <DollarSign size={24} className={agentState.dealProb > 50 ? "text-green-400" : "text-slate-600"} />
                <motion.span 
                  className="text-2xl font-bold text-white ml-1"
                  animate={{ opacity: [0.8, 1, 0.8] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  {agentState.dealProb}%
                </motion.span>
              </div>
            </div>
          </div>

          {/* 3. INTERNAL MONOLOGUE (The "Matrix" view) */}
          <div className="flex-1 min-h-[200px] bg-black/40 border border-slate-800/50 rounded-2xl p-4 font-mono text-xs overflow-hidden flex flex-col">
            <div className="flex items-center gap-2 text-slate-500 mb-3 border-b border-slate-800 pb-2">
              <Terminal size={12} />
              <span>AGENT_LOGS.log</span>
            </div>
            
            <motion.div 
              key={agentState.lastThought} // Re-animate on change
              initial={{ opacity: 0, x: -5 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-green-400/90 leading-relaxed break-words"
            >
              <span className="text-slate-600 block mb-1">
                {new Date().toLocaleTimeString('en-US', {hour12: false})}:
              </span>
              {agentState.lastThought}
              <motion.span 
                animate={{ opacity: [0, 1] }} 
                transition={{ duration: 0.8, repeat: Infinity }} 
                className="inline-block w-2 h-4 bg-green-500 ml-1 align-middle"
              />
            </motion.div>
          </div>

        </div>
        
        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 text-[10px] text-slate-600 text-center">
          PSYCHESALES AI v1.0 &bull; LANGGRAPH
        </div>
      </div>

    </div>
  );
};

export default PsycheSalesAI;