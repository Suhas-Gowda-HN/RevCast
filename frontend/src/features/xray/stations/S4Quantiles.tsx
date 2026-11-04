import React from 'react';
import { DataBadge } from '../../../components/ui/TickerStrip';
import { Term } from '../../../components/ui/TickerStrip';

interface S4QuantilesProps {
  forecasts?: Array<{ month: string; p10: number; p50: number; p90: number }>;
  coverage?: number;
  mode: 'simple' | 'engineer';
}

export const S4Quantiles: React.FC<S4QuantilesProps> = ({ forecasts = [], coverage = 78.4, mode }) => {
  const samplePoints = forecasts.slice(0, 6);

  return (
    <div className="border border-rule bg-surface p-4 rounded-sm">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-mono text-xs uppercase tracking-wider text-signal font-semibold">
          Station 04 — Three Answers at Once (Quantile Heads)
        </h4>
        <DataBadge isReal={true} />
      </div>

      <p className="text-xs text-ink-soft mb-3 leading-relaxed">
        {mode === 'simple'
          ? "The model never delivers an over-confident single number. Instead, its final layer calculates three bounds simultaneously: a pessimistic floor (P10), the expected median (P50), and an optimistic ceiling (P90)."
          : <>Simultaneous multi-horizon <Term termKey="quantile">quantile heads</Term> outputting shape [batch, H, 3]. Enforced via a post-projection sorting guard to strictly guarantee P10 ≤ P50 ≤ P90.</>
        }
      </p>

      {/* Visual Quantiles Growth */}
      <div className="bg-paper p-3 border border-rule rounded-sm mb-3">
        <div className="flex justify-between items-baseline mb-2">
          <span className="font-mono text-[10px] uppercase text-ink-soft">
            Forward Quantiles (Next 6 Months)
          </span>
          <span className="font-mono text-[11px] text-gain font-medium">
            Empirical Coverage: {coverage}% (Target ~80%)
          </span>
        </div>

        <div className="space-y-2 py-1">
          {samplePoints.map((pt, idx) => (
            <div key={idx} className="flex items-center gap-2 font-mono text-[11px]">
              <span className="w-10 text-ink-soft text-[10px]">{pt.month || `+${idx + 1}m`}</span>
              
              {/* Quantile triple bar */}
              <div className="flex-1 bg-surface border border-rule h-5 rounded-xs relative flex items-center px-1">
                {/* P10 - P90 interval band */}
                <div className="absolute left-[15%] right-[15%] h-3 bg-band border-x border-signal/40 rounded-xs" />
                {/* P50 median marker */}
                <div className="absolute left-[50%] -translate-x-1/2 w-1.5 h-4 bg-signal rounded-xs" />
              </div>

              <div className="w-28 text-right text-[10px] tabular-nums text-ink-soft">
                <span>₹{(pt.p50 / 1000).toFixed(0)}k</span>
                <span className="text-[9px] text-ink-soft/70 ml-1">
                  [{(pt.p10 / 1000).toFixed(0)}k–{(pt.p90 / 1000).toFixed(0)}k]
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-[9px] font-mono text-ink-soft pt-2 border-t border-rule/50 mt-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-band border border-signal/40 rounded-xs inline-block" />
            <span>P10–P90 Band (80% confidence interval)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-3 bg-signal rounded-xs inline-block" />
            <span>P50 Expected Median</span>
          </div>
        </div>
      </div>

      <details className="text-[11px] text-ink-soft cursor-pointer">
        <summary className="font-mono text-[10px] uppercase text-ink hover:text-signal">Why it matters</summary>
        <p className="mt-1 leading-normal pl-2 border-l border-rule">
          In finance and inventory planning, predicting one number leads to under-staffing or cash shortfalls. A calibrated 80% interval tells you what cash buffer you genuinely need.
        </p>
      </details>
    </div>
  );
};
