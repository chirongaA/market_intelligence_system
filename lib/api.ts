// ─── EcoBuzz API client ────────────────────────────────────────────────────
// Update API_BASE_URL with your ngrok URL after starting the Colab backend.

export const ECOBUZZ_CONFIG = {
  API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3000",
  TIMEOUT_MS: 30000,
};

export async function apiCall(endpoint: string, options: RequestInit = {}) {
  const url = `${ECOBUZZ_CONFIG.API_BASE_URL}${endpoint}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ECOBUZZ_CONFIG.TIMEOUT_MS);

  try {
    const resp = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "ngrok-skip-browser-warning": "true",
        ...(options.headers || {}),
      },
    });
    clearTimeout(timeout);
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ error: resp.statusText }));
      throw new Error((err as any).error || `HTTP ${resp.status}`);
    }
    return await resp.json();
  } catch (e: any) {
    clearTimeout(timeout);
    if (e.name === "AbortError") throw new Error("Request timed out. Is the Colab backend running?");
    throw e;
  }
}

export async function checkApiHealth() {
  try {
    return await apiCall("/health");
  } catch {
    return null;
  }
}

export type HealthData = { status: string; models?: { faq?: boolean; llm?: boolean; finbert?: boolean } } | null;
export type SentimentResult = {
  sentiment: "positive" | "negative" | "neutral";
  confidence: number;
  confidence_pct: string;
  probabilities: { positive: number; negative: number; neutral: number };
  explanation: string;
  recommendation: string;
};
export type Article = {
  title: string;
  sentiment: "positive" | "negative" | "neutral";
  confidence: number;
  confidence_pct: string;
  explanation: string;
  recommendation: string;
  source?: string;
  company?: string;
  date?: string;
};
export type ChatResponse = { answer: string; source?: string; confidence?: number };
export type BondAnalysisResult = {
  doc_type: "PROSPECTUS" | "RESULTS" | "UNKNOWN";
  metrics?: any;
  cash_flows?: any;
  ai_sentiment?: string;
};
