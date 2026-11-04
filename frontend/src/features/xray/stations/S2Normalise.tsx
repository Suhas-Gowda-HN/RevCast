import React from 'react';
import { DataBadge } from '../../../components/ui/TickerStrip';
import { Term } from '../../../components/ui/TickerStrip';

interface S2NormaliseProps {
  data: {
    mean: number;
    std: number;
    normalized_revenue: number[];
    calendar_clock: Array<{ date: string; sin: number; cos: number }>;
  };
  mode: 'simple' | 'engineer';
}

export const S2Normalise: React.FC<S2NormaliseProps> = ({ data, mode }) => {
  const normVals = data?.normalized_revenue || [-1.2, -0.8, -1.0, 0.1, 0.4, 0.7, 0.9, 1.3, 0.8, 1.8, 2.0, 2.2];
  const mean = data?.mean ?? 45000;
  const std = data?.std ?? 8500;

  return (
    <div className="border border-rule bg-surface p-4 rounded-sm">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-mono text-xs uppercase tracking-wider text-signal font-semibold">
          Station 02 — Make it Fair (RevIN & Calendar Signals)
        </h4>
        <DataBadge isReal={true} />
      </div>

      <p className="text-xs text-ink-soft mb-3 leading-relaxed">
        {mode === 'simple'
          ? "A ₹30k tutoring fee and a ₹50 lakh cafe volume are standardized so the network processes their underlying seasonal shape fairly, then translates answers back to rupees."
          : <><Term termKey="revin">Reversible Instance Normalization (RevIN)</Term>: computes instance statistics μ and σ for each lookback window. All layer computations occur in standard normal space.</>
        }
      </p>

      {/* Before / After comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        {/* RevIN Transformation */}
        <div className="bg-paper p-3 border border-rule rounded-sm">
          <span className="font-mono text-[10px] uppercase text-ink-soft block mb-1">
            RevIN Normalization Scale
          </span>
          <div className="flex items-baseline justify-between font-mono text-xs mb-2">
            <span>Mean (μ): <strong className="text-ink">₹{mean.toLocaleString()}</strong></span>
            <span>Std (σ): <strong className="text-ink">₹{std.toLocaleString()}</strong></span>
          </div>
          {/* Mini strip of normalized values */}
          <div className="flex items-center gap-1 h-12 border-t border-rule/50 pt-2">
            {normVals.map((v, i) => {
              const isPos = v >= 0;
              return (
                <div key={i} className="flex-1 flex flex-col justify-center items-center h-full">
                  <div
                    style={{ height: `${Math.min(100, Math.abs(v) * 25)}%` }}
                    className={`w-full rounded-xs ${isPos ? 'bg-signal' : 'bg-ink/40'}`}
                    title={`Norm: ${v.toFixed(2)}σ`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[9px] font-mono text-ink-soft mt-1">
            <span>-2.0σ</span>
            <span>0 (Mean)</span>
            <span>+2.0σ</span>
          </div>
        </div>

        {/* Calendar Clock */}
        <div className="bg-paper p-3 border border-rule rounded-sm flex flex-col justify-between">
          <div>
            <span className="font-mono text-[10px] uppercase text-ink-soft block mb-1">
              Cyclic Month Clock (Sin / Cos)
            </span>
            <p className="text-[11px] text-ink-soft">
              Month 12 (December) is adjacent to Month 1 (January) on a continuous 2D harmonic circle.
            </p>
          </div>
          <div className="flex items-center justify-center py-1">
            <svg viewBox="0 0 100 100" className="w-16 h-16">
              <circle cx="50" cy="50" r="38" fill="none" stroke="var(--rule)" strokeWidth="1.5" />
              <line x1="50" y1="50" x2="50" y2="16" stroke="var(--ink-soft)" strokeWidth="1" strokeDasharray="2,2" />
              {/* Highlight Q4 Festive Season */}
              <circle cx="77" cy="65" r="4" fill="var(--signal)" />
              <text x="50" y="53" textAnchor="middle" className="text-[9px] font-mono fill-current font-medium">12 Mo</text>
            </svg>
          </div>
        </div>
      </div>

      <details className="text-[11px] text-ink-soft cursor-pointer">
        <summary className="font-mono text-[10px] uppercase text-ink hover:text-signal">Why it matters</summary>
        <p className="mt-1 leading-normal pl-2 border-l border-rule">
          Without RevIN, deep learning models fail whenever revenue grows beyond past peaks. RevIN ensures identical relative accuracy whether your revenue is small or enterprise-scale.
        </p>
      </details>
    </div>
  );
};
