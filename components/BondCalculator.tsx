"use client";

import { useState } from "react";

/* ── Helpers ── */
function fmt(n: number, decimals = 2) {
  if (!isFinite(n)) return "—";
  return n.toLocaleString("en-KE", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}
function fmtKes(n: number) { return isFinite(n) ? `KES ${fmt(n)}` : "—"; }
function parseDate(s: string): Date | null {
  const [d, m, y] = s.split("-").map(Number);
  if (!d || !m || !y) return null;
  return new Date(y, m - 1, d);
}
function daysBetween(a: Date, b: Date) {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

/* ──────────────────────────────────────────────
   STANDARD PRICING CALCULATOR
   Fixed-coupon or Zero-coupon bond
   ────────────────────────────────────────────── */
function StandardCalc() {
  const [couponType, setCouponType] = useState<"fixed" | "zero">("fixed");
  const [taxPaying, setTaxPaying]   = useState(false);
  const [faceValue, setFaceValue]   = useState("");
  const [couponRate, setCouponRate] = useState("");
  const [quotedYield, setQuotedYield] = useState("");
  const [maturity, setMaturity]     = useState("1");
  const [result, setResult]         = useState<Record<string, number> | null>(null);

  function calculate() {
    const FV  = parseFloat(faceValue)   || 0;
    const CR  = parseFloat(couponRate)  / 100 || 0;
    const QY  = parseFloat(quotedYield) / 100 || 0;
    const T   = parseInt(maturity)      || 1;
    const TAX_RATE = taxPaying ? 0.15 : 0;

    if (couponType === "fixed") {
      const semiCoupon  = FV * CR / 2;
      const semiYield   = QY / 2;
      const n           = T * 2; // periods

      // Price = PV of coupons + PV of face value
      let pvCoupons = 0;
      for (let i = 1; i <= n; i++) {
        pvCoupons += semiCoupon / Math.pow(1 + semiYield, i);
      }
      const pvFace    = FV / Math.pow(1 + semiYield, n);
      const offerPrice = pvCoupons + pvFace;

      const grossCoupon  = FV * CR / 2;
      const taxAmt       = grossCoupon * TAX_RATE;
      const netCoupon    = grossCoupon - taxAmt;
      const discountAmt  = FV - offerPrice;
      const offerPayment = offerPrice / 100 * FV / FV; // per 100
      const totalOffer   = offerPrice;

      setResult({
        offerPrice,
        offerPayment: offerPrice, // per face
        discountAmount: discountAmt,
        grossCoupon,
        taxAmount: taxAmt,
        netCoupon,
        totalOfferPayment: offerPrice,
      });
    } else {
      // Zero coupon
      const offerPrice = FV / Math.pow(1 + QY, T);
      const discountAmt = FV - offerPrice;
      setResult({
        offerPrice,
        offerPayment: offerPrice,
        discountAmount: discountAmt,
        grossCoupon: 0,
        taxAmount: 0,
        netCoupon: 0,
        totalOfferPayment: offerPrice,
      });
    }
  }

  const labelCls = "text-xs text-slate-400 font-syne uppercase tracking-wider mb-1 block";
  const radioCls = "accent-g mr-1.5 cursor-pointer";

  return (
    <div className="space-y-6">
      {/* Coupon type */}
      <div>
        <label className={labelCls}>Bond Type</label>
        <div className="flex gap-6 mt-1">
          <label className="flex items-center text-sm text-slate-300 cursor-pointer">
            <input type="radio" className={radioCls} checked={couponType === "fixed"} onChange={() => setCouponType("fixed")} />
            Fixed Coupon
          </label>
          <label className="flex items-center text-sm text-slate-300 cursor-pointer">
            <input type="radio" className={radioCls} checked={couponType === "zero"} onChange={() => setCouponType("zero")} />
            Zero Coupon
          </label>
        </div>
      </div>

      {/* Tax paying */}
      <div>
        <label className={labelCls}>Tax Paying</label>
        <div className="flex gap-6 mt-1">
          <label className="flex items-center text-sm text-slate-300 cursor-pointer">
            <input type="radio" className={radioCls} checked={taxPaying} onChange={() => setTaxPaying(true)} />
            Yes
          </label>
          <label className="flex items-center text-sm text-slate-300 cursor-pointer">
            <input type="radio" className={radioCls} checked={!taxPaying} onChange={() => setTaxPaying(false)} />
            No
          </label>
        </div>
      </div>

      {/* Inputs grid */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Face Value (KShs)</label>
          <input className="calc-input" placeholder="e.g. 100000" value={faceValue} onChange={e => setFaceValue(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Coupon Rate (%)</label>
          <input className="calc-input" placeholder="e.g. 14.0" value={couponRate}
            onChange={e => setCouponRate(e.target.value)} disabled={couponType === "zero"} />
        </div>
        <div>
          <label className={labelCls}>Quoted Yield (%)</label>
          <input className="calc-input" placeholder="e.g. 13.5" value={quotedYield} onChange={e => setQuotedYield(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Maturity (Years)</label>
          <select className="calc-select" value={maturity} onChange={e => setMaturity(e.target.value)}>
            {[1,2,3,4,5,6,7,8,10,12,15,20,25,30].map(y => (
              <option key={y} value={y}>{y} YR</option>
            ))}
          </select>
        </div>
      </div>

      <button className="btn-primary w-full" onClick={calculate}>Calculate</button>

      {result && (
        <div className="result-section p-5 space-y-0 fade-in">
          <p className="font-syne font-bold text-white text-sm mb-4">Calculation Results</p>
          {[
            { label: "Offer Price (KShs)", value: fmtKes(result.offerPrice), highlight: true },
            { label: "Offer Payment (KShs)", value: fmtKes(result.offerPayment) },
            { label: "Discount Amount (KShs)", value: fmtKes(result.discountAmount) },
            { label: "Gross Coupon (semi-annual)", value: fmtKes(result.grossCoupon) },
            { label: "Tax Amount (KShs)", value: fmtKes(result.taxAmount), note: taxPaying ? "15% WHT" : "Exempt" },
            { label: "Net Coupon (semi-annual)", value: fmtKes(result.netCoupon) },
            { label: "Total Offer Payment (KShs)", value: fmtKes(result.totalOfferPayment), highlight: true },
          ].map((row, i) => (
            <div key={i} className={`cf-row ${row.highlight ? "cf-highlight" : ""}`}>
              <span className={`cf-label ${row.highlight ? "!text-g font-medium" : ""}`}>
                {row.label}
                {row.note && <span className="text-slate-600 text-[10px] ml-2">({row.note})</span>}
              </span>
              <span className="cf-value">{row.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ──────────────────────────────────────────────
   BONDS RE-OPENING CALCULATOR
   Exact interest payment dates, accrued interest
   ────────────────────────────────────────────── */
function ReopeningCalc() {
  const [calculateTax, setCalculateTax] = useState(true);
  const [bondValue, setBondValue]       = useState("");
  const [couponRate, setCouponRate]     = useState("");
  const [quotedYield, setQuotedYield]   = useState("");
  const [maturityDate, setMaturityDate] = useState("");
  const [issueDate, setIssueDate]       = useState("");
  const [lastCoupon, setLastCoupon]     = useState("");
  const [nextCoupon, setNextCoupon]     = useState("");
  const [reopeningDate, setReopeningDate] = useState("");
  const [result, setResult]             = useState<Record<string, number | string> | null>(null);
  const [err, setErr]                   = useState("");

  function calculate() {
    setErr("");
    const FV  = parseFloat(bondValue)   || 0;
    const CR  = parseFloat(couponRate)  / 100;
    const QY  = parseFloat(quotedYield) / 100;
    const TAX = calculateTax ? 0.15 : 0;

    const dMaturity   = parseDate(maturityDate);
    const dIssue      = parseDate(issueDate);
    const dLastCoupon = parseDate(lastCoupon);
    const dNextCoupon = parseDate(nextCoupon);
    const dReopening  = parseDate(reopeningDate);

    if (!dMaturity || !dIssue || !dLastCoupon || !dNextCoupon || !dReopening || !FV || !CR || !QY) {
      setErr("Please fill in all fields with valid values.");
      return;
    }

    // Accrued interest = coupon × (days since last coupon / days in coupon period)
    const daysSinceLast   = daysBetween(dLastCoupon, dReopening);
    const couponPeriodDays = daysBetween(dLastCoupon, dNextCoupon);
    const accruedInterest = (FV * CR / 2) * (daysSinceLast / couponPeriodDays);
    const taxOnAccrued    = accruedInterest * TAX;
    const netAccrued      = accruedInterest - taxOnAccrued;

    // Clean price via DCF from re-opening date
    const semiYield = QY / 2;
    // Remaining coupon dates from next coupon to maturity
    let remainingPeriods = 0;
    const tempDate = new Date(dNextCoupon);
    while (tempDate <= dMaturity) {
      remainingPeriods++;
      tempDate.setMonth(tempDate.getMonth() + 6);
    }

    const semiCoupon = FV * CR / 2;
    // Fraction of period from re-opening to next coupon
    const w = 1 - daysSinceLast / couponPeriodDays;

    let cleanPrice = 0;
    for (let k = 0; k < remainingPeriods; k++) {
      cleanPrice += semiCoupon / Math.pow(1 + semiYield, k + w);
    }
    cleanPrice += FV / Math.pow(1 + semiYield, remainingPeriods - 1 + w);

    const cleanPricePer100 = (cleanPrice / FV) * 100;
    const dirtyPrice       = cleanPrice + accruedInterest;
    const dirtyPricePer100 = (dirtyPrice / FV) * 100;
    const amountToPay      = dirtyPrice - netAccrued;

    setResult({
      accruedInterest,
      taxOnAccrued,
      netAccrued,
      cleanPrice: cleanPricePer100,
      dirtyPrice: dirtyPricePer100,
      amountToPay,
      daysSinceLast,
      couponPeriodDays,
    });
  }

  const labelCls = "text-xs text-slate-400 font-syne uppercase tracking-wider mb-1 block";

  return (
    <div className="space-y-6">
      {/* Tax */}
      <div>
        <label className={labelCls}>Calculate Tax</label>
        <div className="flex gap-6 mt-1">
          <label className="flex items-center text-sm text-slate-300 cursor-pointer">
            <input type="radio" className="accent-g mr-1.5" checked={calculateTax} onChange={() => setCalculateTax(true)} />
            Yes (15% WHT)
          </label>
          <label className="flex items-center text-sm text-slate-300 cursor-pointer">
            <input type="radio" className="accent-g mr-1.5" checked={!calculateTax} onChange={() => setCalculateTax(false)} />
            No
          </label>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Bond Value (KShs)</label>
          <input className="calc-input" placeholder="e.g. 1000000" value={bondValue} onChange={e => setBondValue(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Coupon Rate (%)</label>
          <input className="calc-input" placeholder="e.g. 14.0" value={couponRate} onChange={e => setCouponRate(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Your Quoted Yield (%)</label>
          <input className="calc-input" placeholder="e.g. 13.5" value={quotedYield} onChange={e => setQuotedYield(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Maturity Date (dd-mm-yyyy)</label>
          <input className="calc-input" placeholder="dd-mm-yyyy" value={maturityDate} onChange={e => setMaturityDate(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Issue Date (dd-mm-yyyy)</label>
          <input className="calc-input" placeholder="dd-mm-yyyy" value={issueDate} onChange={e => setIssueDate(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Last Coupon Payment Date</label>
          <input className="calc-input" placeholder="dd-mm-yyyy" value={lastCoupon} onChange={e => setLastCoupon(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Next Coupon Payment Date</label>
          <input className="calc-input" placeholder="dd-mm-yyyy" value={nextCoupon} onChange={e => setNextCoupon(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Re-Opening Date</label>
          <input className="calc-input" placeholder="dd-mm-yyyy" value={reopeningDate} onChange={e => setReopeningDate(e.target.value)} />
        </div>
      </div>

      {err && <p className="text-red-400 text-xs">{err}</p>}

      <button className="btn-primary w-full" onClick={calculate}>Calculate</button>

      {result && (
        <div className="result-section p-5 space-y-0 fade-in">
          <p className="font-syne font-bold text-white text-sm mb-4">Re-Opening Results</p>
          {[
            { label: `Days Since Last Coupon`, value: `${result.daysSinceLast} days` },
            { label: `Coupon Period (days)`, value: `${result.couponPeriodDays} days` },
            { label: "Accrued Interest (KShs)", value: fmtKes(result.accruedInterest as number) },
            { label: `WHT on Accrued (${calculateTax ? "15%" : "0%"})`, value: fmtKes(result.taxOnAccrued as number) },
            { label: "Net Accrued Interest", value: fmtKes(result.netAccrued as number) },
            { label: "Clean Price (Per KShs 100)", value: `KShs ${fmt(result.cleanPrice as number)}`, highlight: true },
            { label: "Dirty Price (Per KShs 100)", value: `KShs ${fmt(result.dirtyPrice as number)}`, highlight: true },
            { label: "Amount to Pay (KShs)", value: fmtKes(result.amountToPay as number), highlight: true },
          ].map((row, i) => (
            <div key={i} className={`cf-row ${row.highlight ? "cf-highlight" : ""}`}>
              <span className={`cf-label ${row.highlight ? "!text-g font-medium" : ""}`}>{row.label}</span>
              <span className="cf-value">{row.value as string}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Main export ── */
export default function BondCalculator() {
  const [tab, setTab] = useState<"standard" | "reopening">("standard");

  return (
    <div className="result-section p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-8 h-8 rounded-lg bg-g/15 border border-g/25 flex items-center justify-center">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1fe01f" strokeWidth="2">
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8m-4-4v4" />
          </svg>
        </div>
        <p className="font-syne font-bold text-white text-lg">Bond Pricing Calculator</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-g/5 border border-g/10 rounded-xl p-1 mb-6">
        {(["standard","reopening"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-syne font-bold transition-all ${
              tab === t
                ? "bg-g text-gd shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {t === "standard" ? "Standard Pricing" : "Re-Opening"}
          </button>
        ))}
      </div>

      {tab === "standard" ? <StandardCalc /> : <ReopeningCalc />}
    </div>
  );
}
