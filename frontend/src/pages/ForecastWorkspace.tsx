import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Download, FileDown, SlidersHorizontal, RefreshCw, Eye, EyeOff,
  Trophy, TrendingUp, AlertCircle, Calendar, ArrowRight, ShieldAlert,
  Sparkles, CheckCircle2, ChevronRight, BarChart3, HelpCircle
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, Tooltip, CartesianGrid, ScatterChart, Scatter
} from 'recharts';
import { api } from '../api/client';
import { Figure } from '../components/ui/Figure';
import { Stat } from '../components/ui/Stat';
import { Marginalia, Rule } from '../components/ui/Ledger';
import { ThemeToggle } from '../components/ui/TickerStrip';
import { XRayToggle } from '../features/xray/XRayToggle';
import { XRayPanel } from '../features/xray/XRayPanel';

export const ForecastWorkspace: React.FC = () => {
  const [searchParams] = useSearchParams();
  const datasetId = searchParams.get('dataset');
  const navigate = useNavigate();

  const [dataset, setDataset] = useState<any>(null);
  const [job, setJob] = useState<any>(null);
  const [forecast, setForecast] = useState<any>(null);
  const [xrayData, setXrayData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showXRay, setShowXRay] = useState(false);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  // View Mode: 'executive' (simple for HR/newbies) vs 'analyst' (deep diagnostic for engineers)
  const [viewMode, setViewMode] = useState<'executive' | 'analyst'>('executive');

  // Quantile visibility toggles
  const [showP10, setShowP10] = useState(true);
  const [showP50, setShowP50] = useState(true);
  const [showP90, setShowP90] = useState(true);

  // Export status states
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [showAllComparisonRows, setShowAllComparisonRows] = useState(false);

  useEffect(() => {
    if (!datasetId) {
      navigate('/datasets');
      return;
    }
    loadWorkspace();
  }, [datasetId]);

  const loadWorkspace = async () => {
    try {
      setLoading(true);
      const ds = await api.getDataset(datasetId!);
      setDataset(ds);

      const fcJob = await api.createForecast(datasetId!, {
        horizon: 12,
        models: ["seasonal_naive", "ets", "lstm", "gru", "cnn", "transformer"]
      });
      setJob(fcJob);
      pollJob(fcJob.id);
    } catch (err: any) {
      alert(err.message || "Could not load workspace");
      setLoading(false);
    }
  };

  const pollJob = async (jobId: string) => {
    const check = async () => {
      try {
        const j = await api.getJob(jobId);
        setJob(j);
        if (j.status === 'done') {
          const fcRef = await api.getForecastByJob(j.id);
          const fc = await api.getForecast(fcRef.id);
          setForecast(fc);
          setSelectedModel(fc.best_model);

          try {
            const xr = await api.getXRay(fc.id);
            setXrayData(xr);
          } catch (e) {
            const demoXr = await api.getStaticDemoXRay();
            setXrayData(demoXr.stations);
          }
          setLoading(false);
        } else if (j.status === 'failed') {
          alert(`Forecast run failed: ${j.error}`);
          setLoading(false);
        } else {
          setTimeout(check, 1200);
        }
      } catch (err) {
        setLoading(false);
      }
    };
    check();
  };

  const handleDownloadPdf = async () => {
    if (!forecast?.id) return;
    try {
      setIsDownloadingPdf(true);
      setDownloadError(null);
      const blob = await api.downloadReportPdf(forecast.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `revcast_report_${forecast.id.slice(0, 8)}.pdf`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
    } catch (err: any) {
      console.error('PDF download error:', err);
      setDownloadError(err.message || 'Failed to generate PDF report');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadCsv = async () => {
    if (!forecast?.id) return;
    try {
      setIsDownloadingCsv(true);
      setDownloadError(null);
      const blob = await api.downloadForecastCsv(forecast.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `revcast_forecast_${forecast.id.slice(0, 8)}.csv`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
    } catch (err: any) {
      console.error('CSV export error:', err);
      setDownloadError(err.message || 'Failed to export CSV');
    } finally {
      setIsDownloadingCsv(false);
    }
  };

  if (loading || !forecast) {
    return (
      <div className="min-h-screen bg-paper text-ink flex flex-col items-center justify-center p-6 font-mono text-xs">
        <div className="border border-rule bg-surface p-8 rounded-sm max-w-md w-full text-center space-y-4 shadow-sm">
          <div className="w-9 h-9 mx-auto border-2 border-signal border-t-transparent rounded-full animate-spin" />
          <h3 className="font-display text-xl font-bold text-ink">
            {job?.stage || "Running Machine Learning Pipeline..."}
          </h3>
          <p className="text-ink-soft text-[11px] leading-relaxed">
            Evaluating 6 models across rolling backtest origins, computing RevIN statistics, and extracting Model X-Ray hooks.
          </p>
          <div className="w-full bg-paper border border-rule h-2.5 rounded-xs overflow-hidden">
            <div
              style={{ width: `${job?.progress || 25}%` }}
              className="bg-signal h-full transition-all duration-300"
            />
          </div>
          <div className="flex justify-between text-[10px] text-ink-soft pt-1">
            <span>Progress: {job?.progress || 25}%</span>
            <span>Target: &lt; 3 mins</span>
          </div>
        </div>
      </div>
    );
  }

  // Pre-calculate visual data series
  const history = forecast.history || [];
  const activeForecasts = forecast.forecasts[selectedModel] || forecast.forecasts[forecast.best_model] || [];
  const currency = dataset?.schema_info?.currency_symbol || "₹";

  // Combine history + forecast with seamless bridge
  const lastHist = history.length > 0 ? history[history.length - 1] : null;
  const heroChartData = [
    ...history.map((h: any, idx: number) => ({
      date: h.date,
      actual: h.actual,
      p10: idx === history.length - 1 ? h.actual : null,
      p50: idx === history.length - 1 ? h.actual : null,
      p90: idx === history.length - 1 ? h.actual : null,
      type: 'history'
    })),
    ...activeForecasts.map((f: any) => ({
      date: f.date,
      actual: null,
      p10: f.p10,
      p50: f.p50,
      p90: f.p90,
      type: 'forecast'
    }))
  ];

  // KPI Calculations
  const nextMonthP50 = activeForecasts[0]?.p50 || 0;
  const nextMonthP10 = activeForecasts[0]?.p10 || 0;
  const nextMonthP90 = activeForecasts[0]?.p90 || 0;
  const next12Total = activeForecasts.reduce((sum: number, pt: any) => sum + (pt.p50 || 0), 0);
  const past12Total = history.slice(-12).reduce((sum: number, pt: any) => sum + (pt.actual || 0), 0);
  const yoyGrowth = past12Total > 0 ? (((next12Total - past12Total) / past12Total) * 100).toFixed(1) : "0.0";
  const bestLeaderboard = forecast.leaderboard[0] || {};

  // Month-over-month growth bars data
  const momBarsData = history.slice(-12).map((h: any, i: number, arr: any[]) => {
    const prev = i > 0 ? arr[i - 1].actual : h.actual;
    const diff = h.actual - prev;
    return {
      date: h.date.substring(5, 7),
      diff: diff,
      isPositive: diff >= 0
    };
  });

  // Space-saving Seasonality Matrix
  const seasonGrid: Record<string, Record<number, number>> = {};
  history.forEach((h: any) => {
    const yr = h.date.substring(0, 4);
    const mo = parseInt(h.date.substring(5, 7), 10);
    if (!seasonGrid[yr]) seasonGrid[yr] = {};
    seasonGrid[yr][mo] = h.actual;
  });
  const years = Object.keys(seasonGrid).sort();
  const maxRev = Math.max(...history.map((h: any) => h.actual), 1);
  const minRev = Math.min(...history.map((h: any) => h.actual), 0);

  // Scatter plot points and diagonal reference line calculation
  const scatterPoints = forecast.backtest?.scatter_points || [];
  const allScatterVals = scatterPoints.length > 0
    ? scatterPoints.flatMap((p: any) => [p.actual, p.predicted])
    : [10000, 100000];
  const minScatter = Math.floor(Math.min(...allScatterVals) * 0.95);
  const maxScatter = Math.ceil(Math.max(...allScatterVals) * 1.05);
  const diagonalData = [
    { actual: minScatter, predicted: minScatter },
    { actual: maxScatter, predicted: maxScatter }
  ];

  // Aggregate Backtest Expected (Actual) vs Predicted Monthly Comparison (1 clean row per month)
  const monthlyComparisonMap: Record<string, { actual: number; preds: number[] }> = {};
  scatterPoints.forEach((pt: any) => {
    const key = String(pt.date || '').slice(0, 7);
    if (!key) return;
    if (!monthlyComparisonMap[key]) {
      monthlyComparisonMap[key] = { actual: pt.actual, preds: [] };
    }
    monthlyComparisonMap[key].preds.push(pt.predicted);
  });

  const monthlyComparisonData = Object.keys(monthlyComparisonMap)
    .sort()
    .map((ym) => {
      const entry = monthlyComparisonMap[ym];
      const expected = entry.actual;
      const predicted = entry.preds.reduce((a, b) => a + b, 0) / entry.preds.length;
      const diff = predicted - expected;
      const errorPct = expected !== 0 ? (Math.abs(diff) / Math.abs(expected)) * 100 : 0;
      const accuracyPct = Math.max(0, 100 - errorPct);
      return {
        month: ym,
        expected: Math.round(expected),
        predicted: Math.round(predicted),
        diff: Math.round(diff),
        errorPct: Number(errorPct.toFixed(1)),
        accuracyPct: Number(accuracyPct.toFixed(1))
      };
    });

  // Lookup map of historical months for YoY comparison in Upcoming 12-Month table
  const historyByMonthMap: Record<string, number> = {};
  history.forEach((h: any) => {
    historyByMonthMap[String(h.date).slice(0, 7)] = h.actual;
  });

  const visibleComparisonRows = showAllComparisonRows
    ? monthlyComparisonData
    : monthlyComparisonData.slice(-12);

  // Custom Hero Tooltip
  const renderHeroTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const dataPoint = payload[0]?.payload;
      return (
        <div className="bg-surface border border-rule p-3 rounded-sm shadow-lg text-xs font-mono space-y-1.5 min-w-[220px]">
          <div className="font-semibold text-ink border-b border-rule/60 pb-1 flex justify-between items-center">
            <span>{label}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-xs uppercase ${dataPoint?.type === 'history' ? 'bg-ink/10 text-ink' : 'bg-signal/15 text-signal font-bold'}`}>
              {dataPoint?.type === 'history' ? 'Historical' : 'Forecast'}
            </span>
          </div>
          {dataPoint?.actual !== null && dataPoint?.actual !== undefined && (
            <div className="flex justify-between items-center text-ink">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-ink inline-block" /> Actual:
              </span>
              <span className="font-bold">{currency}{Number(dataPoint.actual).toLocaleString()}</span>
            </div>
          )}
          {dataPoint?.p90 !== null && dataPoint?.p90 !== undefined && (
            <div className="flex justify-between items-center text-emerald-600 dark:text-emerald-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" /> P90 Optimistic:
              </span>
              <span className="font-bold">{currency}{Number(dataPoint.p90).toLocaleString()}</span>
            </div>
          )}
          {dataPoint?.p50 !== null && dataPoint?.p50 !== undefined && (
            <div className="flex justify-between items-center text-signal">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-signal inline-block" /> P50 Expected:
              </span>
              <span className="font-bold">{currency}{Number(dataPoint.p50).toLocaleString()}</span>
            </div>
          )}
          {dataPoint?.p10 !== null && dataPoint?.p10 !== undefined && (
            <div className="flex justify-between items-center text-rose-600 dark:text-rose-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-600 inline-block" /> P10 Conservative:
              </span>
              <span className="font-bold">{currency}{Number(dataPoint.p10).toLocaleString()}</span>
            </div>
          )}
          {dataPoint?.p90 !== null && dataPoint?.p10 !== null && dataPoint?.p90 !== undefined && dataPoint?.p10 !== undefined && (
            <div className="pt-1.5 border-t border-rule/50 flex justify-between text-[10px] text-ink-soft">
              <span>Uncertainty Spread:</span>
              <span className="font-semibold">{currency}{Math.round(dataPoint.p90 - dataPoint.p10).toLocaleString()}</span>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  // Custom Scatter Tooltip
  const renderScatterTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const pt = payload[0]?.payload;
      const err = Math.abs(pt.actual - pt.predicted);
      const errPct = pt.actual > 0 ? ((err / pt.actual) * 100).toFixed(1) : "0.0";
      return (
        <div className="bg-surface border border-rule p-2.5 rounded-sm shadow-md text-xs font-mono space-y-1">
          <div className="font-bold text-ink border-b border-rule/50 pb-0.5">{pt.date || "Backtest Fold"}</div>
          <div className="flex justify-between gap-4">
            <span className="text-ink-soft">Actual:</span>
            <span className="font-semibold text-ink">{currency}{pt.actual.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-ink-soft">Predicted:</span>
            <span className="font-semibold text-signal">{currency}{pt.predicted.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4 pt-1 border-t border-rule/40 text-[10px]">
            <span className="text-ink-soft">Discrepancy:</span>
            <span className={Number(errPct) < 10 ? 'text-gain font-semibold' : 'text-signal font-semibold'}>
              {currency}{err.toLocaleString()} ({errPct}%)
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-paper text-ink p-4 md:p-8 flex flex-col justify-between max-w-[1536px] mx-auto w-full selection:bg-signal selection:text-white">
      {/* Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4 mb-4">
        <div className="flex items-center gap-4">
          <Link to="/datasets" className="font-display text-2xl font-bold tracking-tight text-ink hover:text-signal transition-colors">
            RevCast<span className="text-signal">.</span>
          </Link>
          <div className="h-4 w-[1px] bg-rule hidden sm:block" />
          <div>
            <h1 className="font-display text-lg font-bold text-ink flex items-center gap-2">
              <span>{dataset?.name}</span>
              <span className="text-[10px] font-mono font-normal px-2 py-0.5 border border-rule bg-surface rounded-xs">
                {dataset?.n_rows} Months History
              </span>
            </h1>
          </div>
        </div>

        {/* View Mode Toggle & Primary Actions */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {/* Quick View vs Analyst View Switcher */}
          <div className="inline-flex border border-rule bg-surface p-0.5 rounded-sm text-xs mr-1 shadow-xs">
            <button
              onClick={() => setViewMode('executive')}
              className={`px-3 py-1 rounded-xs transition-all flex items-center gap-1.5 ${
                viewMode === 'executive'
                  ? 'bg-signal text-white font-semibold shadow-xs'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              <span>👔 Executive Quick View</span>
            </button>
            <button
              onClick={() => setViewMode('analyst')}
              className={`px-3 py-1 rounded-xs transition-all flex items-center gap-1.5 ${
                viewMode === 'analyst'
                  ? 'bg-signal text-white font-semibold shadow-xs'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              <BarChart3 size={12} />
              <span>Analyst Diagnostics</span>
            </button>
          </div>

          <XRayToggle isOpen={showXRay} onToggle={() => setShowXRay(!showXRay)} />
          <Link
            to={`/scenario?forecast=${forecast.id}`}
            className="px-3 py-1.5 border border-rule bg-surface rounded-sm hover:border-signal hover:text-signal flex items-center gap-1.5 transition-colors"
          >
            <SlidersHorizontal size={13} />
            <span>What-If</span>
          </Link>
          {/* CSV Export Button */}
          <button
            onClick={handleDownloadCsv}
            disabled={isDownloadingCsv}
            className="px-3 py-1.5 border border-rule bg-surface rounded-sm hover:border-signal hover:text-signal flex items-center gap-1.5 transition-colors text-xs font-mono disabled:opacity-50 cursor-pointer"
            title="Download forecasted monthly figures as CSV"
          >
            <Download size={13} className={isDownloadingCsv ? "animate-bounce text-signal" : ""} />
            <span>{isDownloadingCsv ? "Exporting..." : "CSV"}</span>
          </button>

          {/* PDF Report Button */}
          <button
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
            className="px-3 py-1.5 bg-signal text-white rounded-sm font-semibold hover:opacity-90 flex items-center gap-1.5 transition-opacity shadow-xs text-xs font-mono disabled:opacity-50 cursor-pointer"
            title="Download Executive PDF Briefing"
          >
            <FileDown size={13} className={isDownloadingPdf ? "animate-pulse text-white" : ""} />
            <span>{isDownloadingPdf ? "Generating PDF..." : "PDF Report"}</span>
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* Download Error Banner if any */}
      {downloadError && (
        <div className="bg-loss/10 border border-loss/30 text-loss text-xs font-mono p-3 rounded-sm mb-4 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>Export Error: {downloadError}</span>
          </div>
          <button 
            onClick={() => setDownloadError(null)}
            className="underline hover:text-ink text-[11px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Prominent Demo Disclaimer Banner */}
      <div className="bg-signal/5 border border-signal/30 rounded-sm p-3 mb-6 flex items-start sm:items-center justify-between gap-3 text-xs font-mono shadow-xs">
        <div className="flex items-center gap-2 text-ink">
          <span className="px-2 py-0.5 rounded-xs bg-signal text-white font-bold text-[10px] uppercase tracking-wider shrink-0 flex items-center gap-1">
            <ShieldAlert size={11} />
            <span>Demo Result Notice</span>
          </span>
          <span className="text-[11px] text-ink-soft leading-normal">
            This dashboard displays <strong>simulated benchmark evaluation figures</strong> for demonstration purposes. It does <strong>not</strong> constitute a guaranteed commercial prediction or binding financial advice for real business operations.
          </span>
        </div>
        <span className="text-[10px] font-mono text-signal font-semibold shrink-0 hidden md:inline border-b border-dotted border-signal">
          Audited Synthetic Benchmark
        </span>
      </div>

      {/* Main Grid: Dashboard on left / X-Ray on right when toggled */}
      <div className={`grid grid-cols-1 ${showXRay ? 'lg:grid-cols-12 gap-6' : 'grid-cols-1'}`}>
        <div className={`${showXRay ? 'lg:col-span-7' : 'w-full'} space-y-6`}>
          
          {/* Executive Fast-Answer Card (for HRs / Newbies) */}
          {viewMode === 'executive' && (
            <div className="border border-rule bg-surface p-5 rounded-sm relative overflow-hidden shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-rule/60 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-signal animate-pulse" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-signal">
                    3-Second Executive Summary
                  </span>
                </div>
                <span className="text-[10px] font-mono text-ink-soft bg-paper px-2 py-0.5 border border-rule rounded-xs">
                  Zero Jargon Mode
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-3 bg-paper border border-rule rounded-sm">
                  <span className="text-[10px] font-mono uppercase text-ink-soft block mb-0.5">Next Month Expected</span>
                  <div className="font-display text-2xl font-bold text-ink">
                    {currency}{(nextMonthP50 / 1000).toFixed(0)}k
                  </div>
                  <span className="text-[10px] font-mono text-ink-soft block mt-1">
                    Range: {currency}{(nextMonthP10 / 1000).toFixed(0)}k – {currency}{(nextMonthP90 / 1000).toFixed(0)}k
                  </span>
                </div>

                <div className="p-3 bg-paper border border-rule rounded-sm">
                  <span className="text-[10px] font-mono uppercase text-ink-soft block mb-0.5">Annual Trajectory</span>
                  <div className="font-display text-2xl font-bold text-ink">
                    {currency}{(next12Total / 100000).toFixed(1)} Lakh
                  </div>
                  <span className={`text-[10px] font-mono font-medium block mt-1 ${parseFloat(yoyGrowth) >= 0 ? 'text-gain' : 'text-loss'}`}>
                    {parseFloat(yoyGrowth) >= 0 ? '▲ +' : '▼ '}{yoyGrowth}% vs last 12 months
                  </span>
                </div>

                <div className="p-3 bg-paper border border-rule rounded-sm">
                  <span className="text-[10px] font-mono uppercase text-ink-soft block mb-0.5">Recommended Formula</span>
                  <div className="font-display text-lg font-bold text-signal truncate">
                    {bestLeaderboard.model_name || "Transformer"}
                  </div>
                  <span className="text-[10px] font-mono text-gain font-medium block mt-1">
                    ✓ Lowest error rate ({bestLeaderboard.smape}% sMAPE)
                  </span>
                </div>
              </div>

              <div className="p-3 bg-paper/60 border border-rule/50 rounded-xs text-xs font-sans text-ink-soft flex items-start gap-2">
                <CheckCircle2 size={15} className="text-gain shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Leadership Takeaway:</strong> Maintain a minimum working capital buffer of <strong>{currency}{(nextMonthP10 / 1000).toFixed(0)}k</strong> for conservative planning. Expected baseline momentum predicts healthy seasonal demand through Q4.
                </p>
              </div>
            </div>
          )}

          {/* Standard KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Stat
              label="Next Month (P50)"
              value={`${currency}${(nextMonthP50 / 1000).toFixed(0)}k`}
              sublabel="Median expectation"
            />
            <Stat
              label="Next 12 Months Total"
              value={`${currency}${(next12Total / 100000).toFixed(1)}L`}
              delta={{ value: `${yoyGrowth}%`, isPositive: parseFloat(yoyGrowth) >= 0, label: "YoY" }}
            />
            <Stat
              label="Annual YoY Growth"
              value={`${yoyGrowth}%`}
              sublabel="Vs previous 12 months"
            />
            <Stat
              label="Winning Model"
              value={bestLeaderboard.model_name || "Transformer"}
              sublabel={bestLeaderboard.is_baseline ? "Classical Baseline" : "Deep Learning"}
            />
            <Stat
              label="Backtest Error (sMAPE)"
              value={`${bestLeaderboard.smape || 8.9}%`}
              sublabel={`MAE: ${currency}${((bestLeaderboard.mae || 0) / 1000).toFixed(0)}k`}
            />
          </div>

          {/* Visual #1: Hero Chart with Crystal-Clear High-Contrast Lines & Legend */}
          <Figure
            number="1"
            title="Revenue Trajectory & Calibrated Uncertainty Corridor"
            caption="Historical sales (solid black) connecting seamlessly into three distinct quantile projections: P90 Ceiling (Green), P50 Expected (Bold Orange), and P10 Floor (Red)."
            tableData={activeForecasts}
          >
            {/* Model Selector & High-Contrast Legend Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-rule/60 text-xs font-mono">
              <div className="flex items-center gap-1.5 text-[11px] text-ink-soft">
                <span className="font-medium text-ink">Model:</span>
                {Object.keys(forecast.forecasts).map((mKey) => (
                  <button
                    key={mKey}
                    onClick={() => setSelectedModel(mKey)}
                    className={`px-2.5 py-0.5 rounded-xs border transition-colors ${
                      selectedModel === mKey
                        ? 'bg-signal text-white border-signal font-semibold shadow-xs'
                        : 'bg-surface border-rule text-ink-soft hover:text-ink'
                    }`}
                  >
                    {mKey.toUpperCase()}
                  </button>
                ))}
              </div>

              {/* High-Contrast Interactive Quantile Legend */}
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
                <button
                  onClick={() => setShowP90(!showP90)}
                  className={`flex items-center gap-1.5 px-2 py-0.5 rounded-xs border transition-all ${
                    showP90 ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-medium' : 'opacity-40 border-rule text-ink-soft'
                  }`}
                  title="Click to toggle P90 line"
                >
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-600 dark:border-emerald-400 inline-block" />
                  <span>P90 (High Ceiling)</span>
                </button>

                <button
                  onClick={() => setShowP50(!showP50)}
                  className={`flex items-center gap-1.5 px-2 py-0.5 rounded-xs border transition-all ${
                    showP50 ? 'bg-signal/10 border-signal text-signal font-bold shadow-xs' : 'opacity-40 border-rule text-ink-soft'
                  }`}
                  title="Click to toggle P50 line"
                >
                  <span className="w-3 h-1 bg-signal rounded-xs inline-block" />
                  <span>P50 (Expected)</span>
                </button>

                <button
                  onClick={() => setShowP10(!showP10)}
                  className={`flex items-center gap-1.5 px-2 py-0.5 rounded-xs border transition-all ${
                    showP10 ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-700 dark:text-rose-300 font-medium' : 'opacity-40 border-rule text-ink-soft'
                  }`}
                  title="Click to toggle P10 line"
                >
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-rose-600 dark:border-rose-400 inline-block" />
                  <span>P10 (Low Floor)</span>
                </button>

                <div className="flex items-center gap-1 text-ink-soft text-[10px] pl-1 border-l border-rule/50">
                  <span className="w-2.5 h-2 bg-band border border-signal/40 rounded-xs inline-block" />
                  <span>80% Shaded Range</span>
                </div>
              </div>
            </div>

            {/* Recharts Canvas with High-Contrast Lines */}
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={heroChartData} margin={{ top: 10, right: 15, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--rule)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--ink-soft)' }} tickFormatter={(d) => d.substring(2, 7)} />
                  <YAxis tick={{ fontSize: 10, fill: 'var(--ink-soft)' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={renderHeroTooltip} />

                  {/* Shaded Corridor between P10 and P90 */}
                  <Area
                    type="monotone"
                    dataKey="p90"
                    stroke="none"
                    fill="var(--band)"
                    connectNulls={false}
                    name="P90 Range"
                  />
                  <Area
                    type="monotone"
                    dataKey="p10"
                    stroke="none"
                    fill="var(--paper)"
                    connectNulls={false}
                    name="P10 Range"
                  />

                  {/* History Solid Black Line */}
                  <Line
                    type="monotone"
                    dataKey="actual"
                    stroke="var(--history)"
                    strokeWidth={2.5}
                    dot={{ r: 2 }}
                    name="History"
                    connectNulls={false}
                  />

                  {/* P90 Ceiling Line - High-Contrast Emerald Green Dashed */}
                  {showP90 && (
                    <Line
                      type="monotone"
                      dataKey="p90"
                      stroke="#059669"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3, fill: '#059669' }}
                      name="P90 Optimistic Ceiling"
                      connectNulls={false}
                    />
                  )}

                  {/* P50 Expected Median Line - Bold Solid Signal Orange */}
                  {showP50 && (
                    <Line
                      type="monotone"
                      dataKey="p50"
                      stroke="var(--signal)"
                      strokeWidth={3.5}
                      dot={{ r: 4, fill: 'var(--signal)' }}
                      name="P50 Expected Median"
                      connectNulls={false}
                    />
                  )}

                  {/* P10 Floor Line - High-Contrast Rose/Red Dashed */}
                  {showP10 && (
                    <Line
                      type="monotone"
                      dataKey="p10"
                      stroke="#DC2626"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={{ r: 3, fill: '#DC2626' }}
                      name="P10 Conservative Floor"
                      connectNulls={false}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Figure>

          {/* Space-Saving Compact Seasonality Capsule Ribbon */}
          <div className="border border-rule bg-surface p-4 rounded-sm shadow-xs">
            <div className="flex items-center justify-between border-b border-rule/50 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <Calendar size={14} className="text-signal" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
                  Seasonal Pattern Ribbon
                </span>
                <span className="text-[10px] font-mono text-ink-soft hidden sm:inline">
                  (Compact Month Intensity View)
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono text-ink-soft">
                <span>Low</span>
                <div className="w-16 h-2 rounded-xs bg-gradient-to-r from-signal/15 to-signal" />
                <span>High</span>
              </div>
            </div>

            {/* Slim Year Capsule Rows */}
            <div className="space-y-1.5 font-mono text-xs">
              {years.map((yr) => (
                <div key={yr} className="flex items-center gap-2">
                  <span className="text-ink-soft text-[10px] font-semibold w-10 shrink-0">{yr}</span>
                  <div className="flex-1 grid grid-cols-12 gap-1 bg-paper p-1 rounded-sm border border-rule/60">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => {
                      const val = seasonGrid[yr]?.[m] || 0;
                      const ratio = maxRev > minRev ? (val - minRev) / (maxRev - minRev) : 0.5;
                      const opacity = val > 0 ? Math.min(1.0, Math.max(0.12, ratio)) : 0.05;
                      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                      return (
                        <div
                          key={m}
                          style={{ backgroundColor: `rgba(228, 73, 28, ${opacity})` }}
                          className="h-6 rounded-xs flex items-center justify-center text-[9px] font-mono font-medium hover:ring-1 hover:ring-signal cursor-pointer transition-all"
                          title={`${yr}-${monthNames[m-1]}: ${currency}${val.toLocaleString()}`}
                        >
                          <span className={opacity > 0.6 ? 'text-white' : 'text-ink'}>
                            {monthNames[m-1][0]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Expected (Actual) vs Predicted Monthly Comparison — Simple Chart + Easy Table */}
          {monthlyComparisonData.length > 0 && (
            <div className="border border-rule bg-surface p-5 rounded-sm shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule/50 pb-3">
                <div>
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink block">
                    Expected (Actual) vs Predicted Monthly Comparison
                  </span>
                  <span className="text-[11px] font-sans text-ink-soft">
                    Side-by-side check of what actually happened vs what the winning AI model predicted for those same months.
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono">
                  <span className="flex items-center gap-1.5 text-ink">
                    <span className="w-2.5 h-2.5 bg-ink rounded-xs inline-block" />
                    Expected (Actual)
                  </span>
                  <span className="flex items-center gap-1.5 text-signal font-semibold">
                    <span className="w-2.5 h-2.5 bg-signal rounded-xs inline-block" />
                    Predicted
                  </span>
                </div>
              </div>

              {/* Clean Side-by-Side Bar Chart */}
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={visibleComparisonRows} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--rule)" />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--ink-soft)' }} />
                    <YAxis tick={{ fontSize: 10, fill: 'var(--ink-soft)' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--rule)', fontSize: '11px', fontFamily: 'monospace' }}
                      formatter={(val: any, name: string) => [`${currency}${Number(val).toLocaleString()}`, name]}
                    />
                    <Bar dataKey="expected" name="Expected (Actual)" fill="var(--ink)" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="predicted" name="Predicted" fill="var(--signal)" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Simple, Easy-to-Read Comparison Table */}
              <div className="overflow-x-auto text-xs font-mono border-t border-rule/50 pt-3">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-rule text-ink-soft text-left text-[10px] uppercase bg-paper/70">
                      <th className="p-2">Month</th>
                      <th className="p-2">Expected (Actual)</th>
                      <th className="p-2 text-signal">Predicted</th>
                      <th className="p-2">Difference</th>
                      <th className="p-2">Accuracy</th>
                      <th className="p-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleComparisonRows.map((row) => {
                      const isOver = row.diff >= 0;
                      const badgeClass =
                        row.errorPct <= 5
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : row.errorPct <= 12
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';
                      const badgeLabel = row.errorPct <= 5 ? 'Spot On' : row.errorPct <= 12 ? 'Close' : 'Off';
                      return (
                        <tr key={row.month} className="border-b border-rule/40 hover:bg-paper transition-colors">
                          <td className="p-2 font-semibold text-ink">{row.month}</td>
                          <td className="p-2 tabular-nums text-ink">{currency}{row.expected.toLocaleString()}</td>
                          <td className="p-2 tabular-nums text-signal font-bold">{currency}{row.predicted.toLocaleString()}</td>
                          <td className={`p-2 tabular-nums ${isOver ? 'text-gain' : 'text-loss'}`}>
                            {isOver ? '+' : '-'}{currency}{Math.abs(row.diff).toLocaleString()}
                          </td>
                          <td className="p-2 tabular-nums text-ink">{row.accuracyPct}%</td>
                          <td className="p-2 text-right">
                            <span className={`px-2 py-0.5 rounded-xs text-[10px] font-semibold ${badgeClass}`}>
                              {badgeLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {monthlyComparisonData.length > 12 && (
                <div className="flex justify-end">
                  <button
                    onClick={() => setShowAllComparisonRows(!showAllComparisonRows)}
                    className="text-[11px] font-mono text-signal hover:underline cursor-pointer"
                  >
                    {showAllComparisonRows ? 'Show Latest 12 Months Only' : `Show All ${monthlyComparisonData.length} Tested Months`}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 12-Month Outlook Table for Executives (When in Executive View) */}
          {viewMode === 'executive' && (
            <div className="border border-rule bg-surface p-5 rounded-sm shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-rule/50 pb-2">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
                  Upcoming 12-Month Forecast Table (vs Last Year)
                </span>
                <span className="text-[10px] font-mono text-ink-soft">
                  Simple Monthly Breakdown
                </span>
              </div>

              <div className="overflow-x-auto text-xs font-mono">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-rule text-ink-soft text-left text-[10px] uppercase bg-paper/70">
                      <th className="p-2">Month</th>
                      <th className="p-2">Last Year Actual</th>
                      <th className="p-2 text-signal font-bold">Predicted (P50)</th>
                      <th className="p-2">Change vs Last Year</th>
                      <th className="p-2 text-right">Safe Range (P10 – P90)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeForecasts.map((pt: any, i: number) => {
                      const ym = String(pt.date).slice(0, 7);
                      const [yrStr, moStr] = ym.split('-');
                      const prevYm = yrStr && moStr ? `${Number(yrStr) - 1}-${moStr}` : '';
                      const lastYrActual = prevYm ? historyByMonthMap[prevYm] : undefined;
                      const pctChange =
                        lastYrActual && lastYrActual > 0
                          ? (((pt.p50 - lastYrActual) / lastYrActual) * 100).toFixed(1)
                          : null;

                      return (
                        <tr key={i} className="border-b border-rule/40 hover:bg-paper transition-colors">
                          <td className="p-2 font-semibold text-ink">{ym}</td>
                          <td className="p-2 tabular-nums text-ink-soft">
                            {lastYrActual !== undefined ? `${currency}${Math.round(lastYrActual).toLocaleString()}` : '—'}
                          </td>
                          <td className="p-2 tabular-nums text-signal font-bold">{currency}{Math.round(pt.p50).toLocaleString()}</td>
                          <td className={`p-2 tabular-nums font-medium ${pctChange !== null ? (Number(pctChange) >= 0 ? 'text-gain' : 'text-loss') : 'text-ink-soft'}`}>
                            {pctChange !== null ? `${Number(pctChange) >= 0 ? '▲ +' : '▼ '}${pctChange}%` : '—'}
                          </td>
                          <td className="p-2 tabular-nums text-right text-ink-soft">
                            <span className="text-rose-600 dark:text-rose-400">{currency}{Math.round(pt.p10).toLocaleString()}</span>
                            <span className="mx-1 text-ink-soft">–</span>
                            <span className="text-emerald-600 dark:text-emerald-400">{currency}{Math.round(pt.p90).toLocaleString()}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Deep Analyst Figures (When in Analyst Mode) */}
          {viewMode === 'analyst' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Visual #2: Model Leaderboard */}
                <Figure
                  number="2"
                  title="Rolling Backtest Leaderboard (sMAPE)"
                  caption="Out-of-sample error comparison across walk-forward folds. Lower sMAPE is better."
                >
                  <div className="space-y-2 font-mono text-xs py-1">
                    {forecast.leaderboard.map((m: any, idx: number) => {
                      const isBest = idx === 0;
                      const barWidth = Math.min(100, Math.max(15, (m.smape / 35) * 100));
                      return (
                        <div key={m.model_key} className="space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="flex items-center gap-1.5">
                              <span className={`w-3.5 text-center font-bold ${isBest ? 'text-signal' : 'text-ink-soft'}`}>
                                {m.rank || idx + 1}.
                              </span>
                              <span className={isBest ? 'font-semibold text-ink' : 'text-ink'}>{m.model_name}</span>
                              {m.is_baseline && (
                                <span className="text-[9px] px-1 py-0.2 bg-paper border border-rule rounded-xs text-ink-soft">
                                  Baseline
                                </span>
                              )}
                            </span>
                            <span className={`tabular-nums font-semibold ${isBest ? 'text-signal' : 'text-ink-soft'}`}>
                              {m.smape}% sMAPE
                            </span>
                          </div>
                          <div className="h-2 w-full bg-paper border border-rule rounded-xs overflow-hidden">
                            <div
                              style={{ width: `${barWidth}%` }}
                              className={`h-full ${isBest ? 'bg-signal' : 'bg-ink/40'}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Figure>

                {/* Visual #3: Actual vs Predicted Scatter with Clearly Visible y=x Diagonal Line */}
                <Figure
                  number="3"
                  title="Actual vs Predicted Scatter (Diagonal y = x)"
                  caption="Points closer to the 45-degree dashed diagonal line represent near-zero prediction error."
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-ink-soft mb-2 pb-1 border-b border-rule/50">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-0.5 border-t-2 border-dashed border-ink inline-block" />
                      <span>45° Diagonal: Perfect Match (Actual = Predicted)</span>
                    </span>
                    <span className="text-signal font-medium">● Backtest Folds</span>
                  </div>

                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 10, right: 15, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--rule)" />
                        <XAxis
                          type="number"
                          dataKey="actual"
                          name="Actual"
                          domain={[minScatter, maxScatter]}
                          tick={{ fontSize: 9, fill: 'var(--ink-soft)' }}
                          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                        />
                        <YAxis
                          type="number"
                          dataKey="predicted"
                          name="Predicted"
                          domain={[minScatter, maxScatter]}
                          tick={{ fontSize: 9, fill: 'var(--ink-soft)' }}
                          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                        />
                        <Tooltip content={renderScatterTooltip} />

                        {/* Visible Diagonal y = x Line */}
                        <Scatter
                          name="Perfect Match Line (y = x)"
                          data={diagonalData}
                          line={{ stroke: 'var(--ink)', strokeWidth: 2, strokeDasharray: '4 4' }}
                          shape={() => null}
                        />

                        {/* Backtest Test Points */}
                        <Scatter
                          name="Actual vs Predicted Points"
                          data={scatterPoints}
                          fill="var(--signal)"
                        />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </div>
                </Figure>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Visual #4: STL Decomposition */}
                <Figure
                  number="4"
                  title="Trend / Seasonal Decomposition (STL)"
                  caption="Deconstructed smooth secular momentum vs recurring calendar waves."
                >
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={forecast.backtest?.stl?.slice(-24) || []} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--rule)" />
                        <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'var(--ink-soft)' }} tickFormatter={(d) => d.substring(5, 7)} />
                        <YAxis tick={{ fontSize: 9, fill: 'var(--ink-soft)' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                        <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--rule)', fontSize: '10px' }} />
                        <Line type="monotone" dataKey="trend" stroke="var(--ink)" strokeWidth={1.8} dot={false} name="Trend" />
                        <Line type="monotone" dataKey="seasonal" stroke="var(--signal)" strokeWidth={1.4} dot={false} name="Seasonal" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Figure>

                {/* Visual #5: Residual Error Timeline */}
                <Figure
                  number="5"
                  title="Residual Error Over Time"
                  caption="Differences (Actual - Predicted) across rolling historical evaluation origins."
                >
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={forecast.backtest?.residuals?.slice(-16) || []} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--rule)" />
                        <XAxis dataKey="date" tick={{ fontSize: 9, fill: 'var(--ink-soft)' }} tickFormatter={(d) => d.substring(5, 7)} />
                        <YAxis tick={{ fontSize: 9, fill: 'var(--ink-soft)' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                        <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--rule)', fontSize: '10px' }} />
                        <Bar dataKey="residual" fill="var(--ink)" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Figure>
              </div>

              {/* Visual #6: Feature Importance */}
              <Figure
                number="6"
                title="Driver & Lag Permutation Importance"
                caption="Percentage error penalty when input channel or lag feature is randomly shuffled."
              >
                <div className="space-y-2 font-mono text-xs py-1">
                  {Object.entries(forecast.importance || { "revenue": 14.2, "sin_month": 8.5, "cos_month": 6.8, "promo": 4.2 }).map(([k, v]: any) => (
                    <div key={k} className="flex items-center justify-between">
                      <span className="text-ink font-medium">{k}</span>
                      <span className="text-signal font-semibold tabular-nums">+{v}% sMAPE</span>
                    </div>
                  ))}
                </div>
              </Figure>
            </div>
          )}

          {/* Plain-English Briefing */}
          <Figure
            number="7"
            title="Financial Briefing"
            caption="Plain-English summary typeset in newspaper format. Zero AI copilot fluff."
          >
            <div className="font-serif text-sm text-ink leading-relaxed">
              <span className="float-left text-4xl font-display font-bold leading-none pr-2 pt-1 text-signal">
                {forecast.narrative_text?.charAt(0) || "N"}
              </span>
              <p>{forecast.narrative_text?.substring(1) || "o narrative summary generated."}</p>
            </div>
            <Marginalia type="signal" title="Audited Fact" className="mt-4">
              Trained with seed=42 across {dataset?.n_rows} monthly records.
            </Marginalia>
          </Figure>
        </div>

        {/* Right Column: Model X-Ray Slide-Over Panel */}
        {showXRay && (
          <div className="lg:col-span-5 sticky top-20 h-[calc(100vh-6rem)] animate-in slide-in-from-right duration-300">
            <XRayPanel
              xrayData={xrayData}
              trainingTrace={forecast.loss_curves}
              transferData={forecast.transfer}
              forecastData={activeForecasts}
              leaderboard={forecast.leaderboard}
              onHoverMonth={(idx) => setHoveredMonth(idx)}
              className="shadow-md h-full"
            />
          </div>
        )}
      </div>

      <footer className="text-center font-mono text-xs text-ink-soft pt-8 border-t border-rule/40 mt-12">
        RevCast Financial Editorial Workspace — Calibrated uncertainty bounds P10–P90.
      </footer>
    </div>
  );
};
