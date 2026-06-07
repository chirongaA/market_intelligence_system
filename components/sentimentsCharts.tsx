"use client";

/**
 * SentimentCharts.tsx
 *
 * Exports three chart components consumed by the Sentiment page:
 *   TopSourcesChart  — horizontal stacked bar, top 10 sources by volume
 *   MonthlyTrendChart — grouped line chart, sentiment counts by month
 *   CompanyChart     — horizontal stacked bar, top 15 companies by volume
 *
 * All components accept pre-fetched data as props (no internal fetching).
 * Uses recharts, which is available in this environment.
 */

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend,
} from "recharts";

// ─── Shared theme ─────────────────────────────────────────────────────────────

const C = {
  positive: "#1fe01f",
  neutral:  "#fbbf24",
  negative: "#f87171",
  grid:     "rgba(255,255,255,0.04)",
  axis:     "#475569",
  bg:       "rgba(17,33,17,0.6)",
  border:   "rgba(31,224,31,0.1)",
  card:     "rgba(17,33,17,0.8)",
};

// ─── Exported data types (consumed by page.tsx) ────────────────────────────────

export interface SourceSentimentRow {
  source:   string;
  positive: number;
  neutral:  number;
  negative: number;
  total:    number;
}

export interface MonthlyRow {
  month:       string;
  monthLabel:  string;
  positive:    number;
  neutral:     number;
  negative:    number;
  total:       number;
}

export interface CompanyRow {
  company:  string;
  positive: number;
  neutral:  number;
  negative: number;
  total:    number;
}

export interface ChartData {
  bySource:  SourceSentimentRow[];
  byMonth:   MonthlyRow[];
  byCompany: CompanyRow[];
  total:     number;
}

// ─── Custom tooltip ────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + (p.value ?? 0), 0);
  return (
    <div
      className="rounded-xl px-4 py-3 text-xs font-syne shadow-xl"
      style={{ background: "#0d1f0d", border: "1px solid rgba(31,224,31,0.2)", minWidth: 160 }}
    >
      <p className="font-bold text-white mb-2 truncate max-w-[180px]">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex justify-between gap-4 mb-1">
          <span style={{ color: p.color }} className="capitalize">{p.name}</span>
          <span className="text-slate-300">
            {p.value.toLocaleString()}
            <span className="text-slate-500 ml-1">({total > 0 ? Math.round((p.value / total) * 100) : 0}%)</span>
          </span>
        </div>
      ))}
      <div className="mt-2 pt-2 border-t border-white/6 flex justify-between text-slate-400">
        <span>Total</span>
        <span className="text-white font-bold">{total.toLocaleString()}</span>
      </div>
    </div>
  );
}

// Shared chart wrapper 

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-2xl p-5"
      style={{ background: C.bg, border: `1px solid ${C.border}` }}
    >
      <div className="mb-5">
        <p className="font-syne font-extrabold text-white text-base">{title}</p>
        {subtitle && <p className="text-slate-500 text-xs mt-0.5">{subtitle}</p>}
      </div>
      {children}
      {/* Legend */}
      <div className="flex gap-5 mt-4">
        {(["positive", "neutral", "negative"] as const).map(k => (
          <div key={k} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: C[k] }} />
            <span className="text-[10px] font-syne text-slate-400 capitalize">{k}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Chart 1: Top 10 sources by sentiment volume ───────────────────────────────

export function TopSourcesChart({ data }: { data: SourceSentimentRow[] }) {
  if (!data.length) return <EmptyChart title="Sentiment by Source" />;
  return (
    <ChartCard
      title="Sentiment by Source"
      subtitle="Top 10 news sources · stacked by sentiment"
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 20, bottom: 0, left: 0 }}
          barCategoryGap="28%"
        >
          <CartesianGrid horizontal={false} stroke={C.grid} />
          <XAxis
            type="number"
            tick={{ fill: C.axis, fontSize: 10, fontFamily: "var(--font-syne, sans-serif)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="source"
            width={110}
            tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "var(--font-syne, sans-serif)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar dataKey="positive" stackId="a" fill={C.positive} radius={[0, 0, 0, 0]} />
          <Bar dataKey="neutral"  stackId="a" fill={C.neutral}  radius={[0, 0, 0, 0]} />
          <Bar dataKey="negative" stackId="a" fill={C.negative} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

// ─── Chart 2: Monthly sentiment trend ─────────────────────────────────────────

export function MonthlyTrendChart({ data }: { data: MonthlyRow[] }) {
  if (!data.length) return <EmptyChart title="Sentiment Trend by Month" />;

  // Reduce density for many months — show every nth label
  const tickEvery = data.length > 18 ? Math.ceil(data.length / 12) : 1;

  return (
    <ChartCard
      title="Sentiment Trend by Month"
      subtitle="Monthly article volume split by sentiment"
    >
      <ResponsiveContainer width="100%" height={260}>
        <LineChart
          data={data}
          margin={{ top: 0, right: 20, bottom: 4, left: 0 }}
        >
          <CartesianGrid stroke={C.grid} />
          <XAxis
            dataKey="monthLabel"
            tick={{ fill: C.axis, fontSize: 9, fontFamily: "var(--font-syne, sans-serif)" }}
            axisLine={false}
            tickLine={false}
            interval={tickEvery - 1}
          />
          <YAxis
            tick={{ fill: C.axis, fontSize: 9, fontFamily: "var(--font-syne, sans-serif)" }}
            axisLine={false}
            tickLine={false}
            width={36}
          />
          <Tooltip content={<ChartTooltip />} />
          <Line
            type="monotone" dataKey="positive" stroke={C.positive}
            strokeWidth={2} dot={false} activeDot={{ r: 4, fill: C.positive }}
          />
          <Line
            type="monotone" dataKey="neutral" stroke={C.neutral}
            strokeWidth={2} dot={false} activeDot={{ r: 4, fill: C.neutral }}
          />
          <Line
            type="monotone" dataKey="negative" stroke={C.negative}
            strokeWidth={2} dot={false} activeDot={{ r: 4, fill: C.negative }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

// ─── Chart 3: Company sentiment breakdown ─────────────────────────────────────

export function CompanyChart({ data }: { data: CompanyRow[] }) {
  if (!data.length) return <EmptyChart title="Sentiment by Company" />;
  return (
    <ChartCard
      title="Sentiment by Company"
      subtitle="Top 15 companies by coverage · stacked by sentiment"
    >
      <ResponsiveContainer width="100%" height={360}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 0, right: 20, bottom: 0, left: 0 }}
          barCategoryGap="22%"
        >
          <CartesianGrid horizontal={false} stroke={C.grid} />
          <XAxis
            type="number"
            tick={{ fill: C.axis, fontSize: 10, fontFamily: "var(--font-syne, sans-serif)" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="company"
            width={100}
            tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "var(--font-syne, sans-serif)" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar dataKey="positive" stackId="a" fill={C.positive} radius={[0, 0, 0, 0]} />
          <Bar dataKey="neutral"  stackId="a" fill={C.neutral}  radius={[0, 0, 0, 0]} />
          <Bar dataKey="negative" stackId="a" fill={C.negative} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

// ─── Empty state ───────────────────────────────────────────────────────────────

function EmptyChart({ title }: { title: string }) {
  return (
    <div
      className="rounded-2xl p-5 flex items-center justify-center h-48"
      style={{ background: C.bg, border: `1px solid ${C.border}` }}
    >
      <p className="text-slate-500 text-sm font-syne">{title} — no data available</p>
    </div>
  );
}