"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, SignInButton, useUser } from "@clerk/nextjs";
import { checkApiHealth, type HealthData } from "@/lib/api";

export default function Navbar() {
  const { isSignedIn, isLoaded } = useUser();
  const pathname = usePathname();
  const [health, setHealth] = useState<HealthData>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    checkApiHealth().then((h) => { setHealth(h); setChecked(true); });
  }, []);

  const online = checked && health?.status === "online";

  const navLinks = [
    { href:"/sentiment", label:"Sentiment" },
    { href:"/bonds",     label:"Bond Analyzer" },
    { href:"/chat",      label:"AI Chat" },
    { href:"/stocks",    label:"Stocks" },
  ];

  return (
    <header className="nav-glass sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="rgba(31,224,31,0.15)" stroke="rgba(31,224,31,0.4)" strokeWidth="1"/>
            <polyline points="6,22 12,14 18,18 26,8" stroke="#1fe01f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="26" cy="8" r="2" fill="#1fe01f"/>
          </svg>
          <span className="font-syne font-bold text-xl text-white">EcoBuzz</span>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {navLinks.map(({ href, label }) => (
            <Link key={href} href={href}
              className={`transition-colors ${pathname.startsWith(href) ? "text-[#1fe01f]" : "text-slate-400 hover:text-white"}`}>
              {label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {/* Python ML status — only shown when relevant */}
          {checked && online && (
            <div className="status-online flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium font-syne tracking-wide">
              <span className="relative flex h-2 w-2">
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1fe01f]" style={{ boxShadow:"0 0 6px #1fe01f" }}/>
              </span>
              <span>ML Online</span>
            </div>
          )}

          {/* Auth */}
          {isLoaded && (
            isSignedIn ? (
              <UserButton />
            ) : (
              <SignInButton mode="modal">
                <button className="glow-btn bg-[#1fe01f] text-[#112111] font-syne font-bold text-sm px-4 py-2 rounded-lg hover:brightness-110 transition-all">
                  Sign In →
                </button>
              </SignInButton>
            )
          )}
        </div>
      </div>
    </header>
  );
}