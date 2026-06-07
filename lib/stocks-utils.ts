/**
 * lib/stocks-utils.ts
 *
 * Types, helper functions, and Supabase query functions for NSE stock data.
 */

import { supabasePublic } from "./supabase-public";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Recommendation = "TRADE" | "TRADE WITH CAUTION" | "RISKY";

export interface StockPrediction {
  id: number;
  code: string;
  name: string;
  current_price: number;
  rf_accuracy: number;
  lgb_accuracy: number;
  best_accuracy: number;
  best_model: "RF" | "LGB";
  recommendation: Recommendation;
  explanation: string;
  updated_at: string;
}

export interface RawPriceRow {
  date: string;
  code: string;
  name: string;
  close: number;
  volume: number;
  day_low: number;
  day_high: number;
  low_12m: number;
  high_12m: number;
}

export interface CleanedRow {
  date: string;
  code: string;
  close: number;
  volume: number;
  target_direction: 0 | 1;
  volatility_20d: number | null;
  rsi_14: number | null;
  rel_volume: number | null;
  day_of_week: number;
  month: number;
}

// ─── Recommendation helpers ───────────────────────────────────────────────────

export const RECOMMENDATION_CONFIG: Record<
  Recommendation,
  { label: string; color: string; bgClass: string; textClass: string; borderClass: string }
> = {
  TRADE: {
    label:       "TRADE",
    color:       "#1fe01f",
    bgClass:     "bg-[#1fe01f]/10",
    textClass:   "text-[#1fe01f]",
    borderClass: "border-[#1fe01f]/30",
  },
  "TRADE WITH CAUTION": {
    label:       "CAUTION",
    color:       "#f59e0b",
    bgClass:     "bg-yellow-500/10",
    textClass:   "text-yellow-400",
    borderClass: "border-yellow-500/30",
  },
  RISKY: {
    label:       "RISKY",
    color:       "#ef4444",
    bgClass:     "bg-red-500/10",
    textClass:   "text-red-400",
    borderClass: "border-red-500/30",
  },
};

export function getRecommendationConfig(rec: string) {
  return (
    RECOMMENDATION_CONFIG[rec as Recommendation] ?? {
      label:       rec,
      color:       "#94a3b8",
      bgClass:     "bg-slate-500/10",
      textClass:   "text-slate-400",
      borderClass: "border-slate-500/30",
    }
  );
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

/** Format a number as KES currency */
export function formatKES(price: number): string {
  return `KES ${price.toFixed(2)}`;
}

/** Format volume as e.g. "1.4M" or "850K" */
export function formatVolume(volume: number): string {
  if (volume >= 1_000_000) return `${(volume / 1_000_000).toFixed(1)}M`;
  if (volume >= 1_000)     return `${(volume / 1_000).toFixed(0)}K`;
  return String(volume);
}

/** Format a decimal as a percentage string */
export function formatPct(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/** Compute accuracy-tier label for display */
export function getAccuracyTier(accuracy: number): string {
  if (accuracy >= 60) return "Strong";
  if (accuracy >= 57) return "Moderate";
  return "Weak";
}

/** Returns the card accent colour per recommendation */
export function getCardGlow(rec: string): string {
  if (rec === "TRADE")             return "#1fe01f";
  if (rec === "TRADE WITH CAUTION") return "#f59e0b";
  return "#ef4444";
}

// ─── Sector metadata ──────────────────────────────────────────────────────────

export const STOCK_SECTORS: Record<string, string> = {
  SCOM: "Telecoms",
  EQTY: "Banking",
  KCB:  "Banking",
  ABSA: "Banking",
  COOP: "Banking",
  HFCK: "Banking",
  BRIT: "Insurance",
  KNRE: "Insurance",
  KPLC: "Energy",
  KEGN: "Energy",
};

// ─── Supabase data fetchers ───────────────────────────────────────────────────

/** Fetch all 10 predictions, sorted by best_accuracy desc */
export async function fetchAllPredictions(): Promise<StockPrediction[]> {
  const { data, error } = await supabasePublic
    .from("nse_predictions_for_frontend")
    .select("*")
    .order("best_accuracy", { ascending: false });

  if (error) throw new Error(`fetchAllPredictions: ${error.message}`);
  return (data ?? []) as StockPrediction[];
}

/** Fetch raw OHLCV data for a single stock (last 1000 trading days) */
export async function fetchRawPriceData(code: string): Promise<RawPriceRow[]> {
  const { data, error } = await supabasePublic
    .from("nse_raw_data_for_charts")
    .select("date, code, name, close, volume, day_low, day_high, low_12m, high_12m")
    .eq("code", code)
    .order("date", { ascending: true })
    .limit(1000);

  if (error) throw new Error(`fetchRawPriceData(${code}): ${error.message}`);
  return (data ?? []) as RawPriceRow[];
}

/** Fetch cleaned/feature-engineered data for a single stock */
export async function fetchCleanedData(code: string): Promise<CleanedRow[]> {
  const { data, error } = await supabasePublic
    .from("nse_cleaned_for_models")
    .select("date, code, close, volume, target_direction, volatility_20d, rsi_14, rel_volume, day_of_week, month")
    .eq("code", code)
    .order("date", { ascending: true });

  if (error) throw new Error(`fetchCleanedData(${code}): ${error.message}`);
  return (data ?? []) as CleanedRow[];
}

/** Fetch the prediction record for a single stock */
export async function fetchPrediction(code: string): Promise<StockPrediction | null> {
  const { data, error } = await supabasePublic
    .from("nse_predictions_for_frontend")
    .select("*")
    .eq("code", code)
    .single();

  if (error) return null;
  return data as StockPrediction;
}

// ─── Data transformation helpers ─────────────────────────────────────────────

/**
 * Aggregate raw daily data into monthly volume totals.
 * Returns array sorted by month chronologically.
 */
export function aggregateMonthlyVolume(
  rows: RawPriceRow[]
): { month: string; volume: number }[] {
  const map = new Map<string, number>();

  for (const row of rows) {
    const d = new Date(row.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    map.set(key, (map.get(key) ?? 0) + (row.volume ?? 0));
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, volume]) => ({ month, volume }));
}

/**
 * Compute daily returns (%) from a sorted array of close prices.
 * Returns an array of numbers (percentage change from previous day).
 */
export function computeDailyReturns(rows: RawPriceRow[]): number[] {
  const returns: number[] = [];
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1].close;
    const curr = rows[i].close;
    if (prev > 0) {
      returns.push(((curr - prev) / prev) * 100);
    }
  }
  return returns;
}

/**
 * Bin daily returns into histogram buckets.
 * Default range: -15% to +15% in 1% increments.
 */
export function buildReturnHistogram(
  returns: number[],
  min = -15,
  max = 15,
  bucketSize = 1
): { bucket: string; count: number; midpoint: number }[] {
  const buckets: { bucket: string; count: number; midpoint: number }[] = [];

  for (let lo = min; lo < max; lo += bucketSize) {
    const hi = lo + bucketSize;
    const count = returns.filter((r) => r >= lo && r < hi).length;
    buckets.push({
      bucket: `${lo.toFixed(0)}%`,
      midpoint: lo + bucketSize / 2,
      count,
    });
  }
  return buckets;
}

/** Count up and down days from cleaned data */
export function countUpDownDays(rows: CleanedRow[]): { up: number; down: number } {
  let up = 0;
  let down = 0;
  for (const row of rows) {
    if (row.target_direction === 1) up++;
    else down++;
  }
  return { up, down };
}

/** Format date string for chart X-axis labels: "Jan 24" */
export function formatChartDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-KE", { month: "short", year: "2-digit" });
}