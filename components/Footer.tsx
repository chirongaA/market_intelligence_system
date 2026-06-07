import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-[rgba(31,224,31,0.1)] bg-[rgba(17,33,17,0.5)] py-10 px-6">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="font-syne font-bold text-white">EcoBuzz</span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-500 text-sm">AI Investment Intelligence for Kenya</span>
        </div>
        <div className="flex gap-6 text-slate-500 text-xs">
          <Link href="/sentiment" className="hover:text-[#1fe01f] transition-colors">Sentiment</Link>
          <Link href="/bonds" className="hover:text-[#1fe01f] transition-colors">Bonds</Link>
          <Link href="/chat" className="hover:text-[#1fe01f] transition-colors">Chatbot</Link>
          <Link href="/stocks" className="hover:text-[#1fe01f] transition-colors">Stocks</Link>
        </div>
        <p className="text-slate-600 text-xs">© 2026 EcoBuzz | Educational purposes only</p>
      </div>
    </footer>
  );
}
