"use client";

/**
 * app/stocks/[code]/StockCharts.tsx
 *
 * Four EDA charts for a single stock:
 *   1. Price History + Volume (dual-axis ComposedChart)
 *   2. Daily Returns Distribution (histogram BarChart)
 *   3. Trading Volume by Month (BarChart)
 *   4. Up vs Down Days (PieChart)
 *
 * Dynamically imported (ssr:false) from page.tsx.
 * All recharts references are safe here.
 */

import React, { useMemo, useRef, useCallback } from "react";
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  type RawPriceRow,
  type CleanedRow,
  aggregateMonthlyVolume,
  computeDailyReturns,
  buildReturnHistogram,
  countUpDownDays,
  formatKES,
  formatVolume,
  formatPct,
  formatChartDate,
} from "@/lib/stocks-utils";

// ─── Shared helpers ───────────────────────────────────────────────────────────

const CHART_COLORS = {
  price:     "#1fe01f",
  volume:    "#334155",
  volHover:  "#60a5fa",
  up:        "#10b981",
  down:      "#ef4444",
  hist:      "#60a5fa",
  histMean:  "#f59e0b",
  zero:      "rgba(255,255,255,0.25)",
  grid:      "rgba(255,255,255,0.05)",
  tick:      "#64748b",
};

const CHART_FONT = "Syne, sans-serif";

function ChartWrapper({
  title,
  caption,
  onExport,
  children,
}: {
  title: string;
  caption?: string;
  onExport: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[rgba(31,224,31,0.08)] bg-[rgba(17,33,17,0.55)] p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-syne font-bold text-white text-sm mb-0.5">{title}</h3>
          {caption && (
            <p className="text-slate-500 text-xs leading-relaxed max-w-sm">{caption}</p>
          )}
        </div>
        <button
          onClick={onExport}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-syne
                     text-slate-400 border border-white/8 bg-white/4 hover:bg-white/8
                     transition-colors flex-shrink-0 ml-4"
        >
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
          PNG
        </button>
      </div>
      {children}
    </div>
  );
}

/** Export the SVG inside a container ref as a PNG via canvas */
function useExportChart(ref: React.RefObject<HTMLDivElement | null>, filename: string) {
  return useCallback(() => {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;

    const w   = svg.clientWidth  || 600;
    const h   = svg.clientHeight || 300;
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url  = URL.createObjectURL(blob);
    const img  = new Image();

    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width  = w * 2;
      canvas.height = h * 2;
      const ctx = canvas.getContext("2d")!;
      ctx.scale(2, 2);
      ctx.fillStyle = "#0d1a0d";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const link    = document.createElement("a");
      link.download = filename;
      link.href     = canvas.toDataURL("image/png");
      link.click();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }, [ref, filename]);
}

// ─── Chart 1: Price History + Volume ─────────────────────────────────────────

