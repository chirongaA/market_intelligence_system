"use client";

/**
 * app/bonds/page.tsx
 *
 * Three-section bonds page:
 * Market  — live rates, bonds on offer, recent auctions, yield curve snapshot
 * Basics  — interactive educational cards
 * Analyze — PDF upload + enriched LLM analysis + report download
 */

import { useEffect, useRef, useState, useMemo } from "react";
import Navbar          from "@/components/Navbar";
import Footer          from "@/components/Footer";
import BondCalculator  from "@/components/BondCalculator";
import { useUser }     from "@clerk/nextjs";
import { supabasePublic } from "@/lib/supabase-public";
import Image from "next/image";

const Icons = {
  Chart: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 20V10M12 20V4M6 20v-6"/></svg>,
  Book: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>,
  FileText: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  Calculator: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>,
  TrendingUp: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>,
  TrendingDown: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>,
  Scale: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/></svg>,
  Building: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/></svg>,
  Refresh: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>,
  AlertCircle: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>,
  AlertTriangle: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  Info: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="16" y2="12"/><line x1="12" x2="12.01" y1="8" y2="8"/></svg>,
  CheckCircle: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
  Bell: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>,
  ChevronDown: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m6 9 6 6 6-6"/></svg>,
  Star: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  Dot: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" {...p}><circle cx="12" cy="12" r="6"/></svg>,
  Upload: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>,
  Download: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
};

interface MarketRate    { name: string; rate_percent: number; reference_date: string }
interface BondOnOffer  {
  bond_name: string; bond_type: string; tenor_to_maturity: number;
  coupon_rate: number; amount_offered_kshs_m: number;
  sale_open: string; sale_close: string; value_date: string;
  minimum_bid: number; withholding_tax: number; notes: string | null;
}
interface RecentAuction {
  bond_name: string; auction_date: string; auction_type: string;
  amount_offered_kshs_m: number | null; bids_received_kshs_m: number | null;
  amount_accepted_kshs_m: number | null; performance_rate: number | null;
  bid_to_cover: number | null; weighted_avg_rate: number | null;
  coupon_rate: number | null; price_per_100: number | null; tenor_to_maturity: number | null;
}
interface BondResult {
  doc_type:    "PROSPECTUS" | "RESULTS" | "UNKNOWN";
  bond_name?:  string;
  bond_type?:  "FXD" | "IFB" | "SDB" | "UNKNOWN";
  summary?:    string;
  positives?:  string[];
  negatives?:  string[];
  market_sentiment?:    "POSITIVE" | "NEUTRAL" | "NEGATIVE";
  sentiment_explanation?: string;
  verdict?:             "BUY_NON_COMPETITIVE" | "BUY_COMPETITIVE" | "MONITOR" | "PASS";
  verdict_reasoning?:   string;
  benchmark_comparison?: {
    net_yield_pct: number; tbill_364d_pct: number; inflation_pct: number;
    spread_over_tbill_bps: number; real_return_pct: number; vs_money_market_bps: number;
  };
  metrics?: {
    coupon_rate?: number; tenor?: number; tenor_to_maturity?: number;
    withholding_tax?: number; is_tax_exempt?: boolean; minimum_bid?: number;
    issue_date?: string; maturity_date?: string; value_date?: string;
    amount_offered_kshs_m?: number;
  };
  cash_flows?: {
    gross_annual?: number; semi_annual_gross?: number; tax_deduction?: number;
    net_semi_annual?: number; net_annual?: number;
    effective_yield_after_tax?: number; ytm_approximate?: number;
  };
  auction_metrics?: {
    amount_offered_kshs_m?: number; bids_received_kshs_m?: number; amount_accepted_kshs_m?: number;
    competitive_bids_kshs_m?: number; non_competitive_bids_kshs_m?: number;
    weighted_avg_rate?: number; weighted_avg_accepted_rate?: number;
    price_per_100?: number; bid_to_cover?: number; performance_rate?: number;
  };
  bonds?: Array<{
    bond_name: string;
    auction_metrics: BondResult["auction_metrics"];
  }>;
}

// helper functions 
function fmtKes(n?: number) {
  if (n == null || !isFinite(n)) return "—";
  return `KES ${Number(n).toLocaleString("en-KE", { minimumFractionDigits: 2 })}`;
}
function fmtBn(kshs_m?: number | null) {
  if (kshs_m == null) return "—";
  return kshs_m >= 1000
    ? `KES ${(kshs_m / 1000).toFixed(1)}B`
    : `KES ${kshs_m.toFixed(0)}M`;
}
function fmtPct(n?: number | null, dec = 2) {
  if (n == null) return "—";
  return `${Number(n).toFixed(dec)}%`;
}

const SENTIMENT_STYLES = {
  POSITIVE: { bg:"rgba(31,224,31,0.08)",  border:"rgba(31,224,31,0.25)",  color:"#1fe01f", icon: <Icons.TrendingUp className="w-5 h-5" /> },
  NEUTRAL:  { bg:"rgba(251,191,36,0.08)", border:"rgba(251,191,36,0.25)", color:"#fbbf24", icon: <Icons.Scale className="w-5 h-5" /> },
  NEGATIVE: { bg:"rgba(248,113,113,0.08)",border:"rgba(248,113,113,0.25)",color:"#f87171", icon: <Icons.TrendingDown className="w-5 h-5" /> },
};

const VERDICT_CONFIG = {
  BUY_NON_COMPETITIVE: { label:"BUY (Non-Competitive)",  color:"#1fe01f",  bg:"rgba(31,224,31,0.1)",  border:"rgba(31,224,31,0.3)" },
  BUY_COMPETITIVE:     { label:"BUY (Competitive Bid)",   color:"#34d399",  bg:"rgba(52,211,153,0.1)", border:"rgba(52,211,153,0.3)" },
  MONITOR:             { label:"MONITOR",                  color:"#fbbf24",  bg:"rgba(251,191,36,0.1)", border:"rgba(251,191,36,0.3)" },
  PASS:                { label:"PASS",                     color:"#f87171",  bg:"rgba(248,113,113,0.1)",border:"rgba(248,113,113,0.3)" },
};

function MetricCard({ label, value, color, sub }: { label: string; value: string; color?: string; sub?: string }) {
  return (
    <div className="metric-card p-4">
      <p className="text-slate-500 text-xs font-syne uppercase tracking-wider mb-1">{label}</p>
      <p className={`font-syne font-extrabold text-xl ${color ?? "text-white"}`}>{value}</p>
      {sub && <p className="text-slate-600 text-[10px] mt-0.5">{sub}</p>}
    </div>
  );
}

