"use client";

/**
 * app/stocks/ModelPerformanceChart.tsx
 *
 * Bar chart comparing RF vs LGB accuracy for all 10 stocks.
 * Dynamically imported in stocks/page.tsx with ssr:false.
 *
 * Export: renders chart to an offscreen canvas and saves as PNG.
 * (Direct SVG serialisation doesn't work — Recharts SVGs rely on
 *  the browser's computed styles and have no embedded CSS/fonts.)
 */

import React, { useMemo, useRef } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { type StockPrediction, getCardGlow } from "@/lib/stocks-utils";

interface Props {
  predictions: StockPrediction[];
}

// ─── Custom tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[rgba(31,224,31,0.15)] bg-[rgba(10,20,10,0.95)] px-4 py-3 shadow-xl">
      <p className="font-syne font-bold text-white mb-2">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center gap-2 text-sm">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: entry.fill }} />
          <span className="text-slate-400">{entry.name}:</span>
          <span className="font-syne font-bold text-white">{entry.value.toFixed(1)}%</span>
        </div>
      ))}
    </div>
  );
};

// ─── PNG export via canvas ────────────────────────────────────────────────────
/**
 * How this works:
 * 1. Find the SVG Recharts rendered inside chartRef
 * 2. Clone it and inject a background <rect> so the PNG isn't transparent
 * 3. Serialize to a data URL, draw onto a 2× canvas for sharp pixels
 * 4. Save as PNG
 *
 * NOTE: system fonts (Syne) won't embed — labels fall back to the
 * browser's default sans-serif in the exported image. This is a
 * known limitation of SVG→canvas; it doesn't affect what renders on screen.
 */
function exportChartAsPng(
  containerRef: React.RefObject<HTMLDivElement | null>,
  filename = "chart.png"
) {
  const container = containerRef.current;
  if (!container) return;

  const svg = container.querySelector("svg");
  if (!svg) return;

  const w = svg.clientWidth  || 800;
  const h = svg.clientHeight || 300;

  // Clone so we can mutate without touching the live DOM
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns",       "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.setAttribute("width",  String(w));
  clone.setAttribute("height", String(h));

  // Add opaque background rect as the first child
  const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  bg.setAttribute("x",      "0");
  bg.setAttribute("y",      "0");
  bg.setAttribute("width",  "100%");
  bg.setAttribute("height", "100%");
  bg.setAttribute("fill",   "#0a140a");
  clone.insertBefore(bg, clone.firstChild);

  // Inline all computed styles so they survive the canvas render
  Array.from(clone.querySelectorAll("*")).forEach((el) => {
    const htmlEl = el as HTMLElement;
    try {
      const computed = window.getComputedStyle(
        // Match the live node for styles
        svg.querySelector(el.tagName) ?? (el as Element)
      );
      // Only carry over paint-relevant properties
      const props = ["fill", "stroke", "stroke-width", "opacity", "font-size", "font-family"];
      props.forEach((p) => {
        const v = computed.getPropertyValue(p);
        if (v) htmlEl.style.setProperty(p, v);
      });
    } catch {
      // ignore — some pseudo-elements aren't queryable
    }
  });

  const xml  = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const img  = new Image();

  img.onload = () => {
    const canvas  = document.createElement("canvas");
    const scale   = 2; // retina
    canvas.width  = w * scale;
    canvas.height = h * scale;

    const ctx = canvas.getContext("2d")!;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#0a140a";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    const link    = document.createElement("a");
    link.download = filename;
    link.href     = canvas.toDataURL("image/png");
    link.click();
    URL.revokeObjectURL(url);
  };

  img.onerror = () => {
    // Fallback: just download the SVG so the user has something
    const link    = document.createElement("a");
    link.download = filename.replace(".png", ".svg");
    link.href     = url;
    link.click();
  };

  img.src = url;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function ModelPerformanceChart({ predictions }: Props) {
  const chartRef = useRef<HTMLDivElement>(null);

  const data = useMemo(
    () =>
      predictions.map((p) => ({
        code:           p.code,
        "Random Forest": p.rf_accuracy,
        "LightGBM":     p.lgb_accuracy,
      })),
    [predictions]
  );

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button
          onClick={() => exportChartAsPng(chartRef, "nse_model_performance.png")}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-syne font-bold
                     text-slate-400 border border-white/8 bg-white/4 hover:bg-white/8 transition-colors"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
          Export PNG
        </button>
      </div>

      <div ref={chartRef} className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
            barGap={3}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.05)"
              vertical={false}
            />
            <XAxis
              dataKey="code"
              tick={{ fill: "#94a3b8", fontFamily: "Syne, sans-serif", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[45, 68]}
              tick={{ fill: "#94a3b8", fontFamily: "Syne, sans-serif", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}%`}
              width={40}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
            <Legend
              wrapperStyle={{
                fontFamily: "Syne, sans-serif",
                fontSize:   "12px",
                color:      "#94a3b8",
                paddingTop: "12px",
              }}
            />
            {/* 50% coin-flip baseline */}
            <ReferenceLine
              y={50}
              stroke="rgba(255,255,255,0.15)"
              strokeDasharray="4 4"
              label={{
                value:      "50% baseline",
                position:   "insideTopLeft",
                fill:       "rgba(255,255,255,0.25)",
                fontSize:   10,
                fontFamily: "Syne, sans-serif",
              }}
            />
            <Bar dataKey="Random Forest" fill="#1fe01f" radius={[3, 3, 0, 0]} maxBarSize={18} />
            <Bar dataKey="LightGBM"      fill="#60a5fa" radius={[3, 3, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}