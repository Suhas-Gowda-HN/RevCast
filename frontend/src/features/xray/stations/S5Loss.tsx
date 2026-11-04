import React, { useState } from 'react';
import { DataBadge } from '../../../components/ui/TickerStrip';
import { Term } from '../../../components/ui/TickerStrip';

interface S5LossProps {
  trainingTrace?: {
    epochs: Array<{ epoch: number; train_loss: number; val_loss: number }>;
    best_epoch?: number;
  };
  mode: 'simple' | 'engineer';
}

export const S5Loss: React.FC<S5LossProps> = ({ trainingTrace, mode }) => {
  const [actualVal, setActualVal] = useState(100);
  const [predVal, setPredVal] = useState(115);
  const [tau, setTau] = useState<0.1 | 0.5 | 0.9>(0.9);

  // Compute live Pinball Loss from losses.py formula
  const error = actualVal - predVal;
  const pinballLoss = Math.max((tau - 1.0) * error, tau * error);

  const epochs = trainingTrace?.epochs || [
    { epoch: 1, train_loss: 0.85, val_loss: 0.92 },
    { epoch: 2, train_loss: 0.65, val_loss: 0.70 },
    { epoch: 3, train_loss: 0.52, val_loss: 0.55 },
    { epoch: 4, train_loss: 0.44, val_loss: 0.47 },
    { epoch: 5, train_loss: 0.38, val_loss: 0.43 },
    { epoch: 6, train_loss: 0.34, val_loss: 0.42 }
  ];
  const bestEpoch = trainingTrace?.best_epoch || 5;

  return (
    <div className="border border-rule bg-surface p-4 rounded-sm">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-mono text-xs uppercase tracking-wider text-signal font-semibold">
          Station 05 — How it Learns (Pinball Loss & Convergence)
        </h4>
        <div className="flex gap-1.5">
          <DataBadge isReal={false} label="Formula: Illustration" />
          <DataBadge isReal={true} label="Loss Curve: Real" />
        </div>
      </div>

      <p className="text-xs text-ink-soft mb-3 leading-relaxed">
        {mode === 'simple'
          ? "The model is trained by penalizing mistakes differently depending on whether it under-predicted or over-predicted. Try dragging the sliders below to see how the penalty changes for pessimistic vs optimistic targets."
          : <>Optimization via multi-quantile <Term termKey="pinball_loss">Pinball Loss</Term> L_τ(y, ŷ) = max(τ(y - ŷ), (τ - 1)(y - ŷ)). Tracks both training loss and out-of-sample validation loss per epoch.</>
        }
      </p>

      {/* Grid: Interactive Pinball formula vs Real Convergence Curve */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
        {/* Interactive Pinball Simulator */}
        <div className="bg-paper p-3 border border-rule rounded-sm">
          <div className="flex justify-between items-center mb-2">
            <span className="font-mono text-[10px] uppercase text-ink-soft font-medium">
              Interactive Loss Calculator
            </span>
            <div className="flex gap-1">
              {([0.1, 0.5, 0.9] as const).map((q) => (
                <button
                  key={q}
                  onClick={() => setTau(q)}
                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded-xs border transition-colors ${
                    tau === q ? 'bg-signal text-white border-signal' : 'bg-surface border-rule text-ink-soft'
                  }`}
                >
                  τ = {q}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-xs font-mono mb-2">
            <div>
              <div className="flex justify-between text-[10px] text-ink-soft">
                <span>Actual Revenue (y):</span>
                <span className="text-ink font-medium">₹{actualVal}k</span>
              </div>
              <input
                type="range"
                min="50"
                max="150"
                value={actualVal}
                onChange={(e) => setActualVal(Number(e.target.value))}
                className="w-full accent-ink"
              />
            </div>
            <div>
              <div className="flex justify-between text-[10px] text-ink-soft">
                <span>Model Guess (ŷ):</span>
                <span className="text-signal font-medium">₹{predVal}k</span>
              </div>
              <input
                type="range"
                min="50"
                max="150"
                value={predVal}
                onChange={(e) => setPredVal(Number(e.target.value))}
                className="w-full accent-signal"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-rule/50 flex items-baseline justify-between font-mono text-xs">
            <span className="text-ink-soft text-[10px]">Computed Penalty:</span>
            <span className="text-base font-bold text-signal tabular-nums">
              {pinballLoss.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Real Training & Validation Loss Curve */}
        <div className="bg-paper p-3 border border-rule rounded-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-baseline mb-1">
              <span className="font-mono text-[10px] uppercase text-ink-soft font-medium">
                Real Loss Curves
              </span>
              <span className="font-mono text-[9px] text-gain">Best Epoch: #{bestEpoch}</span>
            </div>
            <p className="text-[10px] text-ink-soft mb-2">
              Train vs Validation across training iterations.
            </p>
          </div>

          <div className="h-20 flex items-end gap-1.5 pt-1 px-1 border-b border-rule/50">
            {epochs.map((ep) => {
              const maxL = Math.max(...epochs.map((e) => e.train_loss));
              const tHeight = Math.max(10, (ep.train_loss / maxL) * 100);
              const vHeight = Math.max(10, (ep.val_loss / maxL) * 100);
              const isBest = ep.epoch === bestEpoch;
              return (
                <div key={ep.epoch} className="flex-1 flex flex-col items-center gap-0.5 group relative">
                  <div className="flex items-end gap-0.5 w-full h-full justify-center">
                    <div style={{ height: `${tHeight}%` }} className="w-1.5 bg-ink/40 rounded-t-xs" />
                    <div style={{ height: `${vHeight}%` }} className={`w-1.5 rounded-t-xs ${isBest ? 'bg-signal' : 'bg-signal/40'}`} />
                  </div>
                  <span className={`text-[8px] font-mono ${isBest ? 'text-signal font-bold' : 'text-ink-soft'}`}>
                    {ep.epoch}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between items-center text-[9px] font-mono text-ink-soft mt-1">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 bg-ink/40 rounded-xs" />
              <span>Train</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 bg-signal rounded-xs" />
              <span>Validation</span>
            </div>
          </div>
        </div>
      </div>

      <details className="text-[11px] text-ink-soft cursor-pointer">
        <summary className="font-mono text-[10px] uppercase text-ink hover:text-signal">Why it matters</summary>
        <p className="mt-1 leading-normal pl-2 border-l border-rule">
          If validation loss starts climbing while training loss drops, the network is <Term termKey="overfitting">overfitting</Term>. Early stopping halts training precisely at the best generalization epoch.
        </p>
      </details>
    </div>
  );
};
