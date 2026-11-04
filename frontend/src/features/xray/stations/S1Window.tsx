import React from 'react';
import { DataBadge } from '../../../components/ui/TickerStrip';
import { Term } from '../../../components/ui/TickerStrip';

interface S1WindowProps {
  data: {
    raw_revenue: number[];
    lookback_len: number;
    dates: string[];
  };
  mode: 'simple' | 'engineer';
  onHoverMonth?: (index: number | null) => void;
}

export const S1Window: React.FC<S1WindowProps> = ({ data, mode, onHoverMonth }) => {
  const rev = data?.raw_revenue || [32000, 34500, 31000, 39000, 42000, 45000, 48000, 52000, 49000, 58000, 61000, 64000];
  const maxVal = Math.max(...rev, 1);

  return (
    <div className="border border-rule bg-surface p-4 rounded-sm">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-mono text-xs uppercase tracking-wider text-signal font-semibold">
          Station 01 — Your Data Becomes a Window
        </h4>
        <DataBadge isReal={true} />
      </div>

      <p className="text-xs text-ink-soft mb-3 leading-relaxed">
        {mode === 'simple'
          ? "The model doesn't guess out of thin air. It slides a 12-month magnifying glass over your history to spot recurring seasonal rhythms."
          : `Sliding look-back window L = ${data?.lookback_len || 12} with stride 1. Transforms sequence history into supervised tensor samples [batch, L, channels] to predict horizon H direct multi-step.`
        }
      </p>

      {/* Visual Window */}
      <div className="bg-paper p-3 border border-rule rounded-sm">
        <div className="flex items-end gap-1.5 h-24 mb-2 pt-2 px-1">
          {rev.map((val, idx) => {
            const heightPct = Math.max(15, (val / maxVal) * 100);
            return (
              <div
                key={idx}
                onMouseEnter={() => onHoverMonth && onHoverMonth(idx)}
                onMouseLeave={() => onHoverMonth && onHoverMonth(null)}
                className="flex-1 flex flex-col items-center group relative cursor-pointer"
              >
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full bg-ink/70 group-hover:bg-signal transition-colors rounded-t-sm"
                />
                <span className="text-[9px] font-mono text-ink-soft mt-1">
                  M{idx + 1}
                </span>

                {/* Tooltip */}
                <div className="absolute bottom-full mb-1 hidden group-hover:block z-20 bg-surface border border-rule px-1.5 py-0.5 text-[10px] font-mono whitespace-nowrap shadow-sm">
                  ₹{val.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-ink-soft pt-1 border-t border-rule/50">
          <span>Look-back: <Term termKey="lookback_window">12 months history</Term></span>
          <span className="text-signal font-medium">Predicts: Next 12 months</span>
        </div>
      </div>

      <details className="mt-2 text-[11px] text-ink-soft cursor-pointer">
        <summary className="font-mono text-[10px] uppercase text-ink hover:text-signal">Why it matters</summary>
        <p className="mt-1 leading-normal pl-2 border-l border-rule">
          By framing time series as sliding windows, even a business with only 24 or 36 months of history creates a rich training set of multiple overlapping trajectories.
        </p>
      </details>
    </div>
  );
};
