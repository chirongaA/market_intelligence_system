"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { checkApiHealth, apiCall, type Article } from "@/lib/api";

const TICKER_ITEMS = [
  "SCOM · Safaricom", "EQTY · Equity Bank", "KCB · KCB Group",
  "EABL · East African Breweries", "KPLC · Kenya Power", "CIC · CIC Insurance",
  "BRITAM · Britam", "NSE 20 · Index", "CBK · T-Bonds",
];

const MODULES = [
  {
    href: "/sentiment",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1fe01f" strokeWidth="1.8"><path d="M2 20h20M6 20V10m4 10V4m4 16v-7m4 7v-3"/></svg>,
    title: "Sentiment Analysis",
    desc: "FinBERT-powered scoring of NSE news with explanations. See their confidence signals and analyze any headline you paste.",
    tags: ["FinBERT", "Historical"],
    ready: true,
  },
  {
    href: "/bonds",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1fe01f" strokeWidth="1.8"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/></svg>,
    title: "CBK Bond Analyzer",
    desc: "Upload a CBK bond prospectus or auction results PDF. Get instant extraction of coupon rates, cash flows, bid-to-cover ratios, and AI sentiment. Includes a bond pricing calculator.",
    tags: ["PDF Analysis", "Bonds Calculator"],
    ready: true,
  },
  {
    href: "/chat",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1fe01f" strokeWidth="1.8"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>,
    title: "FinBot",
    desc: "Converse with our personified chat bot. Ask anything about Kenyan finance.",
    tags: [ "Llama", "Powered by Groq"],
    ready: true,
  },
  {
    href: "/stocks",
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1fe01f" strokeWidth="1.8"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>,
    title: "Stocks Prediction",
    desc: "Get insights on price prediction on the top 10 liquid most varied markets — banking, insurance, manufacturing, and telecoms.",
    tags: ["Prices from the last 5 years", "RF x LightGBM"],
    ready: false,
  },
];

