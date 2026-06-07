"use client";

/**
 * app/(dashboard)/sentiment/page.tsx  — updated with company-follow feature
 *
 * Changes from the previous version:
 *   1. Imports FollowedSection + shared types from @/types/sentiment
 *   2. Adds follows state, followed-feed state, and toggle handler
 *   3. Passes follow props into ArticleCard (follow button on company chip)
 *   4. Renders <FollowedSection> above the filter+grid layout
 *   5. "View all" in FollowedSection sets the company filter and scrolls
 */

import { useEffect, useState, useCallback, useRef } from "react";
import Navbar         from "@/components/Navbar";
import Footer         from "@/components/Footer";
import FollowedSection from "@/components/FollowedSection";
import { useUser }    from "@clerk/nextjs";
import {
  TopSourcesChart,
  MonthlyTrendChart,
  CompanyChart,
  type ChartData,
} from "@/components/sentimentsCharts";
import {
  type Article,
  type Stats,
  type Explanation,
  type FollowedFeed,
  SENT,
  MAX_FOLLOWS,
} from "@/types/sentiment";

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtDate(d: string | null) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

function pct(n: number) { return `${Math.round(n * 100)}%`; }

// ── Icon primitives ────────────────────────────────────────────────────────────

function IconTrendUp({ size = 14, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

function IconTrendDown({ size = 14, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 17 13.5 8.5 8.5 13.5 2 7" /><polyline points="16 17 22 17 22 11" />
    </svg>
  );
}

function IconBalance({ size = 14, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="3" x2="12" y2="21" /><path d="M3 6l9-3 9 3" />
      <path d="M3 6c0 3.3 2.7 6 6 6s6-2.7 6-6" /><path d="M9 18c0 3.3 2.7 6 6 6s6-2.7 6-6" />
    </svg>
  );
}

function IconSearch({ size = 14, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function IconChevron({ size = 14, color = "currentColor", up = false }: { size?: number; color?: string; up?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      style={{ transform: up ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function IconFilter({ size = 14, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="6" x2="20" y2="6" /><line x1="8" y1="12" x2="16" y2="12" /><line x1="11" y1="18" x2="13" y2="18" />
    </svg>
  );
}

function IconSort({ size = 14, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="15" y2="12" /><line x1="3" y1="18" x2="9" y2="18" />
    </svg>
  );
}

function IconExternalLink({ size = 12, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

/** Bookmark outline — "not following" */
function IconBookmark({ size = 10, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
    </svg>
  );
}

/** Bookmark filled — "following" */
function IconBookmarkFilled({ size = 10, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
    </svg>
  );
}

function SentimentIcon({ sentiment, size = 12 }: { sentiment: "positive" | "neutral" | "negative"; size?: number }) {
  const color = SENT[sentiment].color;
  if (sentiment === "positive") return <IconTrendUp   size={size} color={color} />;
  if (sentiment === "negative") return <IconTrendDown size={size} color={color} />;
  return <IconBalance size={size} color={color} />;
}

// ── Mini dial gauge ────────────────────────────────────────────────────────────

function MiniGauge({ value, sentiment }: { value: number; sentiment: "positive" | "neutral" | "negative" }) {
  const color = SENT[sentiment].color;
  const cx = 38, cy = 38, r = 28;
  const angle  = (1 - value) * Math.PI;
  const nx     = cx + (r - 5) * Math.cos(angle);
  const ny     = cy - (r - 5) * Math.sin(angle);
  const arcLen = Math.PI * r;
  const dashLen= value * arcLen;
  const ticks  = [0, 0.5, 1].map(v => {
    const a = (1 - v) * Math.PI;
    return { x1: cx + (r - 2) * Math.cos(a), y1: cy - (r - 2) * Math.sin(a), x2: cx + (r + 3) * Math.cos(a), y2: cy - (r + 3) * Math.sin(a) };
  });

  return (
    <div className="flex flex-col items-center">
      <svg width="76" height="48" viewBox="0 0 76 48">
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" strokeLinecap="round" />
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round"
          strokeDasharray={`${dashLen} ${arcLen}`} opacity="0.35" />
        {ticks.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" strokeLinecap="round" />
        ))}
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={color} strokeWidth="2" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="3.5" fill={color} />
        <line x1={cx - r - 2} y1={cy} x2={cx + r + 2} y2={cy} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      </svg>
      <p className="text-[10px] font-syne font-bold -mt-1" style={{ color }}>
        {Math.round(value * 100)}%
      </p>
    </div>
  );
}

// ── Custom animated dropdown ───────────────────────────────────────────────────

interface SelectOption { value: string; label: string }

function FilterSelect({
  value, onChange, options, placeholder, icon,
}: {
  value: string; onChange: (v: string) => void;
  options: SelectOption[]; placeholder: string; icon: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref             = useRef<HTMLDivElement>(null);
  const selected        = options.find(o => o.value === value);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative w-full">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-syne transition-all duration-200"
        style={{
          background: open ? "rgba(31,224,31,0.08)" : "rgba(17,33,17,0.8)",
          border:     `1px solid ${open ? "rgba(31,224,31,0.3)" : "rgba(31,224,31,0.12)"}`,
          color:      value ? "#e2e8d0" : "#475569",
          boxShadow:  open ? "0 0 0 1px rgba(31,224,31,0.1)" : "none",
        }}
      >
        <span className="flex items-center gap-2.5">
          <span style={{ color: open ? "#1fe01f" : "#475569", transition: "color 0.2s" }}>{icon}</span>
          <span className={value ? "text-slate-200" : "text-slate-500"}>{selected?.label ?? placeholder}</span>
        </span>
        <span style={{ color: open ? "#1fe01f" : "#475569", transition: "color 0.2s" }}>
          <IconChevron size={14} up={open} />
        </span>
      </button>
      <div
        className="absolute left-0 right-0 z-30 rounded-xl overflow-hidden"
        style={{
          top: "calc(100% + 6px)", background: "#0d1a0d",
          border: "1px solid rgba(31,224,31,0.18)", boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
          maxHeight: open ? "280px" : "0px", opacity: open ? 1 : 0,
          transform: open ? "translateY(0)" : "translateY(-8px)",
          transition: "max-height 0.22s ease, opacity 0.18s ease, transform 0.18s ease",
          overflowY: "auto", pointerEvents: open ? "all" : "none",
        }}
      >
        {options.map(opt => {
          const isSel = opt.value === value;
          return (
            <button
              key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className="w-full text-left px-4 py-2.5 text-sm font-syne transition-all duration-150"
              style={{
                background: isSel ? "rgba(31,224,31,0.12)" : "transparent",
                color:      isSel ? "#1fe01f" : "#94a3b8",
                borderLeft: isSel ? "2px solid #1fe01f" : "2px solid transparent",
              }}
              onMouseEnter={e => { if (!isSel) { (e.target as HTMLElement).style.background = "rgba(31,224,31,0.06)"; (e.target as HTMLElement).style.color = "#e2e8d0"; } }}
              onMouseLeave={e => { if (!isSel) { (e.target as HTMLElement).style.background = "transparent"; (e.target as HTMLElement).style.color = "#94a3b8"; } }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Explanation drawer ─────────────────────────────────────────────────────────

function ExplainDrawer({ article, onClose }: { article: Article; onClose: () => void }) {
  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState("");
  const s = SENT[article.sentiment];

  useEffect(() => {
    setLoading(true); setError("");
    fetch("/api/sentiment/explain", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: article.title, sentiment: article.sentiment, company: article.company }),
    })
      .then(r => r.json())
      .then(d => { if (d.error) throw new Error(d.error); setExplanation(d); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [article.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.72)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl overflow-hidden"
        style={{ background: "#0d1f0d", border: "1px solid rgba(31,224,31,0.18)", maxHeight: "90vh", overflowY: "auto" }}
        onClick={e => e.stopPropagation()}
      >
        <div className="p-5 flex items-start justify-between gap-3" style={{ borderBottom: "1px solid rgba(31,224,31,0.1)" }}>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-[10px] font-syne font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5"
                style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.color }}
              >
                <SentimentIcon sentiment={article.sentiment} size={10} />
                {article.sentiment.charAt(0).toUpperCase() + article.sentiment.slice(1)}
              </span>
              <span className="text-xs text-slate-500">{pct(article.confidence)} confidence</span>
            </div>
            <p className="text-white text-sm font-syne font-bold leading-snug">{article.title}</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors shrink-0 mt-0.5">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="p-5 space-y-5">
          {loading ? (
            <div className="flex items-center gap-3 text-slate-400 text-sm py-4">
              <svg className="animate-spin h-4 w-4 text-[#1fe01f]" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Generating AI explanation…
            </div>
          ) : error ? (
            <p className="text-red-300 text-sm">{error}</p>
          ) : explanation ? (
            <>
              <div className="rounded-xl p-4" style={{ background: "rgba(31,224,31,0.05)", border: "1px solid rgba(31,224,31,0.12)" }}>
                <p className="font-syne font-bold text-[#1fe01f] text-xs uppercase tracking-wider mb-2">Plain English</p>
                <p className="text-slate-300 text-sm leading-relaxed">{explanation.eli5}</p>
              </div>
              <div className="rounded-xl p-4" style={{ background: "rgba(251,191,36,0.05)", border: "1px solid rgba(251,191,36,0.15)" }}>
                <p className="font-syne font-bold text-yellow-400 text-xs uppercase tracking-wider mb-2">Financial Impact</p>
                <p className="text-slate-300 text-sm leading-relaxed">{explanation.financial_impact}</p>
              </div>
              {explanation.key_entities?.length > 0 && (
                <div>
                  <p className="font-syne text-xs text-slate-500 uppercase tracking-wider mb-2">Key Entities</p>
                  <div className="flex flex-wrap gap-2">
                    {explanation.key_entities.map(e => (
                      <span key={e} className="text-xs px-2.5 py-1 rounded-full text-slate-300"
                        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
                        {e}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
          <div style={{ borderTop: "1px solid rgba(31,224,31,0.08)", paddingTop: "1rem" }}>
            <p className="font-syne text-xs text-slate-500 uppercase tracking-wider mb-3">Probability Breakdown</p>
            {(["positive", "neutral", "negative"] as const).map(k => (
              <div key={k} className="flex items-center gap-3 mb-2">
                <span className="text-xs text-slate-400 w-16 font-syne capitalize flex items-center gap-1.5">
                  <SentimentIcon sentiment={k} size={10} />{k}
                </span>
                <div className="flex-1 rounded-full h-1.5" style={{ background: "rgba(255,255,255,0.06)" }}>
                  <div className="h-1.5 rounded-full"
                    style={{ width: pct(article[`prob_${k}` as keyof Article] as number || 0), background: SENT[k].color }} />
                </div>
                <span className="text-xs font-syne w-10 text-right text-slate-500">
                  {pct(article[`prob_${k}` as keyof Article] as number || 0)}
                </span>
              </div>
            ))}
          </div>
          <a
            href={article.url} target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-syne font-bold transition-all hover:brightness-110"
            style={{ background: "rgba(31,224,31,0.1)", border: "1px solid rgba(31,224,31,0.25)", color: "#1fe01f" }}
          >
            Read Full Article <IconExternalLink size={13} color="#1fe01f" />
          </a>
        </div>
      </div>
    </div>
  );
}

// ── Follow button (shown inside the company chip on each article card) ─────────

function CompanyFollowChip({
  company,
  follows,
  toggling,
  onToggle,
}: {
  company:  string;
  follows:  string[];
  toggling: string | null;
  onToggle: (company: string) => void;
}) {
  const isFollowing = follows.includes(company);
  const atLimit     = !isFollowing && follows.length >= MAX_FOLLOWS;
  const isSpinning  = toggling === company;

  return (
    <button
      onClick={() => { if (!atLimit && !isSpinning) onToggle(company); }}
      title={
        isFollowing ? `Unfollow ${company}`
        : atLimit   ? `Max ${MAX_FOLLOWS} companies reached`
        :             `Follow ${company}`
      }
      disabled={atLimit || isSpinning}
      className="flex items-center gap-1.5 text-[10px] font-syne font-bold px-2 py-0.5 rounded transition-all duration-150 group"
      style={{
        background:  isFollowing ? "rgba(31,224,31,0.12)" : "rgba(31,224,31,0.06)",
        border:      `1px solid ${isFollowing ? "rgba(31,224,31,0.3)" : "rgba(31,224,31,0.14)"}`,
        color:       isFollowing ? "#1fe01f"              : "#94c694",
        opacity:     atLimit ? 0.4 : 1,
        cursor:      atLimit ? "not-allowed" : "pointer",
      }}
      onMouseEnter={e => {
        if (!atLimit && !isSpinning) {
          const el = e.currentTarget as HTMLButtonElement;
          el.style.background   = isFollowing ? "rgba(248,113,113,0.1)"  : "rgba(31,224,31,0.16)";
          el.style.borderColor  = isFollowing ? "rgba(248,113,113,0.3)"  : "rgba(31,224,31,0.35)";
          el.style.color        = isFollowing ? "#f87171"                : "#1fe01f";
        }
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.background  = isFollowing ? "rgba(31,224,31,0.12)" : "rgba(31,224,31,0.06)";
        el.style.borderColor = isFollowing ? "rgba(31,224,31,0.3)"  : "rgba(31,224,31,0.14)";
        el.style.color       = isFollowing ? "#1fe01f"              : "#94c694";
      }}
    >
      {isSpinning ? (
        <svg className="animate-spin" width="9" height="9" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
      ) : isFollowing ? (
        <IconBookmarkFilled size={9} color="currentColor" />
      ) : (
        <IconBookmark size={9} color="currentColor" />
      )}
      {company}
    </button>
  );
}

// ── Article card ───────────────────────────────────────────────────────────────

function ArticleCard({
  article,
  onExplain,
  follows,
  toggling,
  onToggleFollow,
}: {
  article:       Article;
  onExplain:     () => void;
  follows:       string[];
  toggling:      string | null;
  onToggleFollow:(company: string) => void;
}) {
  const s = SENT[article.sentiment];
  return (
    <div
      className="rounded-2xl flex flex-col transition-all duration-200 hover:-translate-y-0.5"
      style={{ background: "rgba(14,26,14,0.85)", border: "1px solid rgba(31,224,31,0.1)", boxShadow: "0 2px 12px rgba(0,0,0,0.3)" }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(31,224,31,0.28)";
        (e.currentTarget as HTMLDivElement).style.boxShadow  = "0 4px 20px rgba(31,224,31,0.08)";
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(31,224,31,0.1)";
        (e.currentTarget as HTMLDivElement).style.boxShadow  = "0 2px 12px rgba(0,0,0,0.3)";
      }}
    >
      <div className="p-5 flex gap-4 flex-1">
        <div className="flex-1 flex flex-col gap-3 min-w-0">
          {/* Sentiment badge + date */}
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[10px] font-syne font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 shrink-0"
              style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.color }}
            >
              <SentimentIcon sentiment={article.sentiment} size={9} />
              {article.sentiment.charAt(0).toUpperCase() + article.sentiment.slice(1)}
            </span>
            {article.article_date && (
              <span className="text-[10px] text-slate-600 font-syne shrink-0">{fmtDate(article.article_date)}</span>
            )}
          </div>

          {/* Title */}
          <p className="text-white text-sm font-syne font-bold leading-snug line-clamp-3 flex-1">
            {article.title}
          </p>

          {/* Source + company (with follow button) */}
          <div className="flex flex-wrap gap-1.5">
            {article.source && (
              <span className="text-[10px] font-syne px-2 py-0.5 rounded text-slate-400"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}>
                {article.source}
              </span>
            )}
            {article.company && (
              <CompanyFollowChip
                company={article.company}
                follows={follows}
                toggling={toggling}
                onToggle={onToggleFollow}
              />
            )}
          </div>

          {/* Explain */}
          <button
            onClick={onExplain}
            className="self-start text-[11px] font-syne font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all duration-150"
            style={{ background: "rgba(31,224,31,0.08)", border: "1px solid rgba(31,224,31,0.18)", color: "#1fe01f" }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.background   = "rgba(31,224,31,0.16)";
              (e.currentTarget as HTMLButtonElement).style.borderColor  = "rgba(31,224,31,0.35)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.background   = "rgba(31,224,31,0.08)";
              (e.currentTarget as HTMLButtonElement).style.borderColor  = "rgba(31,224,31,0.18)";
            }}
          >
            Explain
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>

        {/* Confidence gauge */}
        <div className="flex items-center justify-center shrink-0 pl-2">
          <MiniGauge value={article.confidence} sentiment={article.sentiment} />
        </div>
      </div>
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function SentimentPage() {
  useUser();

  // ── Article feed state ──────────────────────────────────────────────────────
  const [articles, setArticles]         = useState<Article[]>([]);
  const [stats, setStats]               = useState<Stats | null>(null);
  const [loading, setLoading]           = useState(true);
  const [loadingMore, setLoadingMore]   = useState(false);
  const [page, setPage]                 = useState(1);
  const [totalCount, setTotalCount]     = useState(0);
  const [selectedArticle, setSelected]  = useState<Article | null>(null);

  // ── Chart state ─────────────────────────────────────────────────────────────
  const [chartData, setChartData]           = useState<ChartData | null>(null);
  const [chartsLoading, setChartsLoading]   = useState(true);
  const [showCharts, setShowCharts]         = useState(false);

  // ── Filters ─────────────────────────────────────────────────────────────────
  const [sentiment, setSentiment] = useState("all");
  const [source, setSource]       = useState("");
  const [company, setCompany]     = useState("");
  const [search, setSearch]       = useState("");
  const [sort, setSort]           = useState("confidence");

  // ── Follows state ───────────────────────────────────────────────────────────
  const [follows, setFollows]             = useState<string[]>([]);
  const [followedFeeds, setFollowedFeeds] = useState<FollowedFeed[]>([]);
  const [followsLoaded, setFollowsLoaded] = useState(false);
  const [feedLoading, setFeedLoading]     = useState(false);
  const [toggling, setToggling]           = useState<string | null>(null);

  const mainGridRef = useRef<HTMLDivElement>(null);

  // Load user follows on mount
  useEffect(() => {
    fetch("/api/sentiment/follows")
      .then(r => r.json())
      .then(d => { if (!d.error) setFollows(d.companies ?? []); })
      .catch(() => {/* non-fatal */})
      .finally(() => setFollowsLoaded(true));
  }, []);

  // Reload followed feed whenever follows change (after initial load)
  useEffect(() => {
    if (!followsLoaded) return;
    if (follows.length === 0) { setFollowedFeeds([]); return; }
    setFeedLoading(true);
    fetch("/api/sentiment/followed-feed")
      .then(r => r.json())
      .then(d => { if (!d.error) setFollowedFeeds(d.feeds ?? []); })
      .catch(() => {/* non-fatal */})
      .finally(() => setFeedLoading(false));
  }, [follows, followsLoaded]);

  // Load chart data once
  useEffect(() => {
    fetch("/api/sentiment/charts")
      .then(r => r.json())
      .then(d => { if (!d.error) setChartData(d); })
      .catch(() => {/* non-fatal */})
      .finally(() => setChartsLoading(false));
  }, []);

  // ── Toggle follow with optimistic update ────────────────────────────────────
  async function toggleFollow(targetCompany: string) {
    const isFollowing = follows.includes(targetCompany);
    if (!isFollowing && follows.length >= MAX_FOLLOWS) return;
    if (toggling) return; // prevent double-tap

    setToggling(targetCompany);
    // Optimistic update
    setFollows(prev =>
      isFollowing ? prev.filter(c => c !== targetCompany) : [...prev, targetCompany]
    );

    try {
      const res = await fetch("/api/sentiment/follows", {
        method:  isFollowing ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ company: targetCompany }),
      });
      if (!res.ok) {
        // Revert on failure
        setFollows(prev =>
          isFollowing ? [...prev, targetCompany] : prev.filter(c => c !== targetCompany)
        );
      }
    } catch {
      setFollows(prev =>
        isFollowing ? [...prev, targetCompany] : prev.filter(c => c !== targetCompany)
      );
    } finally {
      setToggling(null);
    }
  }

  // ── Article fetching ────────────────────────────────────────────────────────
  const LIMIT = 12;

  const fetchArticles = useCallback(async (p: number, replace: boolean) => {
    if (replace) setLoading(true); else setLoadingMore(true);
    const params = new URLSearchParams({
      page: String(p), limit: String(LIMIT), sort,
      ...(sentiment !== "all" && { sentiment }),
      ...(source  && { source }),
      ...(company && { company }),
      ...(search  && { search }),
    });
    try {
      const res  = await fetch(`/api/sentiment/articles?${params}`);
      const data = await res.json();
      if (replace) setArticles(data.articles ?? []);
      else setArticles(prev => [...prev, ...(data.articles ?? [])]);
      setTotalCount(data.total ?? 0);
      if (data.stats) setStats(data.stats);
    } catch (e) {
      console.error("Failed to fetch articles:", e);
    } finally {
      setLoading(false); setLoadingMore(false);
    }
  }, [sentiment, source, company, search, sort]);

  useEffect(() => { setPage(1); fetchArticles(1, true); }, [fetchArticles]);

  function loadMore() { const n = page + 1; setPage(n); fetchArticles(n, false); }

  const hasMore = articles.length < totalCount;

  // ── Filter options ──────────────────────────────────────────────────────────
  const sentimentOptions: SelectOption[] = [
    { value: "all", label: "All Sentiments" },
    { value: "positive", label: "Positive"  },
    { value: "neutral",  label: "Neutral"   },
    { value: "negative", label: "Negative"  },
  ];
  const sourceOptions: SelectOption[]  = [{ value: "", label: "All Sources"    }, ...(stats?.sources   ?? []).map(s => ({ value: s, label: s }))];
  const companyOptions: SelectOption[] = [{ value: "", label: "All Companies"  }, ...(stats?.companies ?? []).map(c => ({ value: c, label: c }))];
  const sortOptions: SelectOption[]    = [
    { value: "confidence", label: "Sort: Confidence" },
    { value: "date",       label: "Sort: Latest"     },
  ];

  // "View all" from FollowedSection sets company filter and scrolls to grid
  function handleFollowedFilter(c: string) {
    setCompany(c);
    setTimeout(() => {
      mainGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* Page header */}
        <div className="mb-10 fade-in">
          <p className="text-[#1fe01f] text-xs font-syne font-bold uppercase tracking-widest mb-2">
            FinBERT · NSE Intelligence
          </p>
          <h1 className="font-syne font-extrabold text-4xl lg:text-5xl text-white mb-3">
            Market Sentiment
          </h1>
          <p className="text-slate-400 max-w-2xl">
            FinBERT-scored Kenyan financial news. Follow up to {MAX_FOLLOWS} companies for a personalised feed,
            or click <strong className="text-white">Explain</strong> on any article for a plain-English summary.
          </p>
        </div>

        {/* ── Charts toggle ── */}
        <div className="mb-8 fade-in">
          <button
            onClick={() => setShowCharts(v => !v)}
            className="flex items-center gap-2.5 text-sm font-syne font-bold px-5 py-2.5 rounded-xl transition-all duration-200"
            style={{
              background: showCharts ? "rgba(31,224,31,0.12)" : "rgba(17,33,17,0.8)",
              border:     `1px solid ${showCharts ? "rgba(31,224,31,0.3)" : "rgba(31,224,31,0.14)"}`,
              color:      showCharts ? "#1fe01f" : "#64748b",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
            </svg>
            {showCharts ? "Hide Charts" : "Show Charts"}
            <IconChevron size={13} up={showCharts} color="currentColor" />
          </button>
        </div>

        {/* ── Charts section ── */}
        <div style={{
          maxHeight: showCharts ? "1600px" : "0px", opacity: showCharts ? 1 : 0,
          overflow: "hidden", transition: "max-height 0.4s ease, opacity 0.3s ease",
        }}>
          {chartsLoading ? (
            <div className="grid md:grid-cols-2 gap-5 mb-8">
              {[0, 1, 2].map(i => (
                <div key={i} className={`h-72 rounded-2xl skeleton ${i === 2 ? "md:col-span-2" : ""}`} />
              ))}
            </div>
          ) : chartData ? (
            <div className="space-y-5 mb-10">
              <div className="grid md:grid-cols-2 gap-5">
                <TopSourcesChart  data={chartData.bySource}  />
                <MonthlyTrendChart data={chartData.byMonth}  />
              </div>
              <CompanyChart data={chartData.byCompany} />
            </div>
          ) : null}
        </div>

        {/* ── Followed feed section ── */}
        <FollowedSection
          feeds={followedFeeds}
          follows={follows}
          loading={feedLoading || !followsLoaded}
          onUnfollow={toggleFollow}
          onFilterByCompany={handleFollowedFilter}
        />

        {/* ── Divider between followed section and main grid ── */}
        <div
          className="mb-8"
          style={{ borderTop: "1px solid rgba(31,224,31,0.07)" }}
        />

        {/* ── Main layout: vertical filters + article grid ── */}
        <div ref={mainGridRef} className="flex gap-8 items-start">

          {/* Vertical filter panel */}
          <div className="w-64 shrink-0 sticky top-6 space-y-2 fade-in">
            <div className="flex items-center gap-2 mb-4">
              <IconFilter size={13} color="#1fe01f" />
              <p className="text-xs font-syne font-bold text-slate-400 uppercase tracking-widest">Filters</p>
            </div>

            {/* Search */}
            <div
              className="flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200"
              style={{ background: "rgba(17,33,17,0.8)", border: "1px solid rgba(31,224,31,0.12)" }}
            >
              <IconSearch size={14} color="#475569" />
              <input
                type="text" placeholder="Search headlines…" value={search}
                onChange={e => setSearch(e.target.value)}
                className="flex-1 bg-transparent text-sm font-syne outline-none placeholder:text-slate-600"
                style={{ color: "#e2e8d0" }}
              />
              {search && (
                <button onClick={() => setSearch("")} className="text-slate-500 hover:text-white transition-colors">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            <FilterSelect value={sentiment} onChange={setSentiment} options={sentimentOptions}
              placeholder="All Sentiments"
              icon={<SentimentIcon sentiment={sentiment === "positive" ? "positive" : sentiment === "negative" ? "negative" : "neutral"} size={13} />}
            />
            <FilterSelect value={source} onChange={setSource} options={sourceOptions} placeholder="All Sources"
              icon={
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              }
            />
            <FilterSelect value={company} onChange={setCompany} options={companyOptions} placeholder="All Companies"
              icon={
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                  <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
                </svg>
              }
            />
            <FilterSelect value={sort} onChange={setSort} options={sortOptions} placeholder="Sort by"
              icon={<IconSort size={13} />}
            />

            {(sentiment !== "all" || source || company || search) && (
              <button
                onClick={() => { setSentiment("all"); setSource(""); setCompany(""); setSearch(""); }}
                className="w-full text-xs font-syne font-bold py-2 rounded-lg transition-all duration-150 mt-2"
                style={{ background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.2)", color: "#f87171" }}
              >
                Clear all filters
              </button>
            )}

            {/* Corpus stats */}
            {stats && (
              <div className="rounded-xl p-4 mt-4 space-y-3"
                style={{ background: "rgba(17,33,17,0.6)", border: "1px solid rgba(31,224,31,0.08)" }}>
                <p className="text-[10px] font-syne font-bold text-slate-500 uppercase tracking-widest">Corpus</p>
                {(["positive", "neutral", "negative"] as const).map(k => {
                  const count = stats[k];
                  const w = stats.total > 0 ? (count / stats.total) * 100 : 0;
                  return (
                    <button key={k} onClick={() => setSentiment(sentiment === k ? "all" : k)} className="w-full group">
                      <div className="flex justify-between mb-1">
                        <span className="text-[10px] font-syne capitalize flex items-center gap-1.5"
                          style={{ color: sentiment === k ? SENT[k].color : "#64748b" }}>
                          <SentimentIcon sentiment={k} size={9} />{k}
                        </span>
                        <span className="text-[10px] font-syne font-bold" style={{ color: SENT[k].color }}>
                          {count.toLocaleString()}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.05)" }}>
                        <div className="h-1.5 rounded-full transition-all duration-500"
                          style={{ width: `${w}%`, background: SENT[k].color, opacity: sentiment === k || sentiment === "all" ? 1 : 0.3 }} />
                      </div>
                    </button>
                  );
                })}
                <p className="text-[10px] text-slate-600 text-right font-syne pt-1">
                  {stats.total.toLocaleString()} total
                </p>
              </div>
            )}
          </div>

          {/* Articles column */}
          <div className="flex-1 min-w-0">
            {!loading && (
              <p className="text-xs text-slate-500 mb-5 font-syne fade-in">
                Showing {articles.length.toLocaleString()} of {totalCount.toLocaleString()} articles
                {sentiment !== "all" && ` · ${sentiment}`}
                {company && ` · ${company}`}
                {source  && ` · ${source}`}
              </p>
            )}

            {loading ? (
              <div className="grid md:grid-cols-2 gap-5">
                {Array(6).fill(0).map((_, i) => <div key={i} className="h-52 rounded-2xl skeleton" />)}
              </div>
            ) : articles.length === 0 ? (
              <div className="text-center py-20 rounded-2xl" style={{ border: "1px dashed rgba(31,224,31,0.15)" }}>
                <IconSearch size={28} color="rgba(31,224,31,0.2)" />
                <p className="font-syne font-bold text-white mt-4 mb-1">No articles found</p>
                <p className="text-slate-500 text-sm">
                  {totalCount === 0
                    ? "Run the Colab notebook and sync script to populate the database."
                    : "Try adjusting your filters."}
                </p>
              </div>
            ) : (
              <>
                <div className="grid md:grid-cols-2 gap-5">
                  {articles.map(a => (
                    <ArticleCard
                      key={a.id}
                      article={a}
                      onExplain={() => setSelected(a)}
                      follows={follows}
                      toggling={toggling}
                      onToggleFollow={toggleFollow}
                    />
                  ))}
                </div>
                {hasMore && (
                  <div className="text-center mt-8">
                    <button
                      onClick={loadMore} disabled={loadingMore}
                      className="font-syne font-bold text-sm px-8 py-3 rounded-xl transition-all duration-200 hover:brightness-110 disabled:opacity-50"
                      style={{ background: "rgba(31,224,31,0.08)", border: "1px solid rgba(31,224,31,0.22)", color: "#1fe01f" }}
                    >
                      {loadingMore ? "Loading…" : `Load More · ${(totalCount - articles.length).toLocaleString()} remaining`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {selectedArticle && <ExplainDrawer article={selectedArticle} onClose={() => setSelected(null)} />}

      <Footer />

      <style>{`
        @keyframes fadeIn  { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .fade-in           { animation: fadeIn 0.4s ease both; }
        @keyframes shimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }
        .skeleton {
          background: linear-gradient(90deg, rgba(31,224,31,0.04) 25%, rgba(31,224,31,0.08) 50%, rgba(31,224,31,0.04) 75%);
          background-size: 400px 100%;
          animation: shimmer 1.4s infinite;
        }
      `}</style>
    </>
  );
}