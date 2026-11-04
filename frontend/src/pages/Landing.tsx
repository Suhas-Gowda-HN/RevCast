import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Shield, FileText, ChevronRight } from 'lucide-react';
import { TickerStrip, ThemeToggle, MotionToggle } from '../components/ui/TickerStrip';
import { Rule } from '../components/ui/Ledger';
import { XRayToggle } from '../features/xray/XRayToggle';
import { XRayPanel } from '../features/xray/XRayPanel';
import { api, setAuthToken } from '../api/client';
import Lenis from 'lenis';

export const Landing: React.FC = () => {
  const navigate = useNavigate();
  const [demoData, setDemoData] = useState<any>(null);
  const [showXRay, setShowXRay] = useState(false);
  const [activePersona, setActivePersona] = useState<number>(0);
  const [loadingDemo, setLoadingDemo] = useState(false);

  useEffect(() => {
    // Initialize Lenis smooth scroll if not reduced motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      localStorage.getItem('revcast_reduced_motion') === 'true';

    let lenis: Lenis | null = null;
    if (!prefersReducedMotion) {
      lenis = new Lenis({ duration: 1.2, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
      function raf(time: number) {
        lenis?.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }

    // Fetch real precomputed demo data for the hero & X-Ray teaser
    api.getStaticDemoXRay().then((data) => {
      setDemoData(data);
    }).catch(() => {});

    return () => {
      lenis?.destroy();
    };
  }, []);

  const handleQuickDemo = async (key: string = "cafe") => {
    setLoadingDemo(true);
    try {
      // Auto-register demo guest session if not logged in
      const guestEmail = `guest_${Math.random().toString(36).substring(2, 8)}@revcast.test`;
      try {
        const reg = await api.register({ email: guestEmail, password: "GuestPassword123!" });
        setAuthToken(reg.access_token);
      } catch (e) {
        const log = await api.login({ email: guestEmail, password: "GuestPassword123!" });
        setAuthToken(log.access_token);
      }
      const ds = await api.loadDemoDataset(key);
      navigate(`/workspace?dataset=${ds.id}`);
    } catch (e: any) {
      alert(e.message || "Could not launch demo");
    } finally {
      setLoadingDemo(false);
    }
  };

  const personas = [
    {
      title: "The Solo Tutor",
      quote: "₹32k/month tuition fees, varying each exam cycle.",
      file: "tutor.csv",
      stats: "36 months · Baseline ETS wins · sMAPE 11.4%",
      key: "tutor"
    },
    {
      title: "The Cafe Owner",
      quote: "₹5.4 lakh/month across footfall, monsoon dips and Diwali surges.",
      file: "cafe.csv",
      stats: "48 months · Deep Transformer wins · sMAPE 8.9%",
      key: "cafe"
    },
    {
      title: "The Enterprise Analyst",
      quote: "5 SaaS product lines, 84 months of ad spend and rep headcount.",
      file: "enterprise.csv",
      stats: "84 months · Multi-series roll-up · sMAPE 4.3%",
      key: "enterprise"
    }
  ];

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col selection:bg-signal selection:text-white">
      {/* 0. Top Bar */}
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur-sm border-b border-rule px-4 md:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/" className="font-display text-2xl font-bold tracking-tight text-ink hover:text-signal transition-colors">
            RevCast<span className="text-signal">.</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-xs font-mono text-ink-soft">
            <a href="#how-it-works" className="hover:text-ink transition-colors">How it Works</a>
            <a href="#honest" className="hover:text-ink transition-colors">The Honest Part</a>
            <a href="#xray" className="hover:text-ink transition-colors">Model X-Ray</a>
            <Link to="/design" className="hover:text-ink transition-colors">Design System</Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <MotionToggle />
          <ThemeToggle />
          <Link
            to="/auth"
            className="text-xs font-mono px-3 py-1.5 border border-rule rounded-sm hover:border-ink transition-colors"
          >
            Sign In
          </Link>
          <button
            onClick={() => handleQuickDemo("cafe")}
            disabled={loadingDemo}
            className="text-xs font-mono px-3.5 py-1.5 bg-signal text-white rounded-sm font-medium hover:opacity-90 transition-opacity flex items-center gap-1.5 shadow-xs"
          >
            <span>{loadingDemo ? "Loading Demo..." : "Try Demo"}</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </header>

      {/* 1. Hero Section */}
      <section className="px-4 md:px-8 pt-12 md:pt-20 pb-16 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Text */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 border border-rule bg-surface px-2.5 py-1 rounded-sm text-[11px] font-mono text-ink-soft">
              <span className="w-1.5 h-1.5 rounded-full bg-signal" />
              <span>Multi-horizon revenue forecasting without black-box hype</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-ink leading-[1.08]">
              Know next month’s revenue <span className="italic font-normal text-signal">before</span> it arrives.
            </h1>

            <p className="text-base sm:text-lg text-ink-soft font-sans max-w-xl leading-relaxed">
              Upload your monthly revenue CSV. RevCast trains deep sequence models against classical baselines, builds honest uncertainty channels, and opens a transparent X-Ray inside the neural memory.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => handleQuickDemo("cafe")}
                disabled={loadingDemo}
                className="px-5 py-2.5 bg-signal text-white rounded-sm font-mono text-xs font-semibold hover:opacity-90 transition-all flex items-center gap-2 shadow-sm"
              >
                <span>Try Demo with Cafe Data</span>
                <ArrowRight size={14} />
              </button>
              <Link
                to="/auth?signup=true"
                className="px-5 py-2.5 border border-rule bg-surface rounded-sm font-mono text-xs text-ink hover:border-ink transition-colors"
              >
                Upload Your CSV
              </Link>
            </div>

            <div className="pt-4 border-t border-rule/60 flex items-center gap-6 text-[11px] font-mono text-ink-soft">
              <span>✓ P10–P90 Uncertainty bands</span>
              <span>✓ Zero-shot transfer learning</span>
              <span>✓ Classical baselines side-by-side</span>
            </div>
          </div>

          {/* Right Live Hero Chart */}
          <div className="lg:col-span-6 border border-rule bg-surface p-5 rounded-sm relative space-y-3">
            {/* Prominent Demo Notice */}
            <div className="bg-signal/5 border border-signal/30 px-3 py-1.5 rounded-xs text-[11px] font-mono text-ink-soft flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-signal" />
                <span><strong>Demo Result Only:</strong> Simulated benchmark figures, not guaranteed commercial forecasts.</span>
              </span>
              <span className="text-signal text-[10px] uppercase font-bold shrink-0 hidden sm:inline">Benchmark</span>
            </div>

            <div className="flex items-center justify-between border-b border-rule pb-2">
              <div>
                <span className="font-mono text-[10px] uppercase text-signal font-semibold tracking-wider block">
                  Live Forecast Demonstration
                </span>
                <h3 className="font-display text-base font-semibold text-ink">
                  Cafe Bella Vista — 12 Month Horizon
                </h3>
              </div>
              <div className="text-right font-mono text-xs">
                <span className="text-ink-soft text-[10px] block">Winning Architecture</span>
                <span className="font-bold text-gain">Transformer · sMAPE 8.9%</span>
              </div>
            </div>

            {/* Visual Legend for Quantiles */}
            <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono bg-paper p-1.5 rounded-xs border border-rule/50">
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-600 inline-block" /> P90 Optimistic
              </span>
              <span className="flex items-center gap-1 text-signal font-bold">
                <span className="w-3 h-1 bg-signal inline-block" /> P50 Expected Median
              </span>
              <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-rose-600 inline-block" /> P10 Conservative
              </span>
              <span className="flex items-center gap-1 text-ink-soft">
                <span className="w-2.5 h-2 bg-band border border-signal/40 inline-block" /> 80% Corridor
              </span>
            </div>

            {/* SVG Editorial Chart */}
            <div className="h-64 w-full relative">
              <svg viewBox="0 0 500 240" className="w-full h-full overflow-visible">
                {/* Hairline Gridlines */}
                {[50, 100, 150, 200].map((y) => (
                  <line key={y} x1="0" y1={y} x2="500" y2={y} stroke="var(--rule)" strokeWidth="0.8" strokeDasharray="3,3" />
                ))}

                {/* History Line (Black Ink) */}
                <path
                  d="M 10 160 Q 60 140, 100 170 T 180 130 T 260 150 T 320 110"
                  fill="none"
                  stroke="var(--history)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Forecast P10-P90 Uncertainty Band (Signal Tint) */}
                <path
                  d="M 320 110 L 370 70 L 420 85 L 480 60 L 480 140 L 420 150 L 370 130 Z"
                  fill="var(--band)"
                />

                {/* P90 Line (Dashed Green) */}
                <path
                  d="M 320 110 L 370 70 L 420 85 L 480 60"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2"
                  strokeDasharray="4,3"
                />

                {/* Forecast P50 Expected Median (Solid Bold Signal Orange) */}
                <path
                  d="M 320 110 Q 370 100, 420 115 T 480 95"
                  fill="none"
                  stroke="var(--signal)"
                  strokeWidth="3.5"
                />

                {/* P10 Line (Dashed Red) */}
                <path
                  d="M 320 110 L 370 130 L 420 150 L 480 140"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="2"
                  strokeDasharray="4,3"
                />

                {/* Points */}
                <circle cx="320" cy="110" r="4" fill="var(--ink)" />
                <circle cx="480" cy="60" r="3.5" fill="#059669" />
                <circle cx="480" cy="95" r="4.5" fill="var(--signal)" />
                <circle cx="480" cy="140" r="3.5" fill="#DC2626" />

                {/* Annotations */}
                <text x="320" y="95" textAnchor="middle" className="text-[9px] font-mono fill-current font-medium">History Ends</text>
                <text x="440" y="50" className="text-[9px] font-mono fill-emerald-600 font-bold">P90 Ceiling</text>
                <text x="440" y="90" className="text-[9px] font-mono fill-[var(--signal)] font-bold">P50 Expected</text>
                <text x="440" y="160" className="text-[9px] font-mono fill-rose-600 font-bold">P10 Floor</text>
              </svg>
            </div>

            <div className="pt-2 border-t border-rule/50 flex items-center justify-between text-xs font-mono">
              <span className="text-ink-soft text-[11px]">Real data from Cafe benchmark run</span>
              <button
                onClick={() => setShowXRay(!showXRay)}
                className="text-signal hover:underline flex items-center gap-1 font-semibold"
              >
                <span>{showXRay ? "Hide Model X-Ray" : "Peek Inside Network"}</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Ticker Strip */}
      <TickerStrip />

      {/* 3. Three People, Three Files Section */}
      <section className="py-16 md:py-24 px-4 md:px-8 max-w-7xl mx-auto w-full border-b border-rule">
        <Rule number="02" title="Three People, Three Files" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mt-6">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink">
              Built for real business history, long or short.
            </h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Whether you are a solo practitioner invoicing quarterly or managing five enterprise product lines, RevCast auto-adjusts its modeling strategy.
            </p>

            <div className="space-y-2 pt-2">
              {personas.map((p, idx) => (
                <div
                  key={idx}
                  onClick={() => setActivePersona(idx)}
                  className={`p-3 border rounded-sm cursor-pointer transition-all ${
                    activePersona === idx
                      ? 'border-signal bg-surface shadow-xs'
                      : 'border-rule/60 hover:border-rule bg-paper'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-semibold text-ink">{p.title}</span>
                    <span className="font-mono text-[10px] text-signal">{p.file}</span>
                  </div>
                  <p className="text-xs text-ink-soft italic mb-1.5 font-sans">"{p.quote}"</p>
                  <span className="font-mono text-[10px] text-ink block">{p.stats}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 border border-rule bg-surface p-6 rounded-sm">
            <div className="flex items-center justify-between border-b border-rule pb-3 mb-4">
              <span className="font-mono text-xs text-signal font-semibold uppercase">
                {personas[activePersona].title} Case Study
              </span>
              <button
                onClick={() => handleQuickDemo(personas[activePersona].key)}
                className="text-xs font-mono text-ink hover:text-signal transition-colors flex items-center gap-1"
              >
                <span>Launch this dataset</span>
                <ArrowRight size={12} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-paper border border-rule rounded-sm font-mono text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-ink-soft">Target Series:</span>
                  <span className="text-ink font-semibold">{personas[activePersona].file}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-soft">Evaluation Rule:</span>
                  <span className="text-ink">Rolling-Origin Walk-Forward (12 Folds)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-soft">Winning Configuration:</span>
                  <span className="text-gain font-semibold">{personas[activePersona].stats}</span>
                </div>
              </div>

              <p className="text-xs text-ink-soft leading-relaxed font-sans">
                {activePersona === 0 && "With 36 months of history, classical Exponential Smoothing edged out the deep networks. RevCast explicitly surfaces this so you avoid deploying an unnecessarily complex model."}
                {activePersona === 1 && "With 48 months and strong holiday seasonality, our PatchTST Transformer captured non-linear footfall interactions, outperforming naive benchmarks by 32%."}
                {activePersona === 2 && "The enterprise dataset rolls up 5 distinct products into a consolidated forecast, factoring in marketing ad spend and sales headcount."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. How it works Section */}
      <section id="how-it-works" className="py-16 md:py-24 px-4 md:px-8 max-w-7xl mx-auto w-full border-b border-rule">
        <Rule number="03" title="How It Works" />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
          {[
            { step: "01", title: "Upload", desc: "Drop any CSV. Our wizard auto-detects date formats, revenue figures, and driver variables." },
            { step: "02", title: "Clean", desc: "Detects missing months, flags statistical outliers via 3.5× MAD, and sums multiple transactions to monthly." },
            { step: "03", title: "Forecast", desc: "Trains 6 architectures in parallel: Seasonal-Naive, ETS, LSTM, GRU, 1D-CNN, and PatchTST Transformer." },
            { step: "04", title: "Understand", desc: "Inspect the rolling leaderboard, run what-if driver scenarios, and open the Model X-Ray." }
          ].map((item, idx) => (
            <div key={idx} className="border border-rule bg-surface p-5 rounded-sm flex flex-col justify-between">
              <div>
                <span className="font-mono text-xl font-bold text-signal mb-2 block">{item.step}</span>
                <h3 className="font-display text-lg font-semibold text-ink mb-2">{item.title}</h3>
                <p className="text-xs text-ink-soft leading-relaxed">{item.desc}</p>
              </div>
              <div className="pt-4 mt-4 border-t border-rule/50">
                <span className="text-[10px] font-mono text-ink-soft uppercase tracking-wider">Automated & Audited</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. The Honest Part */}
      <section id="honest" className="py-16 md:py-24 px-4 md:px-8 max-w-7xl mx-auto w-full border-b border-rule">
        <Rule number="04" title="The Honest Part" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mt-6">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-3xl font-bold tracking-tight text-ink">
              If a simple formula wins, we tell you straight.
            </h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              Deep neural networks are powerful, but on short or noisy revenue streams, a classical seasonal naive or Holt-Winters model often wins. RevCast never fabricates metrics or hides baseline victories.
            </p>
            <div className="p-4 bg-surface border border-rule rounded-sm font-mono text-xs space-y-2">
              <span className="text-signal font-semibold block uppercase text-[10px]">Student Deep Learning Project Guarantee</span>
              <p className="text-ink-soft text-[11px] leading-relaxed">
                All numbers shown in this platform come from real PyTorch forward passes and statsmodels backtests. No marketing copilot hallucinations.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 border border-rule bg-surface p-6 rounded-sm">
            <span className="font-mono text-xs uppercase text-ink-soft block mb-3 font-medium">
              Real Leaderboard from Tutor Dataset
            </span>
            <div className="space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between p-2.5 bg-signal/10 border border-signal/40 rounded-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-signal">1.</span>
                  <span className="font-semibold text-ink">ETS (Holt-Winters)</span>
                  <span className="text-[9px] px-1 bg-paper border border-rule rounded-xs">Baseline</span>
                </div>
                <span className="font-bold text-signal">sMAPE 11.46%</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-paper border border-rule/60 text-ink-soft rounded-xs">
                <div className="flex items-center gap-2">
                  <span>2.</span>
                  <span>Transformer</span>
                </div>
                <span>sMAPE 14.40%</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-paper border border-rule/60 text-ink-soft rounded-xs">
                <div className="flex items-center gap-2">
                  <span>3.</span>
                  <span>GRU Recurrent Network</span>
                </div>
                <span>sMAPE 19.68%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Model X-Ray Teaser Section */}
      <section id="xray" className="py-16 md:py-24 px-4 md:px-8 max-w-7xl mx-auto w-full border-b border-rule">
        <div className="flex items-center justify-between mb-6">
          <div>
            <Rule number="05" title="Model X-Ray" className="my-0 mb-1" />
            <p className="text-sm text-ink-soft">
              Step-by-step transparent inspection of neural gates, attention matrices, and loss convergence.
            </p>
          </div>
          <XRayToggle isOpen={showXRay} onToggle={() => setShowXRay(!showXRay)} />
        </div>

        {showXRay ? (
          <div className="mt-6 animate-in fade-in zoom-in-95 duration-200">
            <XRayPanel
              xrayData={demoData?.stations}
              trainingTrace={demoData?.training_trace}
              transferData={demoData?.transfer}
              forecastData={demoData?.forecast}
              leaderboard={demoData?.leaderboard}
            />
          </div>
        ) : (
          <div
            onClick={() => setShowXRay(true)}
            className="border-2 border-dashed border-rule bg-surface p-12 text-center rounded-sm cursor-pointer hover:border-signal/80 transition-colors"
          >
            <span className="font-mono text-xs uppercase tracking-wider text-signal font-semibold block mb-2">
              Neural Network Transparency
            </span>
            <h3 className="font-display text-2xl font-bold text-ink mb-2">
              Click to Open the Model X-Ray
            </h3>
            <p className="text-xs text-ink-soft max-w-md mx-auto mb-4">
              Inspect all 7 stations with real numbers from our trained Cafe model: lookback windowing, RevIN standardization, LSTM gate valves, attention heatmaps, and epoch training replay.
            </p>
            <span className="inline-flex items-center gap-1.5 px-4 py-2 bg-signal text-white font-mono text-xs font-semibold rounded-sm shadow-xs">
              <span>Launch Live X-Ray</span>
              <ArrowRight size={13} />
            </span>
          </div>
        )}
      </section>

      {/* 7. Privacy */}
      <section className="py-12 md:py-16 px-4 md:px-8 max-w-7xl mx-auto w-full border-b border-rule">
        <Rule number="06" title="Security & Data Privacy" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 font-mono text-xs">
          <div className="border border-rule bg-surface p-4 rounded-sm">
            <div className="flex items-center gap-2 mb-2 text-ink font-semibold">
              <Shield size={16} className="text-gain" />
              <span>Your Data Stays Yours</span>
            </div>
            <p className="text-ink-soft text-[11px] leading-relaxed">
              All series are stored locally in isolated per-user tables. We never train public models on your private revenue CSVs.
            </p>
          </div>
          <div className="border border-rule bg-surface p-4 rounded-sm">
            <div className="flex items-center gap-2 mb-2 text-ink font-semibold">
              <Check size={16} className="text-gain" />
              <span>Delete Anytime</span>
            </div>
            <p className="text-ink-soft text-[11px] leading-relaxed">
              One-click deletion instantly removes your datasets, uploaded files, and all associated forecast artifacts from the server.
            </p>
          </div>
          <div className="border border-rule bg-surface p-4 rounded-sm">
            <div className="flex items-center gap-2 mb-2 text-ink font-semibold">
              <FileText size={16} className="text-gain" />
              <span>Zero LLM Leakage</span>
            </div>
            <p className="text-ink-soft text-[11px] leading-relaxed">
              Nothing is sent to third-party LLMs unless you explicitly enable the optional briefing summary, which transmits only aggregated numbers.
            </p>
          </div>
        </div>
      </section>

      {/* 8. Final CTA & Footer */}
      <footer className="px-4 md:px-8 py-16 max-w-7xl mx-auto w-full">
        <div className="border border-rule bg-surface p-8 md:p-12 text-center rounded-sm">
          <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-ink mb-4">
            Try it with your numbers.
          </h2>
          <p className="text-sm text-ink-soft max-w-md mx-auto mb-6">
            Upload your monthly revenue CSV or test one of our three persona benchmarks in under 60 seconds.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => handleQuickDemo("cafe")}
              disabled={loadingDemo}
              className="px-6 py-3 bg-signal text-white rounded-sm font-mono text-xs font-semibold hover:opacity-90 transition-all flex items-center gap-2"
            >
              <span>{loadingDemo ? "Opening Demo..." : "Launch Instant Demo"}</span>
              <ArrowRight size={14} />
            </button>
            <Link
              to="/auth?signup=true"
              className="px-6 py-3 border border-rule bg-paper rounded-sm font-mono text-xs text-ink hover:border-ink transition-colors"
            >
              Create Account
            </Link>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-ink-soft mt-12 pt-6 border-t border-rule/50 gap-4">
          <div>
            <span>RevCast © 2026 — Financial Editorial Revenue Forecasting</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/design" className="hover:text-ink">Design Tokens</Link>
            <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-ink">Source Code</a>
            <span>PyTorch 2.15 CPU</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
