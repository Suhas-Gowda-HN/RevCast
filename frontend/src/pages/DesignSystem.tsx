import React from 'react';
import { Link } from 'react-router-dom';
import { Figure } from '../components/ui/Figure';
import { Stat } from '../components/ui/Stat';
import { Ledger, Rule, Marginalia } from '../components/ui/Ledger';
import { TickerStrip, DataBadge, Term, ThemeToggle, MotionToggle, Odometer } from '../components/ui/TickerStrip';

export const DesignSystem: React.FC = () => {
  const sampleLedger = [
    { model: "Transformer (PatchTST)", type: "Deep Learning", smape: "8.95%", rank: "1" },
    { model: "GRU Recurrent Net", type: "Deep Learning", smape: "10.05%", rank: "2" },
    { model: "LSTM Recurrent Net", type: "Deep Learning", smape: "10.16%", rank: "3" },
    { model: "ETS (Holt-Winters)", type: "Classical Baseline", smape: "10.56%", rank: "4" }
  ];

  return (
    <div className="min-h-screen bg-paper text-ink p-4 md:p-8 max-w-6xl mx-auto w-full selection:bg-signal selection:text-white space-y-12">
      <header className="flex items-center justify-between border-b border-rule pb-4">
        <div>
          <Link to="/" className="font-display text-2xl font-bold tracking-tight text-ink hover:text-signal">
            RevCast<span className="text-signal">.</span>
          </Link>
          <span className="font-mono text-xs text-ink-soft ml-3">
            Financial Editorial Design System Primitives
          </span>
        </div>
        <div className="flex items-center gap-3">
          <MotionToggle />
          <ThemeToggle />
          <Link to="/" className="text-xs font-mono px-3 py-1.5 border border-rule rounded-sm hover:text-signal">
            Back to Home
          </Link>
        </div>
      </header>

      {/* Section 1: Color Tokens */}
      <section className="space-y-4">
        <Rule number="01" title="Color Tokens" />
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono text-xs">
          <div className="p-3 border border-rule bg-paper rounded-sm">
            <span className="block font-bold">--paper</span>
            <span className="text-[10px] text-ink-soft">Page background</span>
          </div>
          <div className="p-3 border border-rule bg-surface rounded-sm">
            <span className="block font-bold">--surface</span>
            <span className="text-[10px] text-ink-soft">Cards & panels</span>
          </div>
          <div className="p-3 border border-rule bg-ink text-paper rounded-sm">
            <span className="block font-bold">--ink</span>
            <span className="text-[10px] opacity-80">Primary text</span>
          </div>
          <div className="p-3 border border-rule bg-signal text-white rounded-sm">
            <span className="block font-bold">--signal</span>
            <span className="text-[10px] opacity-80">The single accent</span>
          </div>
          <div className="p-3 border border-rule bg-gain text-white rounded-sm">
            <span className="block font-bold">--gain</span>
            <span className="text-[10px] opacity-80">Positive change</span>
          </div>
        </div>
      </section>

      {/* Section 2: Stats Component */}
      <section className="space-y-4">
        <Rule number="02" title="Stat Component (KPIs)" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Stat
            label="Next Month Forecast"
            value="₹5.42 L"
            sublabel="P50 Expected Median"
          />
          <Stat
            label="Next 12-Month Total"
            value="₹64.8 L"
            delta={{ value: "14.2%", isPositive: true, label: "YoY" }}
          />
          <Stat
            label="Backtest Error"
            value="8.9%"
            delta={{ value: "3.4%", isPositive: false, label: "vs Baseline" }}
            sublabel="sMAPE across 12 folds"
          />
        </div>
      </section>

      {/* Section 3: Figure Component */}
      <section className="space-y-4">
        <Rule number="03" title="Figure Component with Data Table Fallback" />
        <Figure
          number="1"
          title="Sample Seasonality Breakdown"
          caption="Every chart has an explicit number, caption, and an accessible data table alternative."
          tableData={sampleLedger}
        >
          <div className="h-28 flex items-center justify-center font-mono text-xs text-ink-soft border border-dashed border-rule rounded-xs">
            [ Editorial Chart Canvas ]
          </div>
        </Figure>
      </section>

      {/* Section 4: Ledger Table & Marginalia */}
      <section className="space-y-4">
        <Rule number="04" title="Ledger Table & Marginalia" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Ledger
              columns={[
                { header: "Rank", accessor: "rank", className: "w-12 font-bold" },
                { header: "Model Name", accessor: "model" },
                { header: "Type", accessor: "type" },
                { header: "sMAPE", accessor: "smape", align: "right" }
              ]}
              data={sampleLedger}
              keyExtractor={(r) => r.rank}
            />
          </div>
          <div className="space-y-4">
            <Marginalia type="signal" title="Margin Warning">
              Statistical notice: series length is under 36 months; baselines compared automatically.
            </Marginalia>
            <Marginalia type="note" title="Editorial Note">
              All numbers formatted with tabular numerals so the layout never jumps during updates.
            </Marginalia>
          </div>
        </div>
      </section>

      {/* Section 5: Glossary Terms & Badges */}
      <section className="space-y-4">
        <Rule number="05" title="Interactive Glossary Terms & Badges" />
        <div className="p-4 border border-rule bg-surface rounded-sm space-y-4">
          <p className="text-xs text-ink leading-relaxed">
            Hover or tap on these dotted terms to reveal plain-English definitions:{" "}
            <Term termKey="revin">RevIN</Term>,{" "}
            <Term termKey="lstm_gate">LSTM gate</Term>,{" "}
            <Term termKey="attention">Attention</Term>, and{" "}
            <Term termKey="pinball_loss">Pinball loss</Term>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <DataBadge isReal={true} />
            <DataBadge isReal={false} />
            <div className="font-mono text-xs">
              Odometer Counter: <Odometer value={542000} prefix="₹" />
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Ticker Strip */}
      <section className="space-y-4">
        <Rule number="06" title="Ticker Strip" />
        <TickerStrip />
      </section>

      <footer className="text-center font-mono text-xs text-ink-soft pt-8 border-t border-rule/40">
        RevCast Design System — Handcrafted without generic AI templates.
      </footer>
    </div>
  );
};