function PriceVolumeChart({ rawData, code }: { rawData: RawPriceRow[]; code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const exportChart = useExportChart(ref, `${code}_price_volume.png`);

  const data = useMemo(
    () =>
      rawData.map((row) => ({
        date:   formatChartDate(row.date),
        close:  row.close,
        volume: row.volume,
      })),
    [rawData]
  );

  // Thin out labels: show one per ~3 months
  const tickIndices = useMemo(() => {
    const step = Math.max(1, Math.floor(data.length / 20));
    return data.map((_, i) => i).filter((i) => i % step === 0);
  }, [data]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="rounded-xl border border-[rgba(31,224,31,0.15)] bg-[rgba(10,20,10,0.95)] px-4 py-3 shadow-xl text-sm">
        <p className="font-syne font-bold text-white mb-1.5">{d.date}</p>
        <p className="text-[#1fe01f]">Price: {formatKES(d.close)}</p>
        <p className="text-slate-400">Volume: {formatVolume(d.volume)}</p>
      </div>
    );
  };

  return (
    <ChartWrapper
      title="Price History + Volume"
      caption="Closing price over time with daily trading volume"
      onExport={exportChart}
    >
      <div ref={ref} className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 40, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: CHART_COLORS.tick, fontFamily: CHART_FONT, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              yAxisId="price"
              orientation="left"
              tick={{ fill: CHART_COLORS.tick, fontFamily: CHART_FONT, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}`}
              width={42}
            />
            <YAxis
              yAxisId="volume"
              orientation="right"
              tick={{ fill: CHART_COLORS.tick, fontFamily: CHART_FONT, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => formatVolume(v)}
              width={50}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              yAxisId="volume"
              dataKey="volume"
              fill={CHART_COLORS.volume}
              opacity={0.5}
              maxBarSize={4}
            />
            <Line
              yAxisId="price"
              type="monotone"
              dataKey="close"
              stroke={CHART_COLORS.price}
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3, fill: CHART_COLORS.price }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </ChartWrapper>
  );
}

// ─── Chart 2: Daily Returns Distribution ─────────────────────────────────────

function ReturnsHistogram({ rawData, code }: { rawData: RawPriceRow[]; code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const exportChart = useExportChart(ref, `${code}_returns_distribution.png`);

  const { histData, mean } = useMemo(() => {
    const returns  = computeDailyReturns(rawData);
    const histData = buildReturnHistogram(returns, -15, 15, 1);
    const mean     = returns.reduce((s, r) => s + r, 0) / returns.length;
    return { histData, mean: parseFloat(mean.toFixed(2)) };
  }, [rawData]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="rounded-xl border border-[rgba(31,224,31,0.15)] bg-[rgba(10,20,10,0.95)] px-4 py-3 shadow-xl text-sm">
        <p className="font-syne font-bold text-white mb-1">Range: {d.bucket} to {d.midpoint + 0.5}%</p>
        <p className="text-[#60a5fa]">Frequency: {d.count} days</p>
      </div>
    );
  };

  return (
    <ChartWrapper
      title="Daily Returns Distribution"
      caption="Shows volatility profile — wider distribution = more volatile stock"
      onExport={exportChart}
    >
      <div ref={ref} className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={histData} margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="bucket"
              tick={{ fill: CHART_COLORS.tick, fontFamily: CHART_FONT, fontSize: 9 }}
              axisLine={false}
              tickLine={false}
              interval={2}
            />
            <YAxis
              tick={{ fill: CHART_COLORS.tick, fontFamily: CHART_FONT, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
            <Bar
              dataKey="count"
              fill={CHART_COLORS.hist}
              opacity={0.75}
              radius={[2, 2, 0, 0]}
              maxBarSize={18}
            />
            {/* Zero return line */}
            <ReferenceLine
              x="0%"
              stroke={CHART_COLORS.zero}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              label={{
                value:    "0%",
                position: "insideTopRight",
                fill:     "rgba(255,255,255,0.3)",
                fontSize: 9,
                fontFamily: CHART_FONT,
              }}
            />
            {/* Mean return line */}
            <ReferenceLine
              x={`${mean < 0 ? Math.ceil(mean) : Math.floor(mean)}%`}
              stroke={CHART_COLORS.histMean}
              strokeWidth={1.5}
              label={{
                value:    `μ ${mean > 0 ? "+" : ""}${mean}%`,
                position: "insideTopLeft",
                fill:     CHART_COLORS.histMean,
                fontSize: 9,
                fontFamily: CHART_FONT,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </ChartWrapper>
  );
}

// ─── Chart 3: Monthly Volume ──────────────────────────────────────────────────

function MonthlyVolumeChart({ rawData, code }: { rawData: RawPriceRow[]; code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const exportChart = useExportChart(ref, `${code}_monthly_volume.png`);

  const data = useMemo(
    () =>
      aggregateMonthlyVolume(rawData).map(({ month, volume }) => ({
        month,
        volume: parseFloat((volume / 1_000_000).toFixed(2)),
      })),
    [rawData]
  );

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0]?.payload;
    return (
      <div className="rounded-xl border border-[rgba(31,224,31,0.15)] bg-[rgba(10,20,10,0.95)] px-4 py-3 shadow-xl text-sm">
        <p className="font-syne font-bold text-white mb-1">{d.month}</p>
        <p className="text-[#60a5fa]">Volume: {d.volume.toLocaleString()}M</p>
      </div>
    );
  };

  return (
    <ChartWrapper
      title="Trading Volume by Month"
      caption="Total monthly volume (millions) — identifies seasonal liquidity patterns"
      onExport={exportChart}
    >
      <div ref={ref} className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fill: CHART_COLORS.tick, fontFamily: CHART_FONT, fontSize: 9 }}
              axisLine={false}
              tickLine={false}
              interval={Math.floor(data.length / 12)}
            />
            <YAxis
              tick={{ fill: CHART_COLORS.tick, fontFamily: CHART_FONT, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}M`}
              width={42}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
            <Bar
              dataKey="volume"
              fill={CHART_COLORS.hist}
              opacity={0.75}
              radius={[3, 3, 0, 0]}
              maxBarSize={16}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </ChartWrapper>
  );
}