export default function HomePage() {
  const [heroSentiment, setHeroSentiment] = useState<string>("—");
  const [heroSentColor, setHeroSentColor] = useState("text-slate-100");
  const [heroArticle, setHeroArticle] = useState<{ title: string; confidence: string } | null>(null);
  const [apiOnline, setApiOnline] = useState(false);

  useEffect(() => {
    (async () => {
      const health = await checkApiHealth();
      if (health?.status === "online") {
        setApiOnline(true);
        try {
          const data = await apiCall("/sentiment/top-articles");
          if (data.articles?.length > 0) {
            const top: Article = data.articles[0];
            const colors = { positive: "text-[#1fe01f]", negative: "text-red-400", neutral: "text-yellow-400" };
            setHeroSentiment(top.sentiment.charAt(0).toUpperCase() + top.sentiment.slice(1));
            setHeroSentColor(colors[top.sentiment] || "text-white");
            setHeroArticle({ title: top.title, confidence: top.confidence_pct });
          }
        } catch {}
      }
    })();
  }, []);

  const chartHeights = [35, 50, 40, 65, 80, 55, 72, 90, 68, 85];

  return (
    <div className="min-h-screen overflow-x-hidden">
      <Navbar />
      <main className="relative">
        <div className="orb orb-1" />
        <div className="orb orb-2" />

        {/* Hero */}
        <section className="grid-bg relative min-h-[90vh] flex items-center">
          <div className="max-w-7xl mx-auto px-6 py-24 grid lg:grid-cols-2 gap-16 items-center w-full">
            <div className="flex flex-col gap-8">
              <div className="fade-up inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[rgba(31,224,31,0.1)] border border-[rgba(31,224,31,0.2)] w-fit">
                <span className="relative flex h-2 w-2 pulse-dot">
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1fe01f]" />
                </span>
                <span className="text-[#1fe01f] text-xs font-syne font-bold tracking-widest uppercase">AI-Powered Assistant</span>
              </div>
              <h1 className="fade-up delay-1 font-syne font-extrabold text-5xl lg:text-7xl leading-[1.05] tracking-tight text-white">
                Invest in Kenya<br/>
                <span className="text-[#1fe01f] glow-text">Smarter.</span>
              </h1>
              <p className="fade-up delay-2 text-slate-400 text-lg leading-relaxed max-w-lg">
                Harness FinBERT sentiment analysis, predictive bond intelligence, and a 24/7 AI advisor. Tailored for investors in the Nairobi Securities Exchange.
              </p>
              <div className="fade-up delay-3 flex flex-wrap gap-4">
                <Link href="/sentiment" className="glow-btn bg-[#1fe01f] text-[#112111] font-syne font-bold text-base px-7 py-3.5 rounded-xl hover:brightness-110 transition-all">
                  View Sentiment Analysis
                </Link>
                <Link href="/chat" className="font-syne font-bold text-base px-7 py-3.5 rounded-xl border border-[rgba(31,224,31,0.2)] text-slate-300 hover:bg-[rgba(31,224,31,0.1)] hover:text-white transition-all">
                  Chat with FinBot
                </Link>
              </div>
              <div className="fade-up delay-4 flex flex-wrap gap-6 pt-2">
                {[["65+","NSE Stocks"],["FinBERT","Sentiment Model"],["CBK","Bond Intelligence"]].map(([val, label], i) => (
                  <div key={i} className="flex items-center gap-6">
                    {i > 0 && <div className="w-px h-8 bg-[rgba(31,224,31,0.1)]" />}
                    <div>
                      <p className="text-[#1fe01f] text-2xl font-syne font-bold">{val}</p>
                      <p className="text-slate-500 text-xs uppercase tracking-widest">{label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dashboard preview */}
            <div className="fade-up delay-5 relative">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-[rgba(31,224,31,0.2)] to-transparent blur-2xl" />
              <div className="relative border border-[rgba(31,224,31,0.2)] rounded-2xl bg-[rgba(17,33,17,0.8)] backdrop-blur overflow-hidden shadow-2xl">
                <div className="px-5 py-4 border-b border-[rgba(31,224,31,0.1)] flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/60" />
                    <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
                    <div className="w-3 h-3 rounded-full bg-[rgba(31,224,31,0.6)]" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#1fe01f] animate-pulse" />
                    <span className="text-xs text-[#1fe01f] font-syne">LIVE</span>
                  </div>
                </div>
                <div className="p-5 space-y-4">
                  <div className="flex justify-between items-end h-32 gap-1.5 px-2">
                    {chartHeights.map((h, i) => (
                      <div key={i} className="flex-1 rounded-t-sm transition-all"
                        style={{ height: `${h}%`, background: `rgba(31,224,31,${0.2 + i * 0.06})` }} />
                    ))}
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-600 px-2 font-syne">
                    {["Mon","Tue","Wed","Thu"].map(d => <span key={d}>{d}</span>)}
                    <span className="text-[#1fe01f]">Fri</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    <div className="bg-[rgba(31,224,31,0.1)] border border-[rgba(31,224,31,0.2)] rounded-lg p-3 text-center">
                      <p className="text-[#1fe01f] font-syne font-bold text-lg">+12.4%</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Yield Est.</p>
                    </div>
                    <div className="bg-slate-800/40 border border-slate-700/40 rounded-lg p-3 text-center">
                         <p className="text-[#1fe01f] font-syne font-bold text-lg">positive</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Sentiment</p>
                    </div>
                    <div className="bg-slate-800/40 border border-slate-700/40 rounded-lg p-3 text-center">
                      <p className="text-slate-100 font-syne font-bold text-lg">NSE 20</p>
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Index</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ticker */}
        <div className="ticker-wrap bg-[rgba(31,224,31,0.05)] border-y border-[rgba(31,224,31,0.1)] py-3">
          <div className="ticker-inner whitespace-nowrap">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, i) => (
              <span key={i} className="inline-flex items-center">
                <span className="text-xs font-syne text-[rgba(31,224,31,0.7)] tracking-wider px-8">{item}</span>
                <span className="text-xs text-slate-500 px-2">▸</span>
              </span>
            ))}
          </div>
        </div>

        {/* Features */}
        <section className="max-w-7xl mx-auto px-6 py-24">
          <div className="text-center mb-16">
            <p className="text-[#1fe01f] text-xs font-syne font-bold uppercase tracking-widest mb-3">What EcoBuzz Does</p>
            <h2 className="font-syne font-extrabold text-4xl lg:text-5xl text-white">Four powerful modules.<br/>One unified platform.</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {MODULES.map((mod) => (
              <Link key={mod.href} href={mod.href}
                className="card-glow group relative border border-[rgba(31,224,31,0.15)] rounded-2xl bg-[rgba(17,33,17,0.6)] p-8 transition-all duration-300 hover:border-[rgba(31,224,31,0.4)] hover:-translate-y-1">
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[rgba(31,224,31,0.4)] to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-t-2xl" />
                <div className="flex items-start justify-between mb-6">
                  <div className="w-12 h-12 rounded-xl bg-[rgba(31,224,31,0.1)] border border-[rgba(31,224,31,0.2)] flex items-center justify-center">
                    {mod.icon}
                  </div>
                    <span className="text-[rgba(31,224,31,0.5)] group-hover:text-[#1fe01f] transition-colors font-syne text-sm">→</span>
                </div>
                <h3 className="font-syne font-bold text-xl text-white mb-2">{mod.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{mod.desc}</p>
                <div className="mt-4 flex gap-2 flex-wrap">
                  {mod.tags.map(tag => (
                    <span key={tag} className="text-[10px] bg-[rgba(31,224,31,0.1)] text-[#1fe01f] border border-[rgba(31,224,31,0.2)] px-2 py-1 rounded font-syne">{tag}</span>
                  ))}
                </div>
              </Link>
            ))}

          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
