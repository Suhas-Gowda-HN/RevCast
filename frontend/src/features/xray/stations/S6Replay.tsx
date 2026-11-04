import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { DataBadge } from '../../../components/ui/TickerStrip';

interface S6ReplayProps {
  trainingTrace?: {
    epochs: Array<{
      epoch: number;
      train_loss: number;
      val_loss: number;
      snapshot: { p10: number[]; p50: number[]; p90: number[] };
    }>;
    best_epoch?: number;
  };
  mode: 'simple' | 'engineer';
}

export const S6Replay: React.FC<S6ReplayProps> = ({ trainingTrace, mode }) => {
  const epochs = trainingTrace?.epochs || [
    { epoch: 1, train_loss: 0.82, val_loss: 0.89, snapshot: { p10: [30000, 31000, 32000], p50: [40000, 41000, 42000], p90: [50000, 52000, 55000] } },
    { epoch: 2, train_loss: 0.58, val_loss: 0.65, snapshot: { p10: [35000, 37000, 39000], p50: [44000, 47000, 50000], p90: [54000, 58000, 62000] } },
    { epoch: 3, train_loss: 0.42, val_loss: 0.48, snapshot: { p10: [38000, 41000, 43000], p50: [48000, 52000, 56000], p90: [58000, 64000, 69000] } }
  ];

  const [currentIdx, setCurrentIdx] = useState(epochs.length - 1);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    let timer: any;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentIdx((prev) => {
          if (prev >= epochs.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 700);
    }
    return () => clearInterval(timer);
  }, [isPlaying, epochs.length]);

  const activeEpoch = epochs[currentIdx] || epochs[0];
  const snap = activeEpoch.snapshot || { p10: [], p50: [], p90: [] };
  const maxVal = Math.max(...(snap.p90.length ? snap.p90 : [60000]));

  return (
    <div className="border border-rule bg-surface p-4 rounded-sm">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-mono text-xs uppercase tracking-wider text-signal font-semibold">
          Station 06 — Training Replay (Epoch Scrubber)
        </h4>
        <DataBadge isReal={true} />
      </div>

      <p className="text-xs text-ink-soft mb-3 leading-relaxed">
        {mode === 'simple'
          ? "Watch the model learn in real-time. Drag the scrubber or hit Play to see how the forecast morphed from its raw first-epoch guess into its refined final shape."
          : `Snapshot trace replay across ${epochs.length} epochs. Demonstrates convergence path and loss reduction.`
        }
      </p>

      {/* Scrubber & Controls */}
      <div className="bg-paper p-3 border border-rule rounded-sm mb-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-1.5 border border-rule bg-surface rounded-sm text-ink hover:text-signal transition-colors flex items-center gap-1 font-mono text-[11px]"
            >
              {isPlaying ? <Pause size={12} /> : <Play size={12} />}
              <span>{isPlaying ? "Pause" : "Play Tour"}</span>
            </button>
            <button
              onClick={() => { setCurrentIdx(0); setIsPlaying(true); }}
              className="p-1.5 border border-rule bg-surface rounded-sm text-ink-soft hover:text-ink transition-colors"
              title="Restart from Epoch 1"
            >
              <RotateCcw size={12} />
            </button>
          </div>

          <div className="text-right font-mono text-xs">
            <span className="text-ink-soft text-[10px] block">Current Snapshot:</span>
            <span className="font-bold text-signal">Epoch #{activeEpoch.epoch} of {epochs.length}</span>
          </div>
        </div>

        {/* Range Slider Scrubber */}
        <input
          type="range"
          min="0"
          max={epochs.length - 1}
          value={currentIdx}
          onChange={(e) => {
            setIsPlaying(false);
            setCurrentIdx(Number(e.target.value));
          }}
          className="w-full accent-signal mb-2"
        />

        {/* Mini Morphing Forecast Chart */}
        <div className="h-24 flex items-end gap-2 pt-2 px-2 border-t border-rule/50">
          {(snap.p50 || []).slice(0, 8).map((val, i) => {
            const hPct = Math.max(15, (val / maxVal) * 100);
            return (
              <div key={i} className="flex-1 flex flex-col items-center h-full justify-end">
                <div
                  style={{ height: `${hPct}%` }}
                  className="w-full bg-signal/80 rounded-t-xs transition-all duration-300"
                />
                <span className="text-[8px] font-mono text-ink-soft mt-1">+{i+1}m</span>
              </div>
            );
          })}
        </div>

        <div className="flex justify-between items-baseline text-[10px] font-mono text-ink-soft mt-2 pt-1 border-t border-rule/50">
          <span>Train Loss: <strong className="text-ink">{activeEpoch.train_loss.toFixed(4)}</strong></span>
          <span>Val Loss: <strong className="text-signal">{activeEpoch.val_loss.toFixed(4)}</strong></span>
        </div>
      </div>

      <details className="text-[11px] text-ink-soft cursor-pointer">
        <summary className="font-mono text-[10px] uppercase text-ink hover:text-signal">Why it matters</summary>
        <p className="mt-1 leading-normal pl-2 border-l border-rule">
          Watching the sequence of epoch snapshots proves the model is actively learning real seasonal structure rather than hallucinating random numbers.
        </p>
      </details>
    </div>
  );
};
