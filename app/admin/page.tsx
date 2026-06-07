"use client";
/**
 * Admin Dashboard — only accessible to users with role: "admin" in Clerk metadata.
 * Access is enforced at the middleware level (middleware.ts).
 *
 * To grant admin access to a user:
 *   1. Go to Clerk Dashboard → Users → select user → Metadata
 *   2. Under "Public metadata" add: { "role": "admin" }
 *
 * What admins can see that regular users cannot:
 *   - Total users count and recent sign-ups
 *   - All bond analyses across all users (anonymised)
 *   - API usage statistics (total chat messages, bond analyses)
 *   - Python ML backend health status
 *   - Rate limit hit counts
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface AdminStats {
  totalUsers: number;
  totalChatMessages: number;
  totalBondAnalyses: number;
  recentAnalyses: Array<{ id: string; user_id: string; file_name: string; doc_type: string; bond_name: string | null; created_at: string }>;
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then((r) => r.json())
      .then((d) => { setStats(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-4" style={{ background:"rgba(251,191,36,0.08)", border:"1px solid rgba(251,191,36,0.2)" }}>
            <span className="text-yellow-400 text-xs font-syne font-bold tracking-widest uppercase">🔐 Admin Only</span>
          </div>
          <h1 className="font-syne font-extrabold text-4xl text-white mb-2">Admin Dashboard</h1>
          <p className="text-slate-400">System overview — only visible to administrators.</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {Array(4).fill(0).map((_,i) => <div key={i} className="skeleton h-28 rounded-2xl"/>)}
          </div>
        ) : stats ? (
          <>
            {/* Stats grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
              {[
                { label:"Total Users",        value: stats.totalUsers,         icon:"👥", color:"text-[#1fe01f]" },
                { label:"Chat Messages",      value: stats.totalChatMessages,  icon:"💬", color:"text-blue-400" },
                { label:"Bond Analyses",      value: stats.totalBondAnalyses,  icon:"📄", color:"text-yellow-400" },
                { label:"Active Models",      value: "FinBot + Bonds",         icon:"🤖", color:"text-purple-400" },
              ].map((s) => (
                <div key={s.label} className="metric-card p-5">
                  <p className="text-2xl mb-2">{s.icon}</p>
                  <p className={`font-syne font-extrabold text-2xl mb-1 ${s.color}`}>{s.value}</p>
                  <p className="text-slate-500 text-xs uppercase tracking-wider font-syne">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Architecture notes */}
            <div className="grid lg:grid-cols-2 gap-6 mb-10">
              <div className="result-section p-6">
                <p className="font-syne font-bold text-white mb-4">🔌 Module Status</p>
                <div className="space-y-3">
                  {[
                    { name:"FinBot (Chat)",       tech:"Gemini 1.5 Flash",  status:"live",    color:"#1fe01f" },
                    { name:"Bond Analyzer",       tech:"Gemini 1.5 Pro",    status:"live",    color:"#1fe01f" },
                    { name:"Bond Calculator",     tech:"Client-side math",  status:"live",    color:"#1fe01f" },
                    { name:"Sentiment Analysis",  tech:"FinBERT (Python)",  status:"pending", color:"#fbbf24" },
                    { name:"Stock Predictor",     tech:"LSTM (Python)",     status:"pending", color:"#fbbf24" },
                  ].map((m) => (
                    <div key={m.name} className="flex items-center justify-between py-2 border-b border-[rgba(31,224,31,0.06)]">
                      <div>
                        <p className="text-sm text-white font-medium">{m.name}</p>
                        <p className="text-xs text-slate-500">{m.tech}</p>
                      </div>
                      <span className="text-xs font-syne font-bold px-2.5 py-1 rounded-full"
                        style={{ color: m.color, background:`${m.color}18`, border:`1px solid ${m.color}40` }}>
                        {m.status === "live" ? "● LIVE" : "○ PENDING"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="result-section p-6">
                <p className="font-syne font-bold text-white mb-4">🛡️ Security Measures Active</p>
                <ul className="space-y-2 text-sm text-slate-400">
                  {[
                    "Clerk JWT authentication on all routes",
                    "Middleware role-based access control",
                    "Upstash rate limiting (20 chat / 10 bond per min)",
                    "Zod input validation on all API routes",
                    "Prompt injection detection logging",
                    "Supabase Row Level Security (RLS)",
                    "PDF size capped at 10MB",
                    "Server-only API keys (never client-exposed)",
                  ].map((item) => (
                    <li key={item} className="flex gap-2"><span className="text-[#1fe01f] shrink-0">✓</span>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Recent bond analyses */}
            {stats.recentAnalyses.length > 0 && (
              <div className="result-section p-6">
                <p className="font-syne font-bold text-white mb-4">Recent Bond Analyses</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-slate-500 text-xs font-syne uppercase tracking-wider border-b border-[rgba(31,224,31,0.08)]">
                        <th className="text-left py-2 pr-4">File</th>
                        <th className="text-left py-2 pr-4">Type</th>
                        <th className="text-left py-2 pr-4">Bond</th>
                        <th className="text-left py-2">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recentAnalyses.map((a) => (
                        <tr key={a.id} className="border-b border-[rgba(31,224,31,0.04)] text-slate-300">
                          <td className="py-2.5 pr-4 text-xs truncate max-w-[180px]">{a.file_name}</td>
                          <td className="py-2.5 pr-4">
                            <span className={`text-[10px] font-syne font-bold px-2 py-0.5 rounded ${a.doc_type==="PROSPECTUS"?"badge-prospectus":a.doc_type==="RESULTS"?"badge-results":"badge-unknown"}`}>
                              {a.doc_type}
                            </span>
                          </td>
                          <td className="py-2.5 pr-4 text-xs text-slate-400">{a.bond_name ?? "—"}</td>
                          <td className="py-2.5 text-xs text-slate-500">{new Date(a.created_at).toLocaleDateString("en-KE")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-16 text-slate-500">Could not load admin stats. Check API route.</div>
        )}
      </main>
    </>
  );
}