// ─── Chart 4: Up vs Down Days ─────────────────────────────────────────────────

const RADIAN = Math.PI / 180;
const renderCustomLabel = ({
  cx, cy, midAngle, innerRadius, outerRadius, percent, name,
}: any) => {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x      = cx + radius * Math.cos(-midAngle * RADIAN);
  const y      = cy + radius * Math.sin(-midAngle * RADIAN);
  if (percent < 0.08) return null;
  return (
    <text
      x={x} y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fill="white"
      fontFamily={CHART_FONT}
      fontSize={11}
      fontWeight="bold"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

function UpDownDaysChart({ cleanedData, code }: { cleanedData: CleanedRow[]; code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const exportChart = useExportChart(ref, `${code}_up_down_days.png`);

  const pieData = useMemo(() => {
    const { up, down } = countUpDownDays(cleanedData);
    return [
      { name: "Up Days",   value: up,   fill: CHART_COLORS.up   },
      { name: "Down Days", value: down, fill: CHART_COLORS.down  },
    ];
  }, [cleanedData]);

  const total = pieData.reduce((s, d) => s + d.value, 0);

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload?.length) return null;
    const d = payload[0];
    return (
      <div className="rounded-xl border border-[rgba(31,224,31,0.15)] bg-[rgba(10,20,10,0.95)] px-4 py-3 shadow-xl text-sm">
        <p className="font-syne font-bold text-white mb-1">{d.name}</p>
        <p style={{ color: d.payload.fill }}>
          {d.value} days ({formatPct((d.value / total) * 100)})
        </p>
      </div>
    );
  };

  return (
    <ChartWrapper
      title="Up vs Down Days"
      caption="Market sentiment — more up days indicates a historically bullish trend"
      onExport={exportChart}
    >
      <div ref={ref} className="w-full h-64 flex items-center justify-center">
        {cleanedData.length === 0 ? (
          <p className="text-slate-500 text-sm font-syne">No data available</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                outerRadius={90}
                innerRadius={48}
                dataKey="value"
                labelLine={false}
                label={renderCustomLabel}
                strokeWidth={0}
              >
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} opacity={0.85} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{
                  fontFamily: CHART_FONT,
                  fontSize:   "12px",
                  color:      "#94a3b8",
                }}
                formatter={(value, entry: any) => (
                  <span style={{ color: entry.payload.fill }}>{value}: {entry.payload.value}</span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </ChartWrapper>
  );
}

// ─── Composed export ──────────────────────────────────────────────────────────

interface StockChartsProps {
  code:        string;
  rawData:     RawPriceRow[];
  cleanedData: CleanedRow[];
}

export default function StockCharts({ code, rawData, cleanedData }: StockChartsProps) {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <PriceVolumeChart    rawData={rawData}     code={code} />
      <ReturnsHistogram    rawData={rawData}     code={code} />
      <MonthlyVolumeChart  rawData={rawData}     code={code} />
      <UpDownDaysChart     cleanedData={cleanedData} code={code} />
    </div>
  );
}