function BenchmarkCard({ bc, docType }: { bc: NonNullable<BondResult["benchmark_comparison"]>; docType: string; }) {
  const rows = [
    { label: "This bond (net yield)",  value: fmtPct(bc.net_yield_pct),      color: "#1fe01f" },
    { label: "364-day T-bill",         value: fmtPct(bc.tbill_364d_pct),      color: "#94a3b8" },
    { label: "Headline inflation",     value: fmtPct(bc.inflation_pct),        color: "#f59e0b" },
    { label: "Real return (est.)",     value: fmtPct(bc.real_return_pct),      color: bc.real_return_pct > 0 ? "#34d399" : "#f87171" },
  ];
  const spreadPositive = bc.spread_over_tbill_bps >= 0;
  return (
    <div className="result-section p-5">
      <p className="text-xs font-syne font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
        <Icons.Chart className="w-4 h-4 text-slate-400" />
        Rate Benchmarks
      </p>
      <div className="space-y-2 mb-4">
        {rows.map(r => (
          <div key={r.label} className="flex justify-between items-center py-1.5 border-b border-white/4 last:border-0">
            <span className="text-xs text-slate-400">{r.label}</span>
            <span className="font-syne font-bold text-sm" style={{ color: r.color }}>{r.value}</span>
          </div>
        ))}
      </div>
      <div
        className="rounded-lg p-3 text-xs flex items-start gap-2"
        style={{
          background: spreadPositive ? "rgba(31,224,31,0.06)" : "rgba(248,113,113,0.06)",
          border:     spreadPositive ? "1px solid rgba(31,224,31,0.2)" : "1px solid rgba(248,113,113,0.2)",
        }}
      >
        <Icons.AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: spreadPositive ? "#1fe01f" : "#f87171" }} />
        <div>
          <span style={{ color: spreadPositive ? "#1fe01f" : "#f87171" }}>
            {spreadPositive ? "+" : ""}{bc.spread_over_tbill_bps} bps
          </span>
          <span className="text-slate-400">
            {" "}{spreadPositive ? "above" : "below"} 1-year T-bill.
            {" "}vs money market: {bc.vs_money_market_bps >= 0 ? "+" : ""}{bc.vs_money_market_bps} bps.
          </span>
        </div>
      </div>
    </div>
  );
}


// Section 1: Today in the markets

