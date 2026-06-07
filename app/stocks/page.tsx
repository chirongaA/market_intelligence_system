"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  fetchAllPredictions,
  formatKES,
  formatPct,
  getRecommendationConfig,
  getCardGlow,
  STOCK_SECTORS,
  type StockPrediction,
} from "@/lib/stocks-utils";

const Icons = {
  Chart: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M18 20V10M12 20V4M6 20v-6"/></svg>,
  Calendar: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>,
  AlertTriangle: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  TrendingUp: (p: any) => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
};

// Lazy-load the model performance chart (recharts uses window)
const ModelPerformanceChart = dynamic(
  () => import("./ModelPerformanceChart"),
  { ssr: false, loading: () => <ChartSkeleton /> }
);

function CardSkeleton() {
  return (
    <div className="border border-[rgba(31,224,31,0.08)] rounded-2xl bg-[rgba(17,33,17,0.5)] p-6 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-white/5" />
        <div className="w-16 h-6 rounded-full bg-white/5" />
      </div>
      <div className="w-20 h-7 rounded bg-white/5 mb-2" />
      <div className="w-36 h-4 rounded bg-white/5 mb-4" />
      <div className="w-full h-3 rounded bg-white/5 mb-2" />
      <div className="w-2/3 h-3 rounded bg-white/5" />
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="w-full h-64 rounded-2xl bg-[rgba(17,33,17,0.5)] animate-pulse border border-[rgba(31,224,31,0.08)]" />
  );
}


function PredictionCard({ stock }: { stock: StockPrediction }) {
  const rec    = getRecommendationConfig(stock.recommendation);
  const glow   = getCardGlow(stock.recommendation);
  const sector = STOCK_SECTORS[stock.code] ?? "NSE";

  return (
    <Link href={`/stocks/${stock.code}`} className="group block focus:outline-none">
      <div
        className="relative border rounded-2xl p-6 overflow-hidden transition-all duration-300
                   hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
        style={{
          background:   `rgba(17,33,17,0.65)`,
          borderColor:  `${glow}18`,
        }}
      >
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"
          style={{ background: `radial-gradient(circle at top right, ${glow}08, transparent 70%)` }}
        />

        <div className="relative">
          <div className="flex items-start justify-between mb-4">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0"
              style={{ background: `${glow}12`, borderColor: `${glow}28` }}
            >
              <Icons.TrendingUp width="18" height="18" stroke={glow} />
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <span className={`text-[10px] font-syne font-bold px-2.5 py-1 rounded-full border ${rec.bgClass} ${rec.textClass} ${rec.borderClass}`}>
                {rec.label}
              </span>
              <span className="text-[10px] text-slate-500 font-syne px-2 py-0.5 rounded-full bg-white/3 border border-white/8">
                {sector}
              </span>
            </div>
          </div>

          <p className="font-syne font-extrabold text-2xl text-white mb-0.5 tracking-tight">{stock.code}</p>
          <p className="text-slate-400 text-sm leading-snug mb-1 truncate">{stock.name}</p>
          <p className="font-syne font-bold text-lg text-white/90 mb-4">{stock.current_price ? formatKES(stock.current_price) : "—"}</p>

          <div className="mb-3">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs text-slate-500 font-syne">Best model ({stock.best_model})</span>
              <span className={`text-xs font-syne font-bold ${rec.textClass}`}>{formatPct(stock.best_accuracy)}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/6 overflow-hidden">
              <div className="h-full rounded-full transition-all duration-700" style={{ width:`${((stock.best_accuracy - 45) / 25) * 100}%`, background:glow, opacity:0.85 }} />
            </div>
          </div>

          <div className="flex gap-3 mb-4">
            <div className="flex-1 rounded-lg bg-white/4 p-2 text-center">
              <p className="text-[10px] text-slate-500 mb-0.5">RF</p>
              <p className="text-xs font-syne font-bold text-white/80">{formatPct(stock.rf_accuracy)}</p>
            </div>
            <div className="flex-1 rounded-lg bg-white/4 p-2 text-center">
              <p className="text-[10px] text-slate-500 mb-0.5">LGB</p>
              <p className="text-xs font-syne font-bold text-white/80">{formatPct(stock.lgb_accuracy)}</p>
            </div>
          </div>

          <p className="text-slate-400 text-xs leading-relaxed line-clamp-2">{stock.explanation}</p>
        </div>
      </div>
    </Link>
  );
}


function SummaryStrip({ predictions }: { predictions: StockPrediction[] }) {
  const tradeCount   = predictions.filter((p) => p.recommendation === "TRADE").length;
  const cautionCount = predictions.filter((p) => p.recommendation === "TRADE WITH CAUTION").length;
  const riskyCount   = predictions.filter((p) => p.recommendation === "RISKY").length;
  const avgAccuracy  = predictions.reduce((s, p) => s + p.best_accuracy, 0) / predictions.length;

  const items = [
    { label: "Trade",       count: tradeCount,   color: "#1fe01f" },
    { label: "Caution",     count: cautionCount, color: "#f59e0b" },
    { label: "Risky",       count: riskyCount,   color: "#ef4444" },
    { label: "Avg accuracy", count: null, value: formatPct(avgAccuracy), color: "#94a3b8" },
  ];

  return (
    <div className="flex flex-wrap gap-3 justify-center mb-10">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2 px-4 py-2 rounded-full border bg-[rgba(17,33,17,0.5)]" style={{ borderColor: `${item.color}25` }}>
          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: item.color }} />
          <span className="text-xs font-syne text-slate-400">{item.label}</span>
          <span className="text-xs font-syne font-bold text-white">{item.count !== null ? item.count : item.value}</span>
        </div>
      ))}
    </div>
  );
}


