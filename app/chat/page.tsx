"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";

const Icons = {
  Chart: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 20V10M12 20V4M6 20v-6"/></svg>,
  Bank: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect width="20" height="8" x="2" y="10" rx="2"/><path d="M12 2v8"/><path d="M6 2v2"/><path d="M18 2v2"/></svg>,
  Wallet: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M19 7V4a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3"/><path d="M16 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg>,
  Smartphone: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect width="14" height="20" x="5" y="2" rx="2"/><line x1="12" x2="12" y1="18" y2="18"/></svg>,
  Arrows: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m15 10 3-3 3 3"/><path d="M18 7v10"/><path d="m9 14-3 3-3-3"/><path d="M6 17V7"/></svg>,
  Tag: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/></svg>,
  User: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  Bot: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>,
  Send: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#112111" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...p}><line x1="22" x2="11" y1="2" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  AlertCircle: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
};

interface ChatSession { id: string; title: string; updated_at: string; }
interface Message { id: string; role: "user" | "assistant"; content: string; }

const SIDEBAR_TOPICS = [
  { icon: <Icons.Chart />, title:"NSE Basics",      sub:"How to start investing",    msg:"What is the NSE and how do I invest?" },
  { icon: <Icons.Bank />,  title:"Treasury Bonds",  sub:"CBK government securities", msg:"Explain Treasury Bonds in simple terms" },
  { icon: <Icons.Wallet />,title:"Dividends",       sub:"Income from shares",        msg:"What is a dividend and how is it paid?" },
  { icon: <Icons.Smartphone />, title:"M-Akiba",    sub:"Mobile bond investment",    msg:"What is M-Akiba and how do I invest in it?" },
  { icon: <Icons.Arrows />,title:"Diversification", sub:"Managing risk",             msg:"What is diversification and why does it matter?" },
  { icon: <Icons.Tag />,   title:"Bond Pricing",    sub:"Clean vs dirty price",      msg:"What is the difference between dirty and clean bond price?" },
];

const WELCOME_CHIPS = [
  "What is a coupon rate?", "How do I open a CDS account?",
  "What is amortization?", "Explain compound interest",
  "What is a SACCO?", "What is yield to maturity?",
];

const INPUT_CHIPS = [
  { label:"Bond basics",   msg:"What is a bond?" },
  { label:"Invest in NSE", msg:"How do I invest in NSE?" },
  { label:"Infra bonds",   msg:"What are infrastructure bonds?" },
  { label:"CBK rate",      msg:"What is the CBK rate?" },
  { label:"P/E ratio",     msg:"What is P/E ratio?" },
];

const G = "#1fe01f";

