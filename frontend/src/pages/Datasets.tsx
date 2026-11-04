import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, Plus, Trash2, ArrowRight, Play, LineChart } from 'lucide-react';
import { api, clearAuthToken } from '../api/client';
import { Ledger, Rule } from '../components/ui/Ledger';
import { ThemeToggle } from '../components/ui/TickerStrip';

export const Datasets: React.FC = () => {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [demoDatasets, setDemoDatasets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingDemo, setLoadingDemo] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [userDs, demos] = await Promise.all([
        api.getDatasets(),
        api.getDemoDatasets()
      ]);
      setDatasets(userDs);
      setDemoDatasets(demos);
    } catch (err) {
      // If unauthorized, redirect to auth
      navigate('/auth');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleLoadDemo = async (key: string) => {
    setLoadingDemo(key);
    try {
      const created = await api.loadDemoDataset(key);
      await fetchAll();
      navigate(`/workspace?dataset=${created.id}`);
    } catch (err: any) {
      alert(err.message || "Failed to load demo");
    } finally {
      setLoadingDemo(null);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("Delete this dataset and all associated forecasts?")) {
      await api.deleteDataset(id);
      fetchAll();
    }
  };

  const columns = [
    {
      header: "Dataset Name",
      accessor: "name",
      render: (row: any) => (
        <div className="flex items-center gap-2">
          <LineChart size={14} className="text-signal shrink-0" />
          <span className="font-semibold text-ink">{row.name}</span>
          {row.persona && row.persona !== 'custom' && (
            <span className="text-[9px] uppercase px-1.5 py-0.2 bg-paper border border-rule rounded-xs text-ink-soft">
              {row.persona}
            </span>
          )}
        </div>
      )
    },
    {
      header: "Monthly History",
      render: (row: any) => (
        <span>{row.n_rows} Months ({row.start_date} to {row.end_date})</span>
      )
    },
    {
      header: "Frequency",
      accessor: "freq",
      render: () => <span>Monthly (MS)</span>
    },
    {
      header: "Data Health",
      render: (row: any) => {
        const report = row.quality_report;
        const hasOutliers = (report?.outlier_count || 0) > 0;
        return (
          <div className="flex items-center gap-2">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${report?.passed ? 'bg-gain' : 'bg-signal'}`} />
            <span>{report?.passed ? 'Valid' : 'Flagged issues'}</span>
            {hasOutliers && (
              <span className="text-[10px] text-ink-soft">({report.outlier_count} outliers flagged)</span>
            )}
          </div>
        );
      }
    },
    {
      header: "Action",
      align: "right" as const,
      render: (row: any) => (
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={() => navigate(`/workspace?dataset=${row.id}`)}
            className="px-2.5 py-1 bg-signal text-white rounded-xs hover:opacity-90 transition-opacity font-mono text-[11px] flex items-center gap-1 font-medium"
          >
            <span>Open Forecast</span>
            <ArrowRight size={11} />
          </button>
          <button
            onClick={(e) => handleDelete(e, row.id)}
            className="p-1 text-ink-soft hover:text-loss transition-colors"
            title="Delete dataset"
          >
            <Trash2 size={13} />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-paper text-ink p-4 md:p-8 flex flex-col justify-between max-w-7xl mx-auto w-full">
      <header className="flex items-center justify-between border-b border-rule pb-4 mb-8">
        <div>
          <Link to="/" className="font-display text-2xl font-bold tracking-tight text-ink hover:text-signal">
            RevCast<span className="text-signal">.</span>
          </Link>
          <span className="font-mono text-xs text-ink-soft ml-3 hidden sm:inline">
            Monthly Revenue Ledger
          </span>
        </div>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/upload"
            className="px-3.5 py-1.5 bg-signal text-white font-mono text-xs font-semibold rounded-sm hover:opacity-90 transition-opacity flex items-center gap-1.5"
          >
            <Upload size={13} />
            <span>Upload CSV</span>
          </Link>
          <button
            onClick={() => { clearAuthToken(); navigate('/auth'); }}
            className="text-xs font-mono px-3 py-1.5 border border-rule rounded-sm hover:text-signal"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-8">
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="font-display text-2xl font-bold text-ink">
              Your Revenue Series
            </h2>
            <span className="font-mono text-xs text-ink-soft">
              {datasets.length} Active Records
            </span>
          </div>
          <p className="text-xs text-ink-soft mb-4">
            Select an existing dataset to inspect rolling forecasts, or upload new financial CSVs.
          </p>

          {/* Ledger Table */}
          {datasets.length > 0 ? (
            <Ledger
              columns={columns}
              data={datasets}
              keyExtractor={(r) => r.id}
              onRowClick={(r) => navigate(`/workspace?dataset=${r.id}`)}
            />
          ) : (
            /* Editorial Empty State with Simple Hand-Drawn Line Chart SVG */
            <div className="border border-rule bg-surface p-12 text-center rounded-sm space-y-4">
              <div className="w-24 h-16 mx-auto">
                <svg viewBox="0 0 100 60" className="w-full h-full overflow-visible">
                  <line x1="0" y1="50" x2="100" y2="50" stroke="var(--rule)" strokeWidth="1" />
                  <path
                    d="M 5 45 Q 25 30, 45 40 T 80 15 T 95 10"
                    fill="none"
                    stroke="var(--signal)"
                    strokeWidth="1.8"
                    strokeDasharray="2,2"
                  />
                  <circle cx="95" cy="10" r="3" fill="var(--signal)" />
                </svg>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">No Revenue Series Uploaded</h3>
                <p className="text-xs text-ink-soft max-w-sm mx-auto mt-1">
                  Upload your monthly accounting CSV or test instantly with one of our three benchmark datasets.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  to="/upload"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-signal text-white rounded-sm font-mono text-xs font-semibold hover:opacity-90"
                >
                  <Upload size={13} />
                  <span>Upload Your CSV File</span>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Built-in Benchmark Datasets Section */}
        <div className="pt-6 border-t border-rule">
          <Rule number="02" title="Built-In Benchmark Datasets" />
          <p className="text-xs text-ink-soft mb-4">
            Test RevCast immediately with calibrated synthetic data generated from real monthly business curves:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {demoDatasets.map((d) => (
              <div key={d.key} className="border border-rule bg-surface p-4 rounded-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-semibold text-ink">{d.name}</span>
                    <span className="font-mono text-[10px] text-signal font-medium uppercase">{d.currency}</span>
                  </div>
                  <p className="text-xs text-ink-soft leading-relaxed mb-3">
                    {d.description}
                  </p>
                  <div className="text-[10px] font-mono text-ink-soft space-y-0.5 border-t border-rule/50 pt-2 mb-3">
                    <div>Length: <span className="text-ink font-semibold">{d.n_rows} monthly rows</span></div>
                    <div>Columns: <span className="text-ink">{d.columns?.join(', ')}</span></div>
                  </div>
                </div>

                <button
                  onClick={() => handleLoadDemo(d.key)}
                  disabled={loadingDemo === d.key}
                  className="w-full py-1.5 border border-rule hover:border-signal hover:text-signal text-xs font-mono rounded-xs transition-colors flex items-center justify-center gap-1 bg-paper font-medium"
                >
                  <Play size={11} className="fill-current" />
                  <span>{loadingDemo === d.key ? "Loading..." : "Load & Inspect"}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="text-center font-mono text-xs text-ink-soft pt-8 border-t border-rule/40 mt-12">
        RevCast Financial Editorial — All metrics computed from real statistical models.
      </footer>
    </div>
  );
};
