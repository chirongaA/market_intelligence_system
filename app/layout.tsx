import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "EcoBuzz — AI Investment Intelligence for Kenya",
  description: "FinBERT sentiment analysis, CBK bond intelligence, stock prediction, and AI advisor for NSE investors.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark">
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            href="https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,400&family=DM+Mono:wght@400;500&display=swap"
            rel="stylesheet"
          />
        </head>
        <body className="min-h-screen overflow-x-hidden">{children}</body>
      </html>
    </ClerkProvider>
  );
}