function MarketSection() {
  const [rates,      setRates]     = useState<MarketRate[]>([]);
  const [onOffer,    setOnOffer]   = useState<BondOnOffer[]>([]);
  const [auctions,   setAuctions]  = useState<RecentAuction[]>([]);
  const [loading,    setLoading]   = useState(true);
  const [subTab,     setSubTab]    = useState<"offer"|"recent"|"rates">("offer");

  useEffect(() => {
    Promise.all([
      supabasePublic.from("market_rates").select("*").order("reference_date", { ascending: false }),
      supabasePublic.from("bonds_on_offer").select("*").eq("is_active", true),
      supabasePublic.from("bonds_recently_auctioned").select("*").order("auction_date", { ascending: false }).limit(6),
    ]).then(([r, o, a]) => {
      if (r.data) { const seen = new Set<string>(); setRates((r.data as MarketRate[]).filter(x => { if (seen.has(x.name)) return false; seen.add(x.name); return true; })); }
      if (o.data) setOnOffer(o.data as BondOnOffer[]);
      if (a.data) setAuctions(a.data as RecentAuction[]);
      setLoading(false);
    });
  }, []);

  const rateMap = useMemo(() => {
    const m: Record<string, number> = {};
    rates.forEach(r => { m[r.name] = r.rate_percent; });
    return m;
  }, [rates]);

  const KEY_RATES = [
    { name:"Central Bank Rate",  key:"Central Bank Rate",  color:"text-[#1fe01f]",  label:"CBR"},
    { name:"364-Day T-Bill",     key:"364-Day T-Bill",     color:"text-[#60a5fa]",  label:"364d T-Bill" },
    { name:"Inflation Rate",     key:"Inflation Rate",     color:"text-yellow-400", label:"Inflation" },
    { name:"91-Day T-Bill",      key:"91-Day T-Bill",      color:"text-slate-300",  label:"91d T-Bill" },
  ];

  return (
    <div className="space-y-8">
      {/* Key rates strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {KEY_RATES.map(kr => (
          <div key={kr.key} className="metric-card p-4 text-center">
            <p className="text-slate-500 text-xs font-syne mb-1">{kr.label}</p>
            <p className={`font-syne font-extrabold text-2xl ${kr.color}`}>
              {loading ? "…" : `${rateMap[kr.key]?.toFixed(2) ?? "—"}%`}
            </p>
          </div>
        ))}
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-1 p-1 rounded-xl max-w-md" style={{ background:"rgba(31,224,31,0.05)", border:"1px solid rgba(31,224,31,0.1)" }}>
        {([["offer","On Offer Now"],["recent","Recently Auctioned"],["rates","All Rates"]] as const).map(([t,label]) => (
          <button key={t} onClick={() => setSubTab(t)}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-syne font-bold transition-all ${subTab===t?"bg-[#1fe01f] text-[#112111]":"text-slate-400 hover:text-white"}`}>
            {label}
          </button>
        ))}
      </div>

      {/* On Offer Now */}
      {subTab === "offer" && (
        loading ? (
          <div className="grid md:grid-cols-2 gap-4">
            {[1,2].map(i => <div key={i} className="h-48 rounded-2xl bg-white/4 animate-pulse" />)}
          </div>
        ) : onOffer.length === 0 ? (
          <div className="rounded-2xl border border-[rgba(31,224,31,0.08)] bg-[rgba(17,33,17,0.4)] p-12 text-center flex flex-col items-center">
            <Icons.Bell className="w-10 h-10 text-[#1fe01f]/50 mb-3" />
            <p className="font-syne font-bold text-white mb-1">No bonds currently on offer</p>
            <p className="text-slate-500 text-sm max-w-md">CBK typically opens new auctions every two weeks. Check back soon, or upload a prospectus below to analyze an upcoming issue.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {onOffer.map(b => {
              const netYield = b.withholding_tax === 0
                ? b.coupon_rate
                : b.coupon_rate * (1 - b.withholding_tax / 100);
              return (
                <div key={b.bond_name} className="relative rounded-2xl border border-[rgba(31,224,31,0.15)] bg-[rgba(17,33,17,0.6)] p-6 overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 opacity-5" style={{ background:"radial-gradient(circle, #1fe01f, transparent)" }} />
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="font-syne font-extrabold text-xl text-white">{b.bond_name}</p>
                      <p className="text-slate-500 text-xs mt-0.5">{b.notes ?? `${b.bond_type} Bond`}</p>
                    </div>
                    <span className="text-[10px] font-syne font-bold px-2 py-1 rounded-full bg-[#1fe01f]/15 text-[#1fe01f] border border-[#1fe01f]/30">
                      ON OFFER
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div><p className="text-slate-500 text-[10px]">COUPON</p><p className="font-syne font-bold text-white">{fmtPct(b.coupon_rate)}</p></div>
                    <div><p className="text-slate-500 text-[10px]">NET YIELD</p><p className="font-syne font-bold text-[#1fe01f]">{fmtPct(netYield)}</p></div>
                    <div><p className="text-slate-500 text-[10px]">TENOR LEFT</p><p className="font-syne font-bold text-white">{b.tenor_to_maturity} yrs</p></div>
                    <div><p className="text-slate-500 text-[10px]">AMOUNT</p><p className="font-syne font-bold text-white">{fmtBn(b.amount_offered_kshs_m)}</p></div>
                    <div><p className="text-slate-500 text-[10px]">WHT</p><p className="font-syne font-bold text-yellow-400">{b.withholding_tax}%</p></div>
                    <div><p className="text-slate-500 text-[10px]">MIN BID</p><p className="font-syne font-bold text-white">KES {b.minimum_bid.toLocaleString()}</p></div>
                  </div>
                  <div className="text-xs text-slate-500 border-t border-white/5 pt-3">
                    <span>Sale: {b.sale_open} – {b.sale_close}</span>
                    <span className="mx-2">·</span>
                    <span>Value date: {b.value_date}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Recently Auctioned */}
      {subTab === "recent" && (
        loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 rounded-xl bg-white/4 animate-pulse" />)}</div>
        ) : auctions.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-10">No recent auction data available yet.</p>
        ) : (
          <div className="space-y-3">
            {auctions.map((a, i) => {
              const btc     = a.bid_to_cover ?? 0;
              const perf    = a.performance_rate ?? 0;
              const demand  = btc >= 2 ? { label:"Strong",   color:"#1fe01f" } : btc >= 1 ? { label:"Adequate", color:"#fbbf24" } : { label:"Weak", color:"#f87171" };
              return (
                <div key={i} className="rounded-xl border border-[rgba(31,224,31,0.08)] bg-[rgba(17,33,17,0.5)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-syne font-bold text-white">{a.bond_name}</p>
                      <p className="text-slate-500 text-xs">{a.auction_date} · {a.auction_type}</p>
                    </div>
                    <div className="flex gap-4 flex-wrap">
                      <div className="text-center">
                        <p className="text-slate-500 text-[10px]">RATE</p>
                        <p className="font-syne font-bold text-[#1fe01f]">{fmtPct(a.weighted_avg_rate, 4)}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-slate-500 text-[10px]">PERFORMANCE</p>
                        <p className="font-syne font-bold text-white">{fmtPct(a.performance_rate, 1)}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-slate-500 text-[10px]">BTC</p>
                        <p className="font-syne font-bold" style={{ color: demand.color }}>{btc.toFixed(2)}×</p>
                      </div>
                      <span className="text-xs font-syne font-bold px-2.5 py-1 rounded-full self-center"
                        style={{ background:`${demand.color}15`, color:demand.color, border:`1px solid ${demand.color}30` }}>
                        {demand.label}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* All rates table */}
      {subTab === "rates" && (
        <div className="overflow-x-auto rounded-2xl border border-[rgba(31,224,31,0.1)] bg-[rgba(17,33,17,0.5)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[rgba(31,224,31,0.08)]">
                <th className="text-left px-5 py-3 text-xs font-syne text-slate-500 uppercase">Rate</th>
                <th className="text-right px-5 py-3 text-xs font-syne text-slate-500 uppercase">Value</th>
                <th className="text-right px-5 py-3 text-xs font-syne text-slate-500 uppercase">As of</th>
              </tr>
            </thead>
            <tbody>
              {rates.map(r => (
                <tr key={r.name} className="border-b border-white/4 hover:bg-white/2 transition-colors">
                  <td className="px-5 py-3 text-slate-300 font-syne">{r.name}</td>
                  <td className="px-5 py-3 text-right font-syne font-bold text-[#1fe01f]">{fmtPct(r.rate_percent, 2)}</td>
                  <td className="px-5 py-3 text-right text-slate-500 text-xs">{r.reference_date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Yield curve note */}
      <div className="rounded-2xl border border-[rgba(31,224,31,0.08)] bg-[rgba(17,33,17,0.35)] p-5">
        <p className="font-syne font-bold text-white text-sm mb-2 flex items-center gap-2">
          <Icons.TrendingUp className="w-4 h-4 text-[#1fe01f]" /> 
          Yield Curve Context (May 2026)
        </p>
        <p className="text-slate-400 text-m leading-relaxed">
          Kenya's yield curve is currently slightly upward-sloping and normalising after a period of elevated rates.
          Short-end (91-day T-bill ~8.4%) to long-end (15-year bond ~12.3%) spread of ~390 bps (basis points).
          CBK's 10-year bond yields have declined from 13.6% in January 2025 to ~12.5% in May 2026, driven by
          improved macroeconomic conditions and government front-loading of domestic borrowing.
          Analysts recommend shifting towards long-tenor bonds to lock in current rates before further normalisation.
        </p>
        <div className="mt-4 border-t border-white/10 pt-4 relative w-full aspect-[2/1]">
          <Image 
            src="/assets/yield_curve.jpg" 
            alt="CBK May 2026 Yield Curve" 
            fill
            style={{ objectFit: 'contain' }}
            className="rounded-lg shadow-xl"
          />
        </div>
        <p className="text-slate-600 text-s mt-2">
          Source: CBK Weekly Bulletin, NSE — week ending 22 May 2026.
        </p>
      </div>
    </div>
  );
}

// Section 2: Bond Basics

function BasicsSection() {
  const [open, setOpen] = useState<number | null>(0);

  const cards = [
    {
      icon: <Icons.Building className="w-6 h-6 text-[#1fe01f]" />,
      title: "FXD vs IFB: The Tax Advantage",
      content: (
        <div className="space-y-4 text-sm text-slate-300">
          <p>There are two main bond types available to retail investors in Kenya:</p>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl p-4" style={{ background:"rgba(31,224,31,0.05)", border:"1px solid rgba(31,224,31,0.15)" }}>
              <p className="font-syne font-bold text-[#1fe01f] mb-2 text-2xl flex items-center gap-2"><Icons.Dot className="w-4 h-4" /> FXD — Fixed Coupon</p>
              <ul className="space-y-1.5 text-sm">
                <li>• Standard government bond, named FXD1/... or FXD3/...</li>
                <li>• <strong className="text-white">15% withholding tax</strong> deducted from interest</li>
                <li>• A 13% coupon earns you 13% × (1 − 0.15) = <strong className="text-white">11.05% net</strong></li>
                <li>• Usually higher gross coupon than IFB</li>
              </ul>
            </div>
            <div className="rounded-xl p-4" style={{ background:"rgba(96,165,250,0.05)", border:"1px solid rgba(96,165,250,0.15)" }}>
              <p className="font-syne font-bold text-[#60a5fa] mb-2 text-2xl flex items-center gap-2"><Icons.Dot className="w-4 h-4" /> IFB — Infrastructure</p>
              <ul className="space-y-1.5 text-sm">
                <li>• Funds roads, hospitals, infrastructure projects</li>
                <li>• <strong className="text-white">0% withholding tax</strong> — fully exempt</li>
                <li>• A 12% coupon earns you the full <strong className="text-white">12% net</strong></li>
                <li>• Typically issued with lower gross coupon because of the tax benefit</li>
              </ul>
            </div>
          </div>
          <div className="rounded-lg p-3 text-xl bg-yellow-500/5 border border-yellow-500/20 flex items-start gap-2">
            <Icons.AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
            <p>
              <strong className="text-white">Important:</strong> Always compare <em>net yields</em>, not gross coupons. An IFB at 12% can beat an FXD at 13.5% on a net basis, depending on your tax position. Infrastructure bonds are not automatically "better". They're better on a net yield basis only if the market hasn't fully priced in the tax exemption.
            </p>
          </div>
        </div>
      )
    },
    {
      icon: <Icons.Refresh className="w-6 h-6 text-[#60a5fa]" />,
      title: "Bond Life Cycle: New, Re-opening, Switch, Tap Sale",
      content: (
        <div className="space-y-3 text-sm">
          {[
            { type:"New Issue",    color:"#1fe01f", desc:"A brand-new bond with a freshly set coupon rate. The CBK invites bids for the first time. All successful bidders pay the same auction-determined rate." },
            { type:"Re-opening",  color:"#60a5fa", desc:"The same bond is offered again later. The coupon rate stays the same (set at original issue), but the price adjusts to reflect current market rates. You may pay above or below KES 100 per face value." },
            { type:"Switch Auction", color:"#f59e0b", desc:"Investors swap a bond nearing maturity (Source Bond) for a longer-dated one (Destination Bond). The CBK uses this to extend its debt repayment profile — it's purely between existing bond holders, not open to new cash investors." },
            { type:"Tap Sale",    color:"#a78bfa", desc:"The CBK sells additional units of an existing bond at the prevailing secondary market price, without a competitive auction. Less common — used when the government needs to quickly absorb excess market liquidity." },
          ].map(item => (
            <div key={item.type} className="flex gap-3 p-3 rounded-lg bg-white/3 border border-white/6">
              <span className="w-32 shrink-0 font-syne font-bold text-sm pt-0.5 flex items-center gap-1.5" style={{ color: item.color }}>
                <Icons.Dot className="w-4 h-4" /> {item.type}
              </span>
              <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      )
    },
    {
      icon: <Icons.TrendingDown className="w-6 h-6 text-[#f59e0b]" />,
      title: "CBR, Inflation & Why They Affect Your Bond",
      content: (
        <div className="space-y-4 text-xl text-slate-300">
          <div className="grid md:grid-cols-3 gap-3">
            {[
              { term:"CBR (8.75%)", color:"#1fe01f", desc:"The Central Bank Rate is the floor price for money in Kenya. When CBR falls, new bonds are issued at lower rates — making your existing high-yield bond more valuable. When CBR rises, the opposite happens." },
              { term:"Inflation (5.59%)", color:"#f59e0b", desc:"The rate at which the cost of living increases. Your bond's real return = net yield − inflation. A bond paying 11% net with 5.6% inflation gives you a real gain of ~5.4% in purchasing power." },
              { term:"T-bill (8.56%)", color:"#60a5fa", desc:"The 364-day T-bill rate is your benchmark. If a 10-year bond yields only 9% net, you'd be locking up money for a decade for just 44 bps(base points) -0.44%- above a liquid 1-year instrument." },
            ].map(item => (
              <div key={item.term} className="rounded-xl p-4 bg-white/3 border border-white/6">
                <p className="font-syne font-bold text-sm mb-2" style={{ color: item.color }}>{item.term}</p>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
          <div className="rounded-lg p-4 bg-[rgba(31,224,31,0.05)] border border-[rgba(31,224,31,0.15)] text-xl space-y-1">
            <p className="font-syne font-bold text-white flex items-center gap-2"><Icons.Info className="w-4 h-4 text-[#1fe01f]" /> Current rate environment (May 2026):</p>
            <p>Analysts recommend <strong className="text-[#1fe01f]">locking in long-tenor bonds now</strong>. Rates are expected to normalise downward as the government shifts borrowing to external markets. If you buy a 15-year bond today at 11% net and rates fall to 9%, your bond becomes more valuable in the secondary market.</p>
          </div>
        </div>
      )
    },
    {
      icon: <Icons.Book className="w-6 h-6 text-[#a78bfa]" />,
      title: "The Core 6: Essential Bond Metrics Explained",
      content: (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 text-xl text-slate-300">
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="font-syne font-bold text-white mb-1">Coupon Rate</p>
            <p className="text-sm text-slate-400">The fixed annual interest the CBK pays you. 12% on KES 100K = KES 12,000 yearly (before tax).</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="font-syne font-bold text-white mb-1">Net Yield After Tax</p>
            <p className="text-sm text-slate-400">Your actual return after the KRA takes its cut. Always use this number when comparing against T-bills or money markets.</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="font-syne font-bold text-white mb-1">Withholding Tax</p>
            <p className="text-sm text-slate-400">Standard FXD bonds face a tax deduction at source. Infrastructure (IFB) bonds are 0% (tax-free).</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="font-syne font-bold text-white mb-1">Bid-to-Cover Ratio</p>
            <p className="text-sm text-slate-400">Total bids divided by amount offered. A ratio above 1.5 means fairly high demand; below 1.0 means investors are avoiding it.</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="font-syne font-bold text-white mb-1">Tenor (Time to Maturity)</p>
            <p className="text-sm text-slate-400">The lifespan of the bond. A 15-year tenor locks in your principal for 15 years, though you receive interest payouts every 6 months.</p>
          </div>
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="font-syne font-bold text-white mb-1">Amount Offered / Liquidity</p>
            <p className="text-sm text-slate-400">The total target the CBK intends to raise. Larger bond issues generally offer better secondary market liquidity if you need to sell your bond early.</p>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-3">
      {cards.map((card, i) => (
        <div key={i} className="rounded-2xl border border-[rgba(31,224,31,0.1)] bg-[rgba(17,33,17,0.5)] overflow-hidden">
          <button
            className="w-full flex items-center justify-between p-5 text-left hover:bg-white/5 transition-colors"
            onClick={() => setOpen(open === i ? null : i)}
          >
            <div className="flex items-center gap-4">
              {card.icon}
              <p className="font-syne font-bold text-white">{card.title}</p>
            </div>
            <Icons.ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${open === i ? "rotate-180" : ""}`} />
          </button>
          {open === i && (
            <div className="px-5 pb-5 border-t border-[rgba(31,224,31,0.08)] pt-4">
              {card.content}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Section 3: Document Analysis

function AnalyzeSection() {
  const { isSignedIn } = useUser();
  const [file,       setFile]      = useState<File | null>(null);
  const [analyzing,  setAnalyzing] = useState(false);
  const [result,     setResult]    = useState<BondResult | null>(null);
  const [error,      setError]     = useState("");
  const [dragOver,   setDragOver]  = useState(false);
  const [subTab,     setSubTab]    = useState<"upload"|"calculator">("upload");
  const gaugeRef    = useRef<HTMLDivElement>(null);
  const gaugeValRef = useRef<HTMLParagraphElement>(null);

  function handleFile(f: File) { if (f.type === "application/pdf") setFile(f); }

  useEffect(() => {
    if (result?.doc_type === "RESULTS" && result.auction_metrics?.bid_to_cover) {
      const btc = result.auction_metrics.bid_to_cover;
      const deg = Math.min((btc / 4) * 180, 180) - 90;
      setTimeout(() => {
        if (gaugeRef.current)    gaugeRef.current.style.transform = `translateX(-50%) rotate(${deg}deg)`;
        if (gaugeValRef.current) gaugeValRef.current.textContent  = btc.toFixed(2) + "×";
      }, 300);
    }
  }, [result]);

  async function analyzeBond() {
    if (!file) return;
    setError(""); setResult(null); setAnalyzing(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const resp = await fetch("/api/bonds/analyze", { method:"POST", body:fd });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      setResult(data);
    } catch (e: unknown) {
      setError((e as Error).message || "Analysis failed. Please try again.");
    }
    setAnalyzing(false);
  }

  // PDF report download 
  function downloadReport() {
    if (!result) return;
    const v = result.verdict ? VERDICT_CONFIG[result.verdict] : null;
    const bc = result.benchmark_comparison;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<title>EcoBuzz Bond Analysis — ${result.bond_name ?? "Unknown"}</title>
<style>
  body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 32px; color: #111; }
  h1 { font-size: 22px; border-bottom: 2px solid #1fe01f; padding-bottom: 8px; }
  h2 { font-size: 14px; color: #444; text-transform: uppercase; letter-spacing: 0.05em; margin: 24px 0 8px; }
  .badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 12px 0; }
  .card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; }
  .card p:first-child { font-size: 10px; color: #6b7280; text-transform: uppercase; margin: 0 0 4px; }
  .card p:last-child { font-size: 18px; font-weight: bold; margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 8px; border-bottom: 1px solid #f3f4f6; font-size: 13px; }
  td:last-child { text-align: right; font-weight: bold; }
  .verdict { border: 2px solid #1fe01f; border-radius: 8px; padding: 16px; margin: 16px 0; }
  .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; }
  @media print { body { padding: 0; } }
</style></head><body>
<h1>Bond Analysis Report</h1>
<p><strong>${result.bond_name ?? "Unknown Bond"}</strong>
  · <span class="badge" style="background:#dbeafe;color:#1d4ed8">${result.bond_type ?? result.doc_type}</span>
  · <span class="badge" style="background:#f0fdf4;color:#15803d">${result.doc_type}</span>
</p>
${result.summary ? `<h2>Summary</h2><p>${result.summary}</p>` : ""}
${result.metrics ? `<h2>Bond Metrics</h2><div class="grid">
  <div class="card"><p>Coupon Rate</p><p>${result.metrics.coupon_rate ?? "—"}%</p></div>
  <div class="card"><p>Net Yield</p><p>${result.cash_flows?.effective_yield_after_tax ?? "—"}%</p></div>
  <div class="card"><p>Tenor to Maturity</p><p>${result.metrics.tenor_to_maturity ?? "—"} yrs</p></div>
  <div class="card"><p>Withholding Tax</p><p>${result.metrics.is_tax_exempt ? "0% (IFB — exempt)" : `${result.metrics.withholding_tax ?? 10}%`}</p></div>
</div>` : ""}
${result.cash_flows ? `<h2>Cash Flows (per KES 100,000)</h2>
<table>
  <tr><td>Gross Annual Interest</td><td>${fmtKes(result.cash_flows.gross_annual)}</td></tr>
  <tr><td>Less WHT</td><td>− ${fmtKes(result.cash_flows.tax_deduction)}</td></tr>
  <tr><td><strong>Net Cash Every 6 Months</strong></td><td><strong>${fmtKes(result.cash_flows.net_semi_annual)}</strong></td></tr>
  <tr><td>Approx. YTM</td><td>${result.cash_flows.ytm_approximate ?? "—"}%</td></tr>
</table>` : ""}
${bc ? `<h2>Market Benchmarks</h2>
<table>
  <tr><td>This bond net yield</td><td style="color:#15803d">${fmtPct(bc.net_yield_pct)}</td></tr>
  <tr><td>364-day T-bill</td><td>${fmtPct(bc.tbill_364d_pct)}</td></tr>
  <tr><td>Inflation rate</td><td>${fmtPct(bc.inflation_pct)}</td></tr>
  <tr><td>Real return (est.)</td><td>${fmtPct(bc.real_return_pct)}</td></tr>
  <tr><td>Spread over T-bill</td><td>${bc.spread_over_tbill_bps >= 0 ? "+" : ""}${bc.spread_over_tbill_bps} bps</td></tr>
</table>` : ""}
${v && result.verdict_reasoning ? `<div class="verdict">
  <strong>Recommendation: ${v.label}</strong><br><br>
  ${result.verdict_reasoning}
</div>` : ""}
${result.positives?.length ? `<h2>Positives</h2><ul>${result.positives.map(p => `<li>${p}</li>`).join("")}</ul>` : ""}
${result.negatives?.length ? `<h2>Risks & Negatives</h2><ul>${result.negatives.map(n => `<li>${n}</li>`).join("")}</ul>` : ""}
<div class="footer">
  Generated by EcoBuzz Bond Analyzer · ${new Date().toLocaleDateString("en-KE", { year:"numeric", month:"long", day:"numeric" })}
  · Not financial advice. Always consult a licensed investment advisor before investing.
</div>
</body></html>`;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 500);
  }

  const sentStyle = result?.market_sentiment ? SENTIMENT_STYLES[result.market_sentiment] : SENTIMENT_STYLES.NEUTRAL;
  const verdictCfg = result?.verdict ? VERDICT_CONFIG[result.verdict] : null;

  return (
    <div>
      {/* Sub-tabs */}
      <div className="flex gap-1 p-1 mb-6 max-w-sm rounded-xl" style={{ background:"rgba(31,224,31,0.05)", border:"1px solid rgba(31,224,31,0.1)" }}>
        <button onClick={() => setSubTab("upload")}
          className={`flex-1 py-2.5 px-4 rounded-lg text-xs font-syne font-bold transition-all flex items-center justify-center gap-2 ${subTab==="upload"?"bg-[#1fe01f] text-[#112111]":"text-slate-400 hover:text-white"}`}>
          <Icons.FileText className="w-4 h-4" /> Analyze PDF
        </button>
        <button onClick={() => setSubTab("calculator")}
          className={`flex-1 py-2.5 px-4 rounded-lg text-xs font-syne font-bold transition-all flex items-center justify-center gap-2 ${subTab==="calculator"?"bg-[#1fe01f] text-[#112111]":"text-slate-400 hover:text-white"}`}>
          <Icons.Calculator className="w-4 h-4" /> Bond Calculator
        </button>
      </div>

      {/* ── Calculator ── */}
      {subTab === "calculator" && (
        <div className="grid lg:grid-cols-2 gap-8">
          <BondCalculator />
          <div className="metric-card p-6 space-y-4 text-sm text-slate-400">
            <p className="font-syne font-bold text-white flex items-center gap-2">
              <Icons.Book className="w-4 h-4 text-[#1fe01f]" /> How to use the calculator
            </p>
            {[
              ["Standard Pricing","For new issues or bonds traded on coupon dates. Enter face value, coupon, quoted yield, and tenor."],
              ["Re-opening","For secondary market purchases between coupon dates. Computes accrued interest, clean price, dirty price."],
            ].map(([t,d]) => (
              <div key={t} className="border-t border-[rgba(31,224,31,0.1)] pt-4">
                <p className="font-syne font-bold text-white text-xs uppercase tracking-wider mb-1">{t}</p>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── PDF Analyzer ── */}
      {subTab === "upload" && (
        <div className="space-y-8">
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="space-y-5">
              <div
                className={`upload-zone p-8 text-center cursor-pointer ${dragOver?"drag-over":""} ${file?"has-file":""}`}
                onClick={() => document.getElementById("pdfInput")?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); const f=e.dataTransfer.files[0]; if(f) handleFile(f); }}
              >
                <input type="file" id="pdfInput" accept=".pdf" className="hidden"
                  onChange={e => { const f=e.target.files?.[0]; if(f) handleFile(f); }} />
                {!file ? (
                  <>
                    <div className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background:"rgba(31,224,31,0.08)", border:"1px solid rgba(31,224,31,0.18)" }}>
                      <Icons.Upload className="w-7 h-7 text-[#1fe01f]" />
                    </div>
                    <p className="font-syne font-bold text-white mb-1">Upload Bond PDF</p>
                    <p className="text-slate-500 text-sm mb-2">Drag & drop or click to browse</p>
                    <p className="text-[#1fe01f] text-xs font-syne">FXD Prospectus · IFB Prospectus · Auction Results</p>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 mx-auto mb-3 rounded-2xl flex items-center justify-center" style={{ background:"rgba(31,224,31,0.12)", border:"1px solid rgba(31,224,31,0.28)" }}>
                      <Icons.FileText className="w-7 h-7 text-[#1fe01f]" />
                    </div>
                    <p className="font-syne font-bold text-white text-sm mb-1">{file.name}</p>
                    <p className="text-[#1fe01f] text-xs mb-1">Ready to analyze</p>
                    <p className="text-slate-600 text-xs">Click to change</p>
                  </>
                )}
              </div>

              <div className="w-full flex justify-center pt-2">
                <button 
                  onClick={analyzeBond} 
                  disabled={!file || analyzing || !isSignedIn} 
                  className="px-10 py-4 rounded-xl font-syne font-bold text-white bg-black border border-white/10 hover:bg-[#1fe01f] hover:text-[#112111] hover:border-[#1fe01f] hover:shadow-[0_0_20px_rgba(31,224,31,0.4)] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-black disabled:hover:text-white disabled:hover:shadow-none disabled:hover:border-white/10"
                >
                  {analyzing ? "Analyzing Document…" : !isSignedIn ? "Sign in to Analyze" : "Analyze Document"}
                </button>
              </div>

              {analyzing && (
                <div className="flex items-center gap-3 text-slate-400 text-sm justify-center py-2">
                  <svg className="animate-spin h-4 w-4 text-[#1fe01f]" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Extracting data · Fetching market context · Generating analysis…
                </div>
              )}

              {error && <div className="p-4 rounded-xl text-red-300 text-sm flex items-start gap-2" style={{ background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.25)" }}>
                <Icons.AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p>{error}</p>
              </div>}
            </div>

            {/* Right panel: Features */}
            <div>
              <div className="metric-card p-5 h-full">
                <p className="font-syne font-bold text-white text-sm mb-4">What the analysis extracts:</p>
                <ul className="space-y-3 text-xs text-slate-400">
                  {[
                    "Bond type (FXD or IFB), name, tenor and coupon",
                    "Cash flows per KES 100K — gross and net after WHT",
                    "Net yield compared to current T-bill and inflation",
                    "Auction demand signals (BTC, performance rate)",
                    "Market context from CBK, Cytonn & SIB reports",
                    "Plain-English verdict: should you bid?",
                    "One-page PDF report to save or share",
                  ].map(item => (
                    <li key={item} className="flex items-start gap-2">
                      <Icons.CheckCircle className="w-4 h-4 text-[#1fe01f] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Row: Results (Spans Full Width) */}
          <div>
            {!result ? (
              <div className="flex flex-col items-center justify-center min-h-[400px] rounded-2xl text-center px-10" style={{ border:"1px solid rgba(31,224,31,0.08)" }}>
                <div className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5" style={{ background:"rgba(31,224,31,0.04)", border:"1px solid rgba(31,224,31,0.12)" }}>
                  <Icons.FileText className="w-8 h-8 text-[#1fe01f]/30" />
                </div>
                <p className="font-syne font-bold text-white text-xl mb-2">No document analyzed yet</p>
                <p className="text-slate-500 text-sm max-w-xs mx-auto">Upload a CBK bond PDF (prospectus or auction results) for a plain-English analysis compared to today's market benchmarks.</p>
              </div>
            ) : (
              <div className="space-y-4 fade-in">
                {/* Header row */}
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-syne font-bold text-xs px-3 py-1 rounded-full ${result.doc_type==="PROSPECTUS"?"badge-prospectus":result.doc_type==="RESULTS"?"badge-results":"badge-unknown"}`}>
                      {result.doc_type === "PROSPECTUS" ? "PROSPECTUS" : result.doc_type === "RESULTS" ? "AUCTION RESULTS" : "UNKNOWN"}
                    </span>
                    {result.bond_type && result.bond_type !== "UNKNOWN" && (
                      <span className="font-syne font-bold text-xs px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {result.bond_type}{result.metrics?.is_tax_exempt ? " · TAX EXEMPT" : ""}
                      </span>
                    )}
                    {result.bond_name && <span className="font-syne font-bold text-white">{result.bond_name}</span>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={downloadReport}
                      className="flex items-center gap-2 text-xs font-syne font-bold px-3 py-1.5 rounded-lg text-[#1fe01f] border border-[#1fe01f]/30 hover:bg-[#1fe01f]/10 transition-colors">
                      <Icons.Download className="w-3.5 h-3.5" /> PDF Report
                    </button>
                    <button onClick={() => { setResult(null); setFile(null); }}
                      className="text-xs text-slate-500 hover:text-white px-3 py-1.5 rounded-lg transition-colors" style={{ border:"1px solid rgba(100,116,139,0.25)" }}>
                      ✕ Clear
                    </button>
                  </div>
                </div>

              {/* 1. Summary at the top */}
              {result.summary && (
                <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                  <p className="text-xs font-syne text-[#1fe01f] uppercase tracking-wider mb-2">Executive Summary</p>
                  <p className="text-slate-200 text-sm leading-relaxed">{result.summary}</p>
                </div>
              )}

              {/* 2. Verdict & Sentiment side-by-side below summary */}
              <div className="grid md:grid-cols-2 gap-4">
                {verdictCfg && result.verdict_reasoning && (
                  <div className="rounded-xl p-5 flex flex-col justify-center" style={{ background: verdictCfg.bg, border:`1px solid ${verdictCfg.border}` }}>
                    <p className="font-syne font-bold text-base mb-2 flex items-center gap-2" style={{ color: verdictCfg.color }}>
                      Recommendation: {verdictCfg.label}
                    </p>
                    <p className="text-slate-200 text-sm leading-relaxed">{result.verdict_reasoning}</p>
                  </div>
                )}
                {result.market_sentiment && (
                  <div className="rounded-xl p-5 flex flex-col justify-center" style={{ background:sentStyle.bg, border:`1px solid ${sentStyle.border}` }}>
                    <p className="font-syne font-bold text-sm mb-2 flex items-center gap-2" style={{ color:sentStyle.color }}>
                      {sentStyle.icon} Sentiment: {result.market_sentiment}
                    </p>
                    {result.sentiment_explanation && <p className="text-slate-300 text-sm leading-relaxed">{result.sentiment_explanation}</p>}
                  </div>
                )}
              </div>

                {/* ── PROSPECTUS VIEW ── */}
                {result.doc_type === "PROSPECTUS" && result.metrics && (
                  <>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                      <MetricCard label="Coupon Rate"     value={`${result.metrics.coupon_rate ?? "—"}%`} color="text-[#1fe01f]" />
                      <MetricCard label="Net Yield"       value={`${result.cash_flows?.effective_yield_after_tax ?? "—"}%`} color="text-[#1fe01f]" />
                      <MetricCard label="Years to Maturity" value={`${result.metrics.tenor_to_maturity ?? result.metrics.tenor ?? "—"} yrs`} />
                      <MetricCard label="Withholding Tax" value={result.metrics.is_tax_exempt ? "0% (IFB)" : `${result.metrics.withholding_tax ?? 10}%`} color="text-yellow-400" />
                      <MetricCard label="Min Bid"         value={`KES ${(result.metrics.minimum_bid ?? 50000).toLocaleString()}`} />
                      <MetricCard label="Maturity Date"   value={result.metrics.maturity_date ?? "—"} />
                    </div>

                    {result.cash_flows && (
                      <div className="result-section p-5">
                        <p className="font-syne font-bold text-white mb-3 text-sm">Cash Flow <span className="text-slate-500 font-normal text-xs">(per KES 100,000 face value)</span></p>
                        {[
                          { label:"Gross Annual Interest",       value:fmtKes(result.cash_flows.gross_annual),         hi:false },
                          { label:"Semi-annual Gross",           value:fmtKes(result.cash_flows.semi_annual_gross),     hi:false },
                          { label:`Less ${result.metrics.is_tax_exempt ? "0%" : `${result.metrics.withholding_tax??10}%`} WHT`, value:`− ${fmtKes(result.cash_flows.tax_deduction)}`, hi:false },
                          { label:"✦ Net Cash Every 6 Months",  value:fmtKes(result.cash_flows.net_semi_annual),       hi:true },
                          { label:"Approx. YTM",                value:`${result.cash_flows.ytm_approximate ?? "—"}%`,  hi:false },
                        ].map((row,i) => (
                          <div key={i} className={`cf-row ${row.hi?"cf-highlight":""}`}>
                            <span className={`cf-label ${row.hi?"!text-[#1fe01f] font-medium flex items-center gap-1.5":""}`}>
                               {row.hi && <Icons.Star className="w-3.5 h-3.5" />} {row.label.replace('✦ ', '')}
                            </span>
                            <span className="cf-value">{row.value}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {result.benchmark_comparison && (
                      <BenchmarkCard bc={result.benchmark_comparison} docType={result.doc_type} />
                    )}
                  </>
                )}

                {/* ── RESULTS VIEW ── */}
                {result.doc_type === "RESULTS" && result.auction_metrics && (() => {
                  const m   = result.auction_metrics;
                  const btc = m.bid_to_cover ?? 0;
                  const perf = m.performance_rate ?? 0;
                  const acceptedPct = m.amount_offered_kshs_m
                    ? Math.min((m.amount_accepted_kshs_m ?? 0) / m.amount_offered_kshs_m * 100, 100)
                    : 0;

                  // Multi-bond section
                  const allBonds = result.bonds?.length
                    ? result.bonds
                    : [{ bond_name: result.bond_name ?? "", auction_metrics: m }];

                  return (
                    <>
                      {allBonds.length > 1 && (
                        <div className="rounded-xl border border-[rgba(31,224,31,0.1)] bg-[rgba(17,33,17,0.4)] p-4 mb-2">
                          <p className="text-xs font-syne font-bold text-slate-400 uppercase mb-3">
                            Multi-Bond Results — {allBonds.length} bonds in this document
                          </p>
                          <div className="space-y-2">
                            {allBonds.map((b, bi) => (
                              <div key={bi} className="flex gap-4 text-xs p-2 rounded-lg bg-white/3">
                                <span className="font-syne font-bold text-white w-32 shrink-0">{b.bond_name}</span>
                                <span className="text-slate-400">Rate: <strong className="text-[#1fe01f]">{fmtPct(b.auction_metrics?.weighted_avg_rate, 4)}</strong></span>
                                <span className="text-slate-400">BTC: <strong className="text-white">{b.auction_metrics?.bid_to_cover?.toFixed(2) ?? "—"}×</strong></span>
                                <span className="text-slate-400">Perf: <strong className="text-white">{fmtPct(b.auction_metrics?.performance_rate, 1)}</strong></span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <MetricCard label="Amount Offered"     value={fmtBn(m.amount_offered_kshs_m)} />
                        <MetricCard label="Bids Received"      value={fmtBn(m.bids_received_kshs_m)} color="text-[#1fe01f]" />
                        <MetricCard label="Amount Accepted"    value={fmtBn(m.amount_accepted_kshs_m)} />
                        <MetricCard label="Market Weighted Rate" value={fmtPct(m.weighted_avg_rate, 4)} color="text-[#1fe01f]" />
                        <MetricCard label="Competitive Bids"   value={fmtBn(m.competitive_bids_kshs_m)} />
                        <MetricCard label="Non-Competitive"    value={fmtBn(m.non_competitive_bids_kshs_m)} />
                        <MetricCard label="Accepted Avg Rate"  value={fmtPct(m.weighted_avg_accepted_rate, 4)} />
                        <MetricCard label="Price per KES 100"  value={m.price_per_100 != null ? m.price_per_100.toFixed(4) : "—"} sub={m.price_per_100 != null ? (m.price_per_100 > 100 ? "Trading at premium" : m.price_per_100 < 100 ? "Trading at discount" : "At par") : undefined} />
                      </div>

                      {/* Demand gauge */}
                      <div className="result-section p-5">
                        <p className="font-syne font-bold text-white mb-4 text-sm flex items-center gap-2">
                           <Icons.Chart className="w-4 h-4 text-[#1fe01f]" /> Demand Analysis
                        </p>
                        <div className="flex flex-col md:flex-row items-center gap-8">
                          <div className="text-center shrink-0">
                            <div className="gauge-wrap mx-auto"><div className="gauge-bg"/><div className="gauge-cover"/><div ref={gaugeRef} className="gauge-needle"/></div>
                            <p className="text-slate-500 text-xs font-syne mt-1 uppercase">Bid-to-Cover</p>
                            <p ref={gaugeValRef} className="font-syne font-extrabold text-2xl text-white mt-1">—</p>
                          </div>
                          <div className="flex-1 w-full space-y-4">
                            {[
                              { label:"Performance Rate", value:fmtPct(perf,1), pct:Math.min(perf/5,100), color:"#1fe01f" },
                              { label:"Acceptance Rate",  value:`${acceptedPct.toFixed(1)}%`, pct:acceptedPct, color:"#fbbf24" },
                            ].map(bar => (
                              <div key={bar.label}>
                                <div className="flex justify-between mb-1.5">
                                  <span className="text-xs text-slate-300">{bar.label}</span>
                                  <span className="font-syne font-bold text-xs" style={{ color:bar.color }}>{bar.value}</span>
                                </div>
                                <div className="prog-track"><div className="prog-fill" style={{ width:`${bar.pct}%`, background:bar.color }}/></div>
                              </div>
                            ))}
                            <div className="metric-card p-3 text-xs text-slate-400 flex items-center gap-2">
                                <Icons.Dot className={`w-4 h-4 shrink-0 ${btc >= 2.5 ? "text-[#1fe01f]" : btc >= 1.5 ? "text-[#fbbf24]" : "text-[#f87171]"}`} />
                              {btc >= 2.5 ? "Strong demand — heavily oversubscribed. High market appetite." : btc >= 1.5 ? "Moderate demand — adequately subscribed." : "Weak demand — undersubscribed. Market is cautious about this rate."}
                            </div>
                          </div>
                        </div>
                      </div>

                      {result.benchmark_comparison && (
                        <BenchmarkCard bc={result.benchmark_comparison} docType={result.doc_type} />
                      )}
                    </>
                  );
                })()}

                {/* Positives + Negatives */}
                {((result.positives?.length ?? 0) > 0 || (result.negatives?.length ?? 0) > 0) && (
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="result-section p-4">
                      <p className="font-syne font-bold text-[#1fe01f] text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5"><Icons.CheckCircle className="w-4 h-4" /> Positives</p>
                      <ul className="space-y-2">{result.positives?.map((p,i) => <li key={i} className="text-xs text-slate-300 flex items-start gap-2"><span className="text-[#1fe01f] shrink-0 mt-0.5">•</span>{p}</li>)}</ul>
                    </div>
                    <div className="result-section p-4">
                      <p className="font-syne font-bold text-red-400 text-xs uppercase tracking-wider mb-3 flex items-center gap-1.5"><Icons.AlertTriangle className="w-4 h-4" /> Risks</p>
                      <ul className="space-y-2">{result.negatives?.map((n,i) => <li key={i} className="text-xs text-slate-300 flex items-start gap-2"><span className="text-red-400 shrink-0 mt-0.5">•</span>{n}</li>)}</ul>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


// MAIN PAGE
export default function BondsPage() {
  const [tab, setTab] = useState<"market"|"basics"|"analyze">("market");

  const TABS = [
    { key:"market"  as const, label:"Today in Markets", icon: <Icons.Chart className="w-4 h-4" /> },
    { key:"basics"  as const, label:"Bond Basics",      icon: <Icons.Book className="w-4 h-4" /> },
    { key:"analyze" as const, label:"Analyze Document", icon: <Icons.FileText className="w-4 h-4" /> },
  ];

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-6 py-10">
        {/* Page header */}
        <div className="mb-8 fade-in">
          <p className="text-[#1fe01f] text-xs font-syne font-bold uppercase tracking-widest mb-2">
            Kenya Government Bond Market
          </p>
          <h1 className="font-syne font-extrabold text-4xl lg:text-4xl text-white mb-3">
            Understanding the Bond Market
          </h1>
          <p className="text-slate-400 text-xl max-w-2xl">
            Live market rates, educational guides, and AI-powered analysis of CBK bond prospectuses and auction results. All in one place for Kenyan retail investors.
          </p>
        </div>

        {/* Main tabs */}
        <div className="flex gap-1 p-1 mb-8 rounded-xl max-w-lg" style={{ background:"rgba(31,224,31,0.05)", border:"1px solid rgba(31,224,31,0.1)" }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-syne font-bold transition-all flex items-center justify-center gap-2 ${tab===t.key?"bg-[#1fe01f] text-[#112111] shadow":"text-slate-400 hover:text-white"}`}>
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {tab === "market"  && <MarketSection  />}
        {tab === "basics"  && <BasicsSection  />}
        {tab === "analyze" && <AnalyzeSection />}
      </main>
      <Footer />
    </>
  );
}