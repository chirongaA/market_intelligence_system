"use client";

/**
 * components/FollowedSection.tsx
 *
 * Renders a pinned "Your Feed" section at the top of the Sentiment page.
 * Shows up to 4 followed-company cards, each with:
 *   — Dominant-sentiment badge and unfollow button
 *   — Positive / neutral / negative distribution bar
 *   — Up to 3 latest article headlines with date and sentiment indicator
 *   — "View all" button that fires the parent's setCompanyFilter callback
 *
 * Empty state: a subtle prompt encouraging the user to follow companies via
 * the article card chips below.
 */

import { FollowedFeed, SENT, MAX_FOLLOWS, Article } from "@/types/sentiment";

// ─── Tiny icon primitives (no external icon lib) ──────────────────────────────

function IconBookmark({ size = 16, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
    </svg>
  );
}

function IconBookmarkFilled({ size = 16, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
    </svg>
  );
}

function IconX({ size = 12, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function IconArrowRight({ size = 11, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function IconTrendUp({ size = 10, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" />
    </svg>
  );
}

function IconTrendDown({ size = 10, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 17 13.5 8.5 8.5 13.5 2 7" /><polyline points="16 17 22 17 22 11" />
    </svg>
  );
}

function IconBalance({ size = 10, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="3" x2="12" y2="21" /><path d="M3 6l9-3 9 3" />
      <path d="M3 6c0 3.3 2.7 6 6 6s6-2.7 6-6" /><path d="M9 18c0 3.3 2.7 6 6 6s6-2.7 6-6" />
    </svg>
  );
}

function SentimentIcon({ s, size = 10 }: { s: "positive" | "neutral" | "negative"; size?: number }) {
  const color = SENT[s].color;
  if (s === "positive") return <IconTrendUp  size={size} color={color} />;
  if (s === "negative") return <IconTrendDown size={size} color={color} />;
  return <IconBalance size={size} color={color} />;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtShortDate(d: string | null) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-KE", { day: "numeric", month: "short" });
}

function pctBar(value: number) {
  return `${Math.round(value * 100)}%`;
}

// ─── Distribution bar ─────────────────────────────────────────────────────────

function DistBar({
  positive_pct,
  neutral_pct,
  negative_pct,
}: {
  positive_pct: number;
  neutral_pct:  number;
  negative_pct: number;
}) {
  return (
    <div className="space-y-1.5">
      {(["positive", "neutral", "negative"] as const).map(k => {
        const pct = k === "positive" ? positive_pct : k === "neutral" ? neutral_pct : negative_pct;
        return (
          <div key={k} className="flex items-center gap-2">
            <span className="w-14 text-[9px] font-syne capitalize flex items-center gap-1" style={{ color: SENT[k].color }}>
              <SentimentIcon s={k} size={8} />
              {k}
            </span>
            <div className="flex-1 h-1 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
              <div
                className="h-1 rounded-full transition-all duration-700"
                style={{ width: pctBar(pct), background: SENT[k].color }}
              />
            </div>
            <span className="text-[9px] font-syne w-7 text-right" style={{ color: "rgba(148,163,148,0.6)" }}>
              {Math.round(pct * 100)}%
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Single article headline row ──────────────────────────────────────────────

function ArticleRow({ article }: { article: Article }) {
  const s = article.sentiment;
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-start gap-2 group"
    >
      <span className="mt-0.5 shrink-0" style={{ color: SENT[s].color }}>
        <SentimentIcon s={s} size={9} />
      </span>
      <span className="flex-1 min-w-0">
        <span
          className="text-[11px] font-syne leading-snug line-clamp-2 transition-colors duration-150"
          style={{ color: "#94a3b8" }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = "#e2e8d0"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = "#94a3b8"; }}
        >
          {article.title}
        </span>
        {article.article_date && (
          <span className="block text-[9px] font-syne mt-0.5" style={{ color: "rgba(148,163,148,0.4)" }}>
            {article.source && `${article.source} · `}{fmtShortDate(article.article_date)}
          </span>
        )}
      </span>
    </a>
  );
}

// ─── Company card ─────────────────────────────────────────────────────────────

function CompanyCard({
  feed,
  onUnfollow,
  onFilter,
}: {
  feed:       FollowedFeed;
  onUnfollow: (company: string) => void;
  onFilter:   (company: string) => void;
}) {
  const dom = feed.dominant_sentiment;
  const s   = SENT[dom];

  return (
    <div
      className="rounded-2xl flex flex-col"
      style={{
        background: "rgba(14,26,14,0.9)",
        border:     `1px solid ${s.border}`,
        boxShadow:  `0 2px 16px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.03)`,
        minWidth:   0,
      }}
    >
      {/* ── Card header ── */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-3"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {/* Dominant sentiment badge */}
          <span
            className="shrink-0 flex items-center gap-1 text-[9px] font-syne font-bold px-2 py-0.5 rounded-full"
            style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.color }}
          >
            <SentimentIcon s={dom} size={8} />
            {dom.charAt(0).toUpperCase() + dom.slice(1)}
          </span>
          <span
            className="text-white text-xs font-syne font-bold truncate"
            title={feed.company}
          >
            {feed.company}
          </span>
        </div>
        <button
          onClick={() => onUnfollow(feed.company)}
          title={`Unfollow ${feed.company}`}
          className="shrink-0 flex items-center justify-center w-6 h-6 rounded-lg transition-all duration-150"
          style={{ color: "#475569" }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(248,113,113,0.12)";
            (e.currentTarget as HTMLButtonElement).style.color      = "#f87171";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "transparent";
            (e.currentTarget as HTMLButtonElement).style.color      = "#475569";
          }}
        >
          <IconX size={11} color="currentColor" />
        </button>
      </div>

      {/* ── Distribution bar ── */}
      <div className="px-4 pt-3 pb-2.5">
        <p className="text-[9px] font-syne text-slate-600 uppercase tracking-widest mb-2">Sentiment split</p>
        <DistBar
          positive_pct={feed.positive_pct}
          neutral_pct={feed.neutral_pct}
          negative_pct={feed.negative_pct}
        />
      </div>

      {/* ── Article headlines ── */}
      <div
        className="px-4 pt-2 pb-3 flex-1 space-y-2.5"
        style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}
      >
        <p className="text-[9px] font-syne text-slate-600 uppercase tracking-widest mb-2">Latest</p>
        {feed.articles.length === 0 ? (
          <p className="text-[11px] text-slate-600 font-syne">No articles yet.</p>
        ) : (
          feed.articles.map(a => <ArticleRow key={a.id} article={a} />)
        )}
      </div>

      {/* ── View-all button ── */}
      <div className="px-4 pb-4">
        <button
          onClick={() => onFilter(feed.company)}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-syne font-bold transition-all duration-150"
          style={{
            background: "rgba(31,224,31,0.06)",
            border:     "1px solid rgba(31,224,31,0.14)",
            color:      "#94c694",
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(31,224,31,0.12)";
            (e.currentTarget as HTMLButtonElement).style.color      = "#1fe01f";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(31,224,31,0.06)";
            (e.currentTarget as HTMLButtonElement).style.color      = "#94c694";
          }}
        >
          All {feed.company} news
          <IconArrowRight size={10} color="currentColor" />
        </button>
      </div>
    </div>
  );
}

// ─── Skeleton card ────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div
      className="rounded-2xl h-72 skeleton"
      style={{ border: "1px solid rgba(31,224,31,0.07)" }}
    />
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div
      className="rounded-2xl flex flex-col items-center justify-center gap-3 py-10 px-8 text-center"
      style={{
        background: "rgba(14,26,14,0.5)",
        border:     "1px dashed rgba(31,224,31,0.12)",
      }}
    >
      <span style={{ color: "rgba(31,224,31,0.25)" }}>
        <IconBookmark size={28} />
      </span>
      <div>
        <p className="font-syne font-bold text-white text-sm mb-1">
          No companies followed yet
        </p>
        <p className="text-slate-500 text-xs font-syne max-w-xs leading-relaxed">
          Click the{" "}
          <span
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded align-middle"
            style={{ background: "rgba(31,224,31,0.08)", border: "1px solid rgba(31,224,31,0.2)", color: "#94c694" }}
          >
            <IconBookmark size={9} color="#94c694" />
            Follow
          </span>{" "}
          button on any company chip in the articles below.
          You can follow up to {MAX_FOLLOWS} companies.
        </p>
      </div>
    </div>
  );
}

// ─── Public component ─────────────────────────────────────────────────────────

export interface FollowedSectionProps {
  feeds:     FollowedFeed[];
  follows:   string[];
  loading:   boolean;
  onUnfollow:       (company: string) => void;
  onFilterByCompany:(company: string) => void;
}

export default function FollowedSection({
  feeds,
  follows,
  loading,
  onUnfollow,
  onFilterByCompany,
}: FollowedSectionProps) {
  return (
    <section className="mb-10 fade-in">
      {/* Section header */}
      <div className="flex items-center gap-3 mb-5">
        <span style={{ color: "#1fe01f" }}>
          <IconBookmarkFilled size={14} />
        </span>
        <h2 className="font-syne font-extrabold text-white text-xl uppercase tracking-widest">
          Your Feed
        </h2>
        <span
          className="text-[10px] font-syne font-bold px-2 py-0.5 rounded-full"
          style={{
            background: follows.length > 0 ? "rgba(31,224,31,0.1)" : "rgba(255,255,255,0.05)",
            border:     follows.length > 0 ? "1px solid rgba(31,224,31,0.22)" : "1px solid rgba(255,255,255,0.08)",
            color:      follows.length > 0 ? "#1fe01f"                        : "#475569",
          }}
        >
          {follows.length} / {MAX_FOLLOWS}
        </span>
        {follows.length === MAX_FOLLOWS && (
          <span className="text-sm font-syne text-slate-500 ml-1">Max reached</span>
        )}
      </div>

      {/* Cards grid — responsive: 1 col on mobile, up to 4 on wide screens */}
      {loading ? (
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}
        >
          {Array(follows.length || 2).fill(0).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : follows.length === 0 ? (
        <EmptyState />
      ) : (
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))" }}
        >
          {feeds.map(feed => (
            <CompanyCard
              key={feed.company}
              feed={feed}
              onUnfollow={onUnfollow}
              onFilter={onFilterByCompany}
            />
          ))}
        </div>
      )}
    </section>
  );
}