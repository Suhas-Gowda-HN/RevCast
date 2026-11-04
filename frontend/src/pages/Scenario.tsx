import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { SlidersHorizontal, ArrowLeft, RefreshCw, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { Figure } from '../components/ui/Figure';
import { Stat } from '../components/ui/Stat';
import { Odometer, ThemeToggle } from '../components/ui/TickerStrip';

export const Scenario: React.FC = () => {
  const [searchParams] = useSearchParams();
  const forecastId = searchParams.get('forecast');

  const [forecast, setForecast] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Scenario driver adjustments
  const [promoMonths, setPromoMonths] = useState(3);
  const [priceChangePct, setPriceChangePct] = useState(10);
  const [scenarioRes, setScenarioRes] = useState<any>(null);
  const [computing, setComputing] = useState(false);

  useEffect(() => {
    if (forecastId) {
      api.getForecast(forecastId).then((fc) => {
        setForecast(fc);
        triggerScenario(fc.id, promoMonths, priceChangePct);
      }).finally(() => setLoading(false));
    }
  }, [forecastId]);

  const triggerScenario = async (id: string, promo: number, price: number) => {
    setComputing(true);
    try {
      // Create future driver change arrays of length 12
      const promoArray = Array.from({ length: 12 }, (_, i) => (i < promo ? 1 : 0));
      const priceArray = Array.from({ length: 12 }, () => price / 100);

      const res = await api.runScenario(id, {
        promo: promoArray,
        price: priceArray
      });
      setScenarioRes(res);
    } catch (e) {
      console.error(e);
    } finally {
      setComputing(false);
    }
  };

  const handlePromoChange = (val: number) => {
    setPromoMonths(val);
    if (forecast) triggerScenario(forecast.id, val, priceChangePct);
  };

  const handlePriceChange = (val: number) => {
    setPriceChangePct(val);
    if (forecast) triggerScenario(forecast.id, promoMonths, val);
  };

  if (loading || !forecast) {
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center font-mono text-xs">
        Loading Scenario Workspace...
      </div>
    );
  }

  const baselinePts = forecast.forecasts[forecast.best_model] || [];
  const scenarioPts = scenarioRes?.scenario_forecast || [];

  const chartData = baselinePts.map((b: any, idx: number) => ({
    date: b.date,
    baseline: b.p50,
    scenario: scenarioPts[idx]?.p50 || b.p50
  }));

  const deltaTotal = scenarioRes?.delta_total || 0;
  const deltaPct = scenarioRes?.delta_pct || 0;

  return (
    <div className="min-h-screen bg-paper text-ink p-4 md:p-8 flex flex-col justify-between max-w-6xl mx-auto w-full selection:bg-signal selection:text-white">
      <header className="flex items-center justify-between border-b border-rule pb-4 mb-8">
        <div className="flex items-center gap-4">
          <Link to={`/workspace?dataset=${forecast.job_id}`} className="text-xs font-mono text-ink-soft hover:text-signal flex items-center gap-1">
            <ArrowLeft size={13} />
            <span>Return to Workspace</span>
          </Link>
          <div className="h-4 w-[1px] bg-rule" />
          <h1 className="font-display text-xl font-bold text-ink flex items-center gap-2">
            <SlidersHorizontal size={18} className="text-signal" />
            <span>What-If Scenario Simulation</span>
          </h1>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 space-y-6">
        {/* KPI Delta Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Stat
            label="Baseline 12-Month Total"
            value={`₹${((scenarioRes?.baseline_total || 0) / 100000).toFixed(2)} L`}
            sublabel="Unadjusted forecast"
          />
          <Stat
            label="Simulated Scenario Total"
            value={`₹${((scenarioRes?.scenario_total || 0) / 100000).toFixed(2)} L`}
            sublabel="With driver adjustments"
          />
          <div className="border border-rule bg-surface p-5 rounded-sm">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft block mb-1">
              Projected Revenue Delta
            </span>
            <div className="flex items-baseline gap-1">
              <span className={`font-display text-3xl font-bold tabular-nums ${deltaTotal >= 0 ? 'text-gain' : 'text-loss'}`}>
                {deltaTotal >= 0 ? '+' : ''}₹{Math.abs(deltaTotal).toLocaleString()}
              </span>
            </div>
            <div className="mt-2 text-xs font-mono text-ink-soft pt-2 border-t border-rule/50">
              <span className={deltaTotal >= 0 ? 'text-gain font-semibold' : 'text-loss font-semibold'}>
                {deltaTotal >= 0 ? '+' : ''}{deltaPct}% variance
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Controls & Live Comparison Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Column */}
          <div className="lg:col-span-4 border border-rule bg-surface p-5 rounded-sm space-y-6">
            <div className="border-b border-rule pb-3">
              <h3 className="font-display text-base font-bold text-ink">
                Adjust Future Drivers
              </h3>
              <p className="text-xs text-ink-soft mt-0.5">
                Sliders recalculate forward predictions instantly without retraining.
              </p>
            </div>

            {/* Slider 1: Promo Months */}
            <div className="space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-ink font-medium">Promotional Campaign:</span>
                <span className="text-signal font-bold">{promoMonths} Months</span>
              </div>
              <input
                type="range"
                min="0"
                max="12"
                value={promoMonths}
                onChange={(e) => handlePromoChange(Number(e.target.value))}
                className="w-full accent-signal"
              />
              <span className="text-[10px] text-ink-soft block">
                Boosts expected volume by ~15% for designated campaign months.
              </span>
            </div>

            {/* Slider 2: Price / Ad Spend Variance */}
            <div className="space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <span className="text-ink font-medium">Pricing / Ad Spend Delta:</span>
                <span className="text-signal font-bold">{priceChangePct >= 0 ? '+' : ''}{priceChangePct}%</span>
              </div>
              <input
                type="range"
                min="-30"
                max="50"
                value={priceChangePct}
                onChange={(e) => handlePriceChange(Number(e.target.value))}
                className="w-full accent-signal"
              />
              <span className="text-[10px] text-ink-soft block">
                Simulates pricing elasticity and ad budget expansion across the horizon.
              </span>
            </div>

            <div className="p-3 bg-paper border border-rule rounded-sm font-mono text-[11px] text-ink-soft leading-relaxed">
              💡 <strong>Instant Inference:</strong> RevIN normalizes the new feature matrix, feeds it through the trained {forecast.best_model.toUpperCase()} network head, and de-normalizes back to currency in &lt;10ms.
            </div>
          </div>

          {/* Chart Column */}
          <div className="lg:col-span-8">
            <Figure
              number="10"
              title="Scenario vs Baseline Forecast"
              caption="Comparing the baseline expected forecast (black ink) against the adjusted scenario line (signal orange)."
            >
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--rule)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--ink-soft)' }} tickFormatter={(d) => d.substring(5, 7)} />
                    <YAxis tick={{ fontSize: 10, fill: 'var(--ink-soft)' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--rule)', fontSize: '11px' }} />
                    <Line type="monotone" dataKey="baseline" stroke="var(--ink)" strokeWidth={2} dot={{ r: 3 }} name="Baseline P50" />
                    <Line type="monotone" dataKey="scenario" stroke="var(--signal)" strokeWidth={2.5} strokeDasharray="4 2" dot={{ r: 4, fill: 'var(--signal)' }} name="Scenario Adjusted" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Figure>
          </div>
        </div>
      </main>

      <footer className="text-center font-mono text-xs text-ink-soft pt-8 border-t border-rule/40 mt-12">
        RevCast What-If Scenario Engine — Instant forward vector inference.
      </footer>
    </div>
  );
};