function ResultsTable({ predictions }: { predictions: StockPrediction[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[rgba(31,224,31,0.1)] bg-[rgba(17,33,17,0.5)]">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[rgba(31,224,31,0.08)]">
            {["Stock", "Name", "Price (KES)", "RF %", "LGB %", "Best %", "Model", "Signal"].map((h) => (
              <th key={h} className="text-left px-4 py-3 text-xs font-syne font-bold text-slate-500 uppercase tracking-wider">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {predictions.map((p) => {
            const rec  = getRecommendationConfig(p.recommendation);
            const glow = getCardGlow(p.recommendation);
            return (
              <tr key={p.code} className="border-b border-[rgba(255,255,255,0.04)] hover:bg-white/2 transition-colors">
                <td className="px-4 py-3 font-syne font-bold" style={{ color: glow }}>{p.code}</td>
                <td className="px-4 py-3 text-slate-400 truncate">{p.name}</td>
                <td className="px-4 py-3 font-syne text-white/80">{p.current_price?.toFixed(2) ?? "—"}</td>
                <td className="px-4 py-3 font-syne text-white/70">{formatPct(p.rf_accuracy)}</td>
                <td className="px-4 py-3 font-syne text-white/70">{formatPct(p.lgb_accuracy)}</td>
                <td className="px-4 py-3 font-syne font-bold text-white">{formatPct(p.best_accuracy)}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-[11px] font-syne font-bold bg-white/6 text-slate-300">{p.best_model}</span></td>
                <td className="px-4 py-3"><span className={`px-2.5 py-1 rounded-full text-[10px] font-syne font-bold border ${rec.bgClass} ${rec.textClass} ${rec.borderClass}`}>{rec.label}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Main Page

export default function StocksPage() {
  const [predictions, setPredictions] = useState<StockPrediction[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);

  useEffect(() => {
    fetchAllPredictions()
      .then(setPredictions)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-12 fade-in">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1fe01f]/10 border border-[#1fe01f]/20 mb-6">
            <span className="w-2 h-2 rounded-full bg-[#1fe01f]" />
            <span className="text-[#1fe01f] text-xs font-syne font-bold tracking-widest uppercase">Live Predictions</span>
          </div>

          <h1 className="font-syne font-extrabold text-5xl lg:text-6xl text-white mb-4">NSE Stock Signals</h1>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">Random Forest &amp; LightGBM models trained on 4+ years of NSE data. Directional accuracy 48–63% across 10 liquid stocks.</p>
        </div>

        {error && (
          <div className="mb-10 rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center text-red-400 font-syne text-sm">
            Failed to load predictions — {error}
          </div>
        )}

        {!loading && predictions.length > 0 && <SummaryStrip predictions={predictions} />}

        <section className="mb-16">
          <h2 className="font-syne font-bold text-xl text-white mb-6">Stock Predictions</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {loading ? Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />) : predictions.map((stock) => <PredictionCard key={stock.code} stock={stock} />)}
          </div>
        </section>

        {!loading && predictions.length > 0 && (
          <section className="mb-16">
            <h2 className="font-syne font-bold text-xl text-white mb-2">Model Performance</h2>
            <p className="text-slate-500 text-sm mb-6">Directional accuracy (%) — Random Forest vs LightGBM, 5-fold time-series cross-validation</p>
            <div className="rounded-2xl border border-[rgba(31,224,31,0.1)] bg-[rgba(17,33,17,0.5)] p-6 mb-8">
              <ModelPerformanceChart predictions={predictions} />
            </div>
            <ResultsTable predictions={predictions} />
          </section>
        )}

        <div className="border border-[rgba(31,224,31,0.1)] rounded-2xl bg-[rgba(17,33,17,0.35)] p-8">
          <h2 className="font-syne font-bold text-lg text-white mb-6">About these predictions</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Icons.Chart />, title: "Random Forest + LightGBM", desc: "Ensemble classifiers trained on RSI, 20-day volatility, relative volume, and calendar features." },
              { icon: <Icons.Calendar />, title: "Next-day direction", desc: "Models predict whether tomorrow's close will be higher or lower than today's." },
              { icon: <Icons.AlertTriangle />, title: "Not financial advice", desc: "These signals are for educational purposes only. Always conduct your own research." },
            ].map((f) => (
              <div key={f.title} className="flex gap-4">
                <div className="text-[#1fe01f]">{f.icon}</div>
                <div>
                  <p className="font-syne font-bold text-white mb-1.5">{f.title}</p>
                  <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}