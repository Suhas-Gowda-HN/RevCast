import React, { useState, useRef } from 'react';
import { BookOpen, Layers, Sparkles, ChevronRight, Play, Pause } from 'lucide-react';
import { S1Window } from './stations/S1Window';
import { S2Normalise } from './stations/S2Normalise';
import { S3Internals } from './stations/S3Internals';
import { S4Quantiles } from './stations/S4Quantiles';
import { S5Loss } from './stations/S5Loss';
import { S6Replay } from './stations/S6Replay';
import { S7Transfer } from './stations/S7Transfer';

interface XRayPanelProps {
  xrayData: any;
  trainingTrace?: any;
  transferData?: any;
  forecastData?: any;
  leaderboard?: any[];
  onHoverMonth?: (idx: number | null) => void;
  className?: string;
}

export const XRayPanel: React.FC<XRayPanelProps> = ({
  xrayData,
  trainingTrace,
  transferData,
  forecastData,
  leaderboard,
  onHoverMonth,
  className = ""
}) => {
  const [mode, setMode] = useState<'simple' | 'engineer'>('simple');
  const [activeStation, setActiveStation] = useState(1);
  const [showGlossary, setShowGlossary] = useState(false);

  const stations = [
    { id: 1, name: "01 Window", label: "Look-back Window" },
    { id: 2, name: "02 RevIN", label: "Scale Normalization" },
    { id: 3, name: "03 Internals", label: "Network Gates / Attention" },
    { id: 4, name: "04 Quantiles", label: "P10, P50, P90 Heads" },
    { id: 5, name: "05 Loss", label: "Pinball Loss" },
    { id: 6, name: "06 Replay", label: "Training Morph Replay" },
    { id: 7, name: "07 Transfer", label: "Pretrained vs Fine-tuned" }
  ];

  return (
    <div className={`border border-rule bg-paper p-4 md:p-6 rounded-sm flex flex-col h-full ${className}`}>
      {/* Header with Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3 mb-4">
        <div>
          <span className="font-mono text-[10px] uppercase text-signal font-bold tracking-widest block">
            Deep Learning Visualizer
          </span>
          <h3 className="font-display text-xl text-ink font-semibold">
            Model X-Ray
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {/* Simple vs Engineer toggle */}
          <div className="inline-flex border border-rule bg-surface p-0.5 rounded-sm text-xs font-mono">
            <button
              onClick={() => setMode('simple')}
              className={`px-2.5 py-1 rounded-xs transition-colors ${
                mode === 'simple' ? 'bg-signal text-white font-medium' : 'text-ink-soft hover:text-ink'
              }`}
            >
              Simple
            </button>
            <button
              onClick={() => setMode('engineer')}
              className={`px-2.5 py-1 rounded-xs transition-colors ${
                mode === 'engineer' ? 'bg-signal text-white font-medium' : 'text-ink-soft hover:text-ink'
              }`}
            >
              Engineer
            </button>
          </div>
        </div>
      </div>

      {/* Stepper Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4 border-b border-rule/50 text-[10px] font-mono select-none">
        {stations.map((st) => (
          <button
            key={st.id}
            onClick={() => setActiveStation(st.id)}
            className={`px-2.5 py-1 rounded-xs whitespace-nowrap border transition-colors ${
              activeStation === st.id
                ? 'border-signal bg-signal/10 text-signal font-semibold'
                : 'border-rule/60 bg-surface text-ink-soft hover:text-ink'
            }`}
          >
            {st.name}
          </button>
        ))}
      </div>

      {/* Main Stations Content */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {activeStation === 1 && (
          <S1Window
            data={xrayData?.station_1}
            mode={mode}
            onHoverMonth={onHoverMonth}
          />
        )}
        {activeStation === 2 && (
          <S2Normalise
            data={xrayData?.station_2}
            mode={mode}
          />
        )}
        {activeStation === 3 && (
          <S3Internals
            data={xrayData?.station_3}
            mode={mode}
          />
        )}
        {activeStation === 4 && (
          <S4Quantiles
            forecasts={forecastData}
            coverage={leaderboard?.[0]?.coverage}
            mode={mode}
          />
        )}
        {activeStation === 5 && (
          <S5Loss
            trainingTrace={trainingTrace}
            mode={mode}
          />
        )}
        {activeStation === 6 && (
          <S6Replay
            trainingTrace={trainingTrace}
            mode={mode}
          />
        )}
        {activeStation === 7 && (
          <S7Transfer
            transfer={transferData}
            leaderboard={leaderboard}
            mode={mode}
          />
        )}
      </div>

      {/* Stepper Navigation Footer */}
      <div className="flex items-center justify-between border-t border-rule pt-3 mt-4 text-xs font-mono">
        <button
          disabled={activeStation <= 1}
          onClick={() => setActiveStation(Math.max(1, activeStation - 1))}
          className="px-3 py-1 border border-rule rounded-sm bg-surface disabled:opacity-30 disabled:cursor-not-allowed hover:text-signal"
        >
          ← Previous Station
        </button>
        <span className="text-ink-soft text-[10px]">
          Station {activeStation} of 7
        </span>
        <button
          disabled={activeStation >= 7}
          onClick={() => setActiveStation(Math.min(7, activeStation + 1))}
          className="px-3 py-1 border border-rule rounded-sm bg-surface disabled:opacity-30 disabled:cursor-not-allowed hover:text-signal flex items-center gap-1"
        >
          <span>Next Station</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};
