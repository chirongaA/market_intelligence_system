"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  fetchPrediction,
  fetchRawPriceData,
  fetchCleanedData,
  formatKES,
  formatPct,
  getRecommendationConfig,
  getCardGlow,
  STOCK_SECTORS,
  type StockPrediction,
  type RawPriceRow,
  type CleanedRow,
} from "@/lib/stocks-utils";

// ─── Lazy-load the Recharts bundle (requires DOM — no SSR) ────────────────────
const StockCharts = dynamic(() => import("./StockCharts"), {
  ssr: false,
  loading: () => (
    <div className="grid md:grid-cols-2 gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-[rgba(31,224,31,0.08)] bg-[rgba(17,33,17,0.5)] h-72 animate-pulse"
        />
      ))}
    </div>
  ),
});

// ─── Loading skeleton ─────────────────────────────────────────────────────────
function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="w-48 h-8 rounded bg-white/5" />
      <div className="w-full h-40 rounded-2xl bg-white/4" />
      <div className="grid md:grid-cols-2 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-72 rounded-2xl bg-white/4" />
        ))}
      </div>
    </div>
  );
}

// ─── Prediction summary card ──────────────────────────────────────────────────
function PredictionDetailCard({ prediction }: { prediction: StockPrediction }) {
  const rec    = getRecommendationConfig(prediction.recommendation);
  const glow   = getCardGlow(prediction.recommendation);
  const sector = STOCK_SECTORS[prediction.code] ?? "NSE";

  const confidence = Math.min(
    100,
    Math.max(0, ((prediction.best_accuracy - 45) / 23) * 100)
  );

  return (
    <div
      className="relative rounded-2xl border p-8 overflow-hidden"
      style={{ background: "rgba(17,33,17,0.65)", borderColor: `${glow}20` }}
    >
      <div
        className="absolute inset-0 opacity-100 rounded-2xl pointer-events-none"
        style={{ background: `radial-gradient(ellipse at top right, ${glow}06, transparent 60%)` }}
      />

      <div className="relative">
        {/* Top row */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <p className="font-syne font-extrabold text-4xl text-white mb-1 tracking-tight">
              {prediction.code}
            </p>
            <p className="text-slate-400 text-base">{prediction.name}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span
              className={`text-sm font-syne font-bold px-4 py-1.5 rounded-full border ${rec.bgClass} ${rec.textClass} ${rec.borderClass}`}
            >
              {rec.label}
            </span>
            <span className="text-xs text-slate-500 font-syne px-3 py-1 rounded-full bg-white/4 border border-white/8">
              {sector}
            </span>
          </div>
        </div>

        {/* Price */}
        <p className="font-syne font-bold text-2xl text-white mb-6">
          {prediction.current_price ? formatKES(prediction.current_price) : "—"}
        </p>

        {/* RF vs LGB side-by-side */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {[
            { label: "Random Forest", short: "RF",  value: prediction.rf_accuracy,  isBest: prediction.best_model === "RF"  },
            { label: "LightGBM",      short: "LGB", value: prediction.lgb_accuracy, isBest: prediction.best_model === "LGB" },
          ].map((m) => (
            <div
              key={m.short}
              className="rounded-xl border p-4 relative"
              style={{
                background:  m.isBest ? `${glow}08` : "rgba(255,255,255,0.03)",
                borderColor: m.isBest ? `${glow}30` : "rgba(255,255,255,0.07)",
              }}
            >
              {m.isBest && (
                <span
                  className="absolute -top-2.5 left-3 text-[9px] font-syne font-bold px-2 py-0.5 rounded-full border"
                  style={{ background: `${glow}15`, color: glow, borderColor: `${glow}35` }}
                >
                  BEST
                </span>
              )}
              <p className="text-xs text-slate-500 font-syne mb-1">{m.label}</p>
              <p
                className="font-syne font-extrabold text-2xl"
                style={{ color: m.isBest ? glow : "#e2e8f0" }}
              >
                {formatPct(m.value)}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">directional accuracy</p>
            </div>
          ))}
        </div>

        {/* Confidence bar */}
        <div className="mb-6">
          <div className="flex justify-between text-xs font-syne mb-2">
            <span className="text-slate-500">Model confidence</span>
            <span className={rec.textClass}>{formatPct(prediction.best_accuracy)} accuracy</span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/6 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-1000"
              style={{ width: `${confidence}%`, background: glow, opacity: 0.9 }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-600 mt-1 font-syne">
            <span>45% (random)</span>
            <span>68% (max observed)</span>
          </div>
        </div>

        {/* Explanation */}
        <div
          className="rounded-xl border p-4"
          style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}
        >
          <p className="text-xs font-syne font-bold text-slate-400 uppercase tracking-wider mb-2">
            Analysis
          </p>
          <p className="text-slate-300 text-sm leading-relaxed">{prediction.explanation}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function StockDetailPage() {
  const params = useParams<{ code: string }>();
  const code   = (params?.code ?? "").toUpperCase();

  const [prediction,  setPrediction]  = useState<StockPrediction | null>(null);
  const [rawData,     setRawData]     = useState<RawPriceRow[]>([]);
  const [cleanedData, setCleanedData] = useState<CleanedRow[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    setLoading(true);
    setError(null);

    Promise.all([
      fetchPrediction(code),
      fetchRawPriceData(code),
      fetchCleanedData(code),
    ])
      .then(([pred, raw, cleaned]) => {
        setPrediction(pred);
        setRawData(raw);
        setCleanedData(cleaned);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [code]);

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-8 font-syne">
          <Link href="/stocks" className="hover:text-[#1fe01f] transition-colors">
            Stocks
          </Link>
          <span>/</span>
          <span className="text-white">{code}</span>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center mb-8">
            <p className="text-red-400 font-syne">Could not load data for {code}: {error}</p>
            <Link href="/stocks" className="mt-4 inline-block text-sm font-syne font-bold text-[#1fe01f] hover:underline">
              ← Back to all stocks
            </Link>
          </div>
        )}

        {/* Not found */}
        {!loading && !error && !prediction && (
          <div className="rounded-2xl border border-[rgba(31,224,31,0.1)] bg-[rgba(17,33,17,0.5)] p-12 text-center">
            <p className="font-syne font-bold text-white text-xl mb-2">{code} not found</p>
            <p className="text-slate-400 text-sm mb-6">We don't have predictions for this ticker yet.</p>
            <Link href="/stocks" className="text-sm font-syne font-bold text-[#1fe01f] hover:underline">
              ← View all 10 tracked stocks
            </Link>
          </div>
        )}

        {/* Loading */}
        {loading && <PageSkeleton />}

        {/* Content */}
        {!loading && prediction && (
          <div className="space-y-10">
            <PredictionDetailCard prediction={prediction} />

            <div>
              <h2 className="font-syne font-bold text-xl text-white mb-1">
                Exploratory Data Analysis
              </h2>
              <p className="text-slate-500 text-sm">
                Historical data 2021–2025 &nbsp;·&nbsp; {rawData.length.toLocaleString()} trading days
              </p>
            </div>

            {rawData.length > 0 ? (
              <StockCharts code={code} rawData={rawData} cleanedData={cleanedData} />
            ) : (
              <div className="rounded-2xl border border-[rgba(31,224,31,0.08)] bg-[rgba(17,33,17,0.4)] p-10 text-center">
                <p className="text-slate-500 font-syne text-sm">
                  No historical price data found for {code}.
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-[rgba(31,224,31,0.08)]">
              <Link
                href="/stocks"
                className="inline-flex items-center gap-2 text-sm font-syne font-bold text-[#1fe01f] hover:underline"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                Back to all stocks
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}