export default function ChatPage() {
  const { user } = useUser();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { loadSessions(); }, []);
  
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  async function loadSessions() {
    try {
      const res = await fetch("/api/chat/history");
      if (res.ok) { 
        const d = await res.json(); 
        setSessions(d.sessions ?? []); 
      }
    } catch (error) {
      console.error("Failed to load sessions:", error);
    }
  }

  async function loadSession(id: string) {
    try {
      const res = await fetch(`/api/chat/history?id=${id}`);
      if (!res.ok) return;
      const { messages: hist } = await res.json();
      setSessionId(id);
      setMessages(hist.map((m: any) => ({
        id: m.id, 
        role: m.role, 
        content: m.content,
      })));
    } catch (error) {
      console.error("Failed to load session:", error);
    }
  }

  async function deleteSession(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await fetch(`/api/chat/history?id=${id}`, { method: "DELETE" });
      if (sessionId === id) newChat();
      loadSessions();
    } catch (error) {
      console.error("Failed to delete session:", error);
    }
  }

  function newChat() {
    setMessages([]); 
    setSessionId(undefined); 
    setError(null);
    setInput("");
  }

  async function sendMessage(content: string) {
    if (!content.trim() || isLoading) return;
    setError(null);
    
    const userMessage: Message = { id: Date.now().toString(), role: "user", content: content.trim() };
    const assistantPlaceholder: Message = { id: `streaming-${Date.now()}`, role: "assistant", content: "" };
    
    setMessages(prev => [...prev, userMessage, assistantPlaceholder]);
    setInput("");
    setIsLoading(true);
    
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...messages, userMessage], sessionId }),
      });
      
      if (!response.ok) throw new Error(`API error: ${response.status}`);

      const responseSessionId = response.headers.get("X-Session-Id");
      if (responseSessionId && !sessionId) setSessionId(responseSessionId);
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedContent = "";
      
      if (!reader) throw new Error("No response body reader available");
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        accumulatedContent += chunk;
        setMessages(prev => prev.map(msg => msg.id === assistantPlaceholder.id ? { ...msg, content: accumulatedContent } : msg));
      }
      
      if (accumulatedContent) {
        setMessages(prev => prev.map(msg => msg.id === assistantPlaceholder.id ? { ...msg, id: Date.now().toString(), content: accumulatedContent } : msg));
        await loadSessions();
      } else {
        setMessages(prev => prev.filter(msg => msg.id !== assistantPlaceholder.id));
        setError("No response received from the assistant.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to send message.");
      setMessages(prev => prev.filter(msg => msg.id !== assistantPlaceholder.id));
    } finally {
      setIsLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); await sendMessage(input); };
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(e); } };

  function autoResize(el: HTMLTextAreaElement) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }

  return (
    <div className="flex flex-col" style={{ height:"100dvh", background:"#070f07", color:"#e2e8d0" }}>
      {/* Nav */}
      <header style={{ background:"rgba(7,15,7,0.92)", backdropFilter:"blur(12px)", borderBottom:"1px solid rgba(31,224,31,0.1)", flexShrink:0 }}>
        <div className="px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-slate-400 hover:text-white text-sm transition-colors">← Home</Link>
            <span style={{ color:"rgba(31,224,31,0.2)" }}>|</span>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background:"rgba(31,224,31,0.1)", border:"1px solid rgba(31,224,31,0.2)" }}>
                <Icons.Bot className="w-4 h-4" style={{ stroke: G }} />
              </div>
              <span className="font-syne font-bold text-white text-sm">FinBot</span>
              <span className="text-[10px] font-syne px-2 py-0.5 rounded-full" style={{ background:"rgba(31,224,31,0.1)", border:"1px solid rgba(31,224,31,0.2)", color:G }}>Groq AI</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {user && <span className="text-xs text-slate-500 hidden sm:block">{user.firstName ?? user.emailAddresses[0]?.emailAddress}</span>}
            <button onClick={newChat} className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg transition-colors" style={{ border:"1px solid rgba(100,116,139,0.25)" }}>+ New Chat</button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0" style={{ borderRight:"1px solid rgba(31,224,31,0.08)", background:"rgba(8,16,8,0.7)" }}>
          <div className="p-4" style={{ borderBottom:"1px solid rgba(31,224,31,0.07)" }}>
            <p className="font-syne text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">Quick Topics</p>
            <div className="space-y-0.5">
              {SIDEBAR_TOPICS.map((t) => (
                <button key={t.title} onClick={() => sendMessage(t.msg)} className="w-full text-left flex items-start gap-2.5 px-2.5 py-2 rounded-lg transition-all hover:bg-[rgba(31,224,31,0.07)] group">
                  <span className="text-sm mt-0.5" style={{ color: G }}>{t.icon}</span>
                  <div>
                    <p className="text-xs text-slate-300 font-medium group-hover:text-white transition-colors">{t.title}</p>
                    <p className="text-[10px] text-slate-600">{t.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <p className="font-syne text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2.5">Chat History</p>
            {sessions.length === 0 ? (
              <p className="text-[11px] text-slate-600">No chats yet</p>
            ) : (
              <div className="space-y-0.5">
                {sessions.map((s) => (
                  <div key={s.id}
                    className={`group flex items-center justify-between px-2.5 py-2 rounded-lg cursor-pointer transition-all ${sessionId === s.id ? "bg-[rgba(31,224,31,0.1)]" : "hover:bg-[rgba(31,224,31,0.06)]"}`}
                    onClick={() => loadSession(s.id)}>
                    <span className="text-[11px] text-slate-400 truncate flex-1 mr-2">{s.title}</span>
                    <button onClick={(e) => deleteSession(s.id, e)} className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-all text-xs shrink-0">✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4" style={{ borderTop:"1px solid rgba(31,224,31,0.07)" }}>
            <div className="rounded-xl p-3" style={{ background:"rgba(31,224,31,0.04)", border:"1px solid rgba(31,224,31,0.1)" }}>
              <p className="font-syne text-[10px] font-bold text-[#1fe01f] mb-1">Private by design</p>
              <p className="text-[10px] text-slate-500 leading-relaxed">Chat history is saved per account. Only you can see your conversations.</p>
            </div>
          </div>
        </aside>

        {/* Chat area */}
        <div className="flex flex-col flex-1 overflow-hidden">
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
            {messages.length === 0 && (
              <div className="max-w-lg mx-auto mt-6 rounded-2xl p-7 text-center fade-in" style={{ background:"rgba(17,33,17,0.55)", border:"1px solid rgba(31,224,31,0.1)" }}>
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background:"rgba(31,224,31,0.08)", border:"1px solid rgba(31,224,31,0.15)" }}>
                  <Icons.Bot className="w-8 h-8" style={{ stroke: G }} />
                </div>
                <h2 className="font-syne font-extrabold text-xl text-white mb-1.5">Welcome to FinBot</h2>
                <p className="text-slate-400 text-sm leading-relaxed mb-5">Your chatbot for Kenyan investments. Direct, experienced and localized.</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {WELCOME_CHIPS.map((chip) => (
                    <button key={chip} onClick={() => sendMessage(chip)} className="text-xs text-slate-400 px-3 py-1.5 rounded-full transition-all hover:text-[#1fe01f] hover:bg-[rgba(31,224,31,0.07)]" style={{ border:"1px solid rgba(31,224,31,0.13)" }}>
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="max-w-3xl mx-auto space-y-5">
              {messages.map((msg) => (
                <div key={msg.id} className={`flex gap-3 fade-in ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-sm" style={{ background: msg.role==="assistant" ? "rgba(31,224,31,0.1)" : "rgba(31,224,31,0.18)", border:`1px solid rgba(31,224,31,${msg.role==="assistant"?"0.18":"0.28"})` }}>
                    {msg.role === "assistant" ? <Icons.Bot className="w-4 h-4" style={{ stroke: G }} /> : <Icons.User className="w-4 h-4" style={{ stroke: G }} />}
                  </div>
                  <div className={msg.role === "user" ? "text-right" : "flex-1"}>
                    <div className="px-4 py-3 text-sm leading-relaxed max-w-xl whitespace-pre-wrap" style={{ background: msg.role==="user" ? "rgba(31,224,31,0.12)" : "rgba(17,33,17,0.85)", border:`1px solid rgba(31,224,31,${msg.role==="user"?"0.18":"0.09"})`, borderRadius: msg.role==="user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px" }}>
                      {msg.content || (msg.id?.startsWith('streaming') && "Thinking...")}
                    </div>
                    <p className={`text-[10px] text-slate-600 mt-1 font-syne ${msg.role==="user"?"text-right":""}`}>
                      {msg.role === "assistant" ? "FinBot (Groq)" : "You"}
                    </p>
                  </div>
                </div>
              ))}

              {error && (
                <div className="px-4 py-3 rounded-xl text-sm text-red-300 flex items-center gap-2" style={{ background:"rgba(220,38,38,0.08)", border:"1px solid rgba(239,68,68,0.2)" }}>
                  <Icons.AlertCircle className="w-4 h-4" /> {error}
                </div>
              )}
            </div>
          </div>

          {/* Input */}
          <div className="px-4 sm:px-6 pb-4 pt-2.5 shrink-0" style={{ borderTop:"1px solid rgba(31,224,31,0.07)", background:"rgba(7,15,7,0.92)" }}>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-2.5" style={{ scrollbarWidth:"none" }}>
              {INPUT_CHIPS.map((c) => (
                <button key={c.label} onClick={() => sendMessage(c.msg)} disabled={isLoading} className="shrink-0 text-[11px] text-slate-400 px-3 py-1.5 rounded-full whitespace-nowrap transition-all hover:text-[#1fe01f] hover:bg-[rgba(31,224,31,0.06)] disabled:opacity-50" style={{ border:"1px solid rgba(31,224,31,0.13)" }}>
                  {c.label}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit}>
              <div className="flex items-end gap-2 rounded-2xl px-4 py-2.5" style={{ background:"rgba(17,33,17,0.85)", border:"1px solid rgba(31,224,31,0.18)" }}>
                <textarea 
                  ref={inputRef} 
                  rows={1} 
                  value={input}
                  placeholder="Ask FinBot about Kenyan investing…"
                  className="flex-1 bg-transparent outline-none text-sm resize-none placeholder:text-slate-600"
                  style={{ maxHeight: 120, lineHeight: 1.55, color: "#e2e8d0" }}
                  onChange={(e) => { setInput(e.target.value); autoResize(e.target); }}
                  onKeyDown={handleKeyDown}
                  disabled={isLoading}
                />
                <button 
                  type="submit" 
                  disabled={isLoading || !input?.trim()} 
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed" 
                  style={{ background: G }}
                >
                  <Icons.Send />
                </button>
              </div>
            </form>
            <p className="text-[10px] text-center text-slate-700 mt-2">FinBot · Powered by Groq Llama 3.3 70B · Not financial advice · EcoBuzz © 2025</p>
          </div>
        </div>
      </div>
      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}} .fade-in{animation:fadeIn 0.3s ease both}`}</style>
    </div>
  );
}