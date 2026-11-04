import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Upload, CheckCircle2, AlertTriangle, ArrowRight, Table, Settings2 } from 'lucide-react';
import { api } from '../api/client';
import { Rule } from '../components/ui/Ledger';
import { ThemeToggle } from '../components/ui/TickerStrip';

export const UploadWizard: React.FC = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dataset, setDataset] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Column mapping states
  const [dateCol, setDateCol] = useState('');
  const [revCol, setRevCol] = useState('');
  const [seriesIdCol, setSeriesIdCol] = useState('');
  const [driverCols, setDriverCols] = useState<string[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [outlierAction, setOutlierAction] = useState('keep');
  const [fillGaps, setFillGaps] = useState(true);
  const [savingMapping, setSavingMapping] = useState(false);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = async (selectedFile: File) => {
    if (!selectedFile.name.endsWith('.csv')) {
      setError("Only CSV files are supported.");
      return;
    }
    setFile(selectedFile);
    setError(null);
    setUploading(true);

    try {
      const res = await api.uploadDataset(selectedFile);
      setDataset(res);
      // Initialize mappings from detected schema
      if (res.schema_info) {
        setDateCol(res.schema_info.date_col);
        setRevCol(res.schema_info.revenue_col);
        setSeriesIdCol(res.schema_info.series_id_col || '');
        setDriverCols(res.schema_info.driver_cols || []);
        setCurrencySymbol(res.schema_info.currency_symbol || '₹');
      }
    } catch (err: any) {
      setError(err.message || "Failed to process CSV file.");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveAndForecast = async () => {
    if (!dataset) return;
    setSavingMapping(true);
    try {
      await api.updateMapping(dataset.id, {
        date_col: dateCol,
        revenue_col: revCol,
        series_id_col: seriesIdCol || null,
        driver_cols: driverCols,
        currency_symbol: currencySymbol,
        outlier_action: outlierAction,
        fill_gaps: fillGaps
      });
      navigate(`/workspace?dataset=${dataset.id}`);
    } catch (err: any) {
      setError(err.message || "Could not save mappings");
    } finally {
      setSavingMapping(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink p-4 md:p-8 flex flex-col justify-between max-w-5xl mx-auto w-full">
      <header className="flex items-center justify-between border-b border-rule pb-4 mb-8">
        <div>
          <Link to="/" className="font-display text-2xl font-bold tracking-tight text-ink hover:text-signal">
            RevCast<span className="text-signal">.</span>
          </Link>
          <span className="font-mono text-xs text-ink-soft ml-3 hidden sm:inline">
            CSV Ingestion & Audit Wizard
          </span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/datasets" className="text-xs font-mono px-3 py-1.5 border border-rule rounded-sm hover:text-signal">
            Back to Datasets
          </Link>
        </div>
      </header>

      <main className="flex-1 space-y-8">
        {error && (
          <div className="p-3 border border-loss/40 bg-loss/5 text-loss text-xs font-mono rounded-xs flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!dataset ? (
          /* Step 1: Drop Zone */
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleFileDrop}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-rule bg-surface p-12 text-center rounded-sm cursor-pointer hover:border-signal/80 transition-colors"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".csv"
              className="hidden"
            />
            <div className="w-12 h-12 mx-auto mb-4 border border-rule rounded-xs flex items-center justify-center bg-paper text-signal">
              <Upload size={22} />
            </div>
            <h3 className="font-display text-xl font-bold text-ink mb-1">
              {uploading ? "Analyzing CSV Structure..." : "Drop your monthly revenue CSV here"}
            </h3>
            <p className="text-xs text-ink-soft max-w-sm mx-auto mb-4">
              Requires at least a Date and Revenue column. Automatically parses currency symbols, interpolates gaps, and flags outliers.
            </p>
            <span className="inline-block px-4 py-2 bg-signal text-white font-mono text-xs font-semibold rounded-sm">
              Select CSV File
            </span>
            <div className="mt-6 text-[10px] font-mono text-ink-soft">
              Supported date formats: YYYY-MM, YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY · Max 5MB
            </div>
          </div>
        ) : (
          /* Step 2: Quality Checklist & Column Mapping */
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Quality Checklist */}
            <div className="border border-rule bg-surface p-6 rounded-sm">
              <div className="flex items-center justify-between border-b border-rule pb-3 mb-4">
                <div>
                  <span className="font-mono text-[10px] uppercase text-signal font-semibold tracking-wider block">
                    Data Quality Report
                  </span>
                  <h3 className="font-display text-xl font-bold text-ink">
                    {dataset.name} ({dataset.n_rows} Months)
                  </h3>
                </div>
                <div className="text-right font-mono text-xs">
                  <span className="text-ink-soft text-[10px] block">Span</span>
                  <span className="font-semibold text-ink">{dataset.start_date} → {dataset.end_date}</span>
                </div>
              </div>

              {/* Checklist items */}
              <div className="space-y-2 font-mono text-xs">
                {dataset.quality_report?.checks?.map((check: any, idx: number) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 p-2 rounded-xs border ${
                      check.passed
                        ? 'bg-gain/5 border-gain/30 text-ink'
                        : 'bg-signal/5 border-signal/40 text-ink'
                    }`}
                  >
                    <CheckCircle2
                      size={15}
                      className={`shrink-0 mt-0.5 ${check.passed ? 'text-gain' : 'text-signal'}`}
                    />
                    <div className="flex-1">
                      <span className="font-semibold block text-[11px]">{check.name}</span>
                      <span className="text-ink-soft text-[11px]">{check.message}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Column Mapping & Cleaning Options */}
            <div className="border border-rule bg-surface p-6 rounded-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-rule pb-3">
                <Settings2 size={16} className="text-signal" />
                <h3 className="font-display text-lg font-bold text-ink">
                  Verify Column Mapping & Cleaning Rules
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 font-mono text-xs">
                <div>
                  <label className="block text-ink-soft uppercase text-[10px] mb-1 font-medium">
                    Date Column
                  </label>
                  <input
                    type="text"
                    value={dateCol}
                    onChange={(e) => setDateCol(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-rule bg-paper rounded-xs font-mono text-xs text-ink"
                  />
                </div>

                <div>
                  <label className="block text-ink-soft uppercase text-[10px] mb-1 font-medium">
                    Revenue Column
                  </label>
                  <input
                    type="text"
                    value={revCol}
                    onChange={(e) => setRevCol(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-rule bg-paper rounded-xs font-mono text-xs text-ink"
                  />
                </div>

                <div>
                  <label className="block text-ink-soft uppercase text-[10px] mb-1 font-medium">
                    Currency Symbol
                  </label>
                  <select
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-rule bg-paper rounded-xs font-mono text-xs text-ink"
                  >
                    <option value="₹">₹ (INR Rupee)</option>
                    <option value="$">$ (USD Dollar)</option>
                    <option value="€">€ (EUR Euro)</option>
                    <option value="£">£ (GBP Pound)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-ink-soft uppercase text-[10px] mb-1 font-medium">
                    Series ID Column (Optional)
                  </label>
                  <input
                    type="text"
                    value={seriesIdCol}
                    onChange={(e) => setSeriesIdCol(e.target.value)}
                    placeholder="e.g. product_id"
                    className="w-full px-2.5 py-1.5 border border-rule bg-paper rounded-xs font-mono text-xs text-ink"
                  />
                </div>

                <div>
                  <label className="block text-ink-soft uppercase text-[10px] mb-1 font-medium">
                    Outlier Treatment (3.5x MAD)
                  </label>
                  <select
                    value={outlierAction}
                    onChange={(e) => setOutlierAction(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-rule bg-paper rounded-xs font-mono text-xs text-ink"
                  >
                    <option value="keep">Keep raw values (Audit mode)</option>
                    <option value="winsorize">Winsorize (Cap spikes to boundary)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-ink-soft uppercase text-[10px] mb-1 font-medium">
                    Missing Month Gaps (≤3 mo)
                  </label>
                  <select
                    value={fillGaps ? "yes" : "no"}
                    onChange={(e) => setFillGaps(e.target.value === "yes")}
                    className="w-full px-2.5 py-1.5 border border-rule bg-paper rounded-xs font-mono text-xs text-ink"
                  >
                    <option value="yes">Interpolate smoothly</option>
                    <option value="no">Do not interpolate</option>
                  </select>
                </div>
              </div>

              {/* Confirm & Launch CTA */}
              <div className="pt-4 border-t border-rule flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setDataset(null)}
                  className="text-xs font-mono text-ink-soft hover:text-signal"
                >
                  ← Upload Different File
                </button>
                <button
                  onClick={handleSaveAndForecast}
                  disabled={savingMapping}
                  className="px-5 py-2.5 bg-signal text-white rounded-sm font-mono text-xs font-semibold hover:opacity-90 transition-all flex items-center gap-1.5 shadow-xs"
                >
                  <span>{savingMapping ? "Applying Rules..." : "Confirm & Launch Forecast"}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="text-center font-mono text-xs text-ink-soft pt-8 border-t border-rule/40 mt-12">
        RevCast Financial Editorial — Data quality audit verified on upload.
      </footer>
    </div>
  );
};
