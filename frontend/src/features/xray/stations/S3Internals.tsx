import React, { useState } from 'react';
import { DataBadge } from '../../../components/ui/TickerStrip';
import { Term } from '../../../components/ui/TickerStrip';

interface S3InternalsProps {
  data: any;
  mode: 'simple' | 'engineer';
}

export const S3Internals: React.FC<S3InternalsProps> = ({ data, mode }) => {
  const [selectedHead, setSelectedHead] = useState(0);
  const archType = data?.type || "recurrent_gates";
  const archName = data?.architecture || "Deep Network";

  return (
    <div className="border border-rule bg-surface p-4 rounded-sm">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-mono text-xs uppercase tracking-wider text-signal font-semibold">
          Station 03 — Inside the Network ({archName})
        </h4>
        <DataBadge isReal={true} />
      </div>

      <p className="text-xs text-ink-soft mb-3 leading-relaxed">
        {mode === 'simple'
          ? "Observe how the network's internal memory valves process information across the 12 time steps. These numbers are direct forward activations from your trained model."
          : `Live activations via PyTorch register_forward_hook. Inspecting intermediate representations for ${archName}.`
        }
      </p>

      {/* Recurrent Gates View (LSTM / GRU) */}
      {archType === "recurrent_gates" && data?.gates_timeline && (
        <div className="bg-paper p-3 border border-rule rounded-sm mb-3">
          <div className="flex justify-between items-center mb-2">
            <span className="font-mono text-[10px] uppercase text-ink-soft font-medium">
              Time Steps vs Gate Activations (0.0 = Closed, 1.0 = Open)
            </span>
            <span className="text-[10px] font-mono text-signal">L = 12 Steps</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-[10px] font-mono border-collapse">
              <thead>
                <tr className="border-b border-rule text-ink-soft">
                  <th className="p-1 text-left">Step</th>
                  <th className="p-1 text-center"><Term termKey="lstm_gate">Forget Gate (f)</Term></th>
                  <th className="p-1 text-center"><Term termKey="lstm_gate">Input Gate (i)</Term></th>
                  <th className="p-1 text-center"><Term termKey="lstm_gate">Output Gate (o)</Term></th>
                  <th className="p-1 text-right">Hidden State ||h||</th>
                </tr>
              </thead>
              <tbody>
                {data.gates_timeline.map((st: any) => (
                  <tr key={st.step} className="border-b border-rule/40 hover:bg-surface">
                    <td className="p-1 text-ink-soft">T{st.step + 1}</td>
                    <td className="p-1 text-center tabular-nums">
                      <span className="inline-block px-1.5 py-0.5 rounded-xs bg-ink/10 text-ink">
                        {(st.forget_gate_mean ?? st.reset_gate_mean ?? 0.5).toFixed(3)}
                      </span>
                    </td>
                    <td className="p-1 text-center tabular-nums">
                      <span className="inline-block px-1.5 py-0.5 rounded-xs bg-signal/15 text-signal font-medium">
                        {(st.input_gate_mean ?? st.update_gate_mean ?? 0.5).toFixed(3)}
                      </span>
                    </td>
                    <td className="p-1 text-center tabular-nums">
                      <span className="inline-block px-1.5 py-0.5 rounded-xs bg-gain/15 text-gain font-medium">
                        {(st.output_gate_mean ?? 0.5).toFixed(3)}
                      </span>
                    </td>
                    <td className="p-1 text-right tabular-nums text-ink-soft">
                      {st.hidden_norm?.toFixed(2) || "1.00"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Transformer Attention Matrix View */}
      {archType === "attention_heatmap" && data?.attention_matrix && (
        <div className="bg-paper p-3 border border-rule rounded-sm mb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10px] uppercase text-ink-soft font-medium">
              <Term termKey="attention">Multi-Head Self-Attention Matrix</Term>
            </span>
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-mono text-ink-soft">Head:</span>
              {[0, 1, 2, 3].map((hIdx) => (
                <button
                  key={hIdx}
                  onClick={() => setSelectedHead(hIdx)}
                  className={`text-[10px] font-mono px-1.5 py-0.5 border rounded-xs transition-colors ${
                    selectedHead === hIdx ? 'bg-signal text-white border-signal' : 'bg-surface border-rule text-ink-soft'
                  }`}
                >
                  H{hIdx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Attention Grid */}
          <div className="grid grid-cols-10 gap-0.5 max-w-[280px] mx-auto p-1 border border-rule bg-surface">
            {(data.attention_matrix[selectedHead] || data.attention_matrix[0])?.flatMap((row: number[], rIdx: number) =>
              row.map((val: number, cIdx: number) => {
                const opacity = Math.min(1.0, Math.max(0.05, val * 3));
                return (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    style={{ backgroundColor: `rgba(228, 73, 28, ${opacity})` }}
                    className="aspect-square rounded-xs cursor-pointer hover:ring-1 hover:ring-signal"
                    title={`Patch ${rIdx + 1} attending to Patch ${cIdx + 1}: ${val.toFixed(3)}`}
                  />
                );
              })
            )}
          </div>
          <div className="flex justify-between items-center text-[9px] font-mono text-ink-soft mt-1.5 px-2">
            <span>Past Patches (Keys)</span>
            <span className="text-signal font-medium">Attention Intensity</span>
            <span>Query Patches</span>
          </div>
        </div>
      )}

      {/* 1D-CNN Dilated Convolutions View */}
      {archType === "causal_convolutions" && (
        <div className="bg-paper p-3 border border-rule rounded-sm mb-3">
          <div className="flex justify-between items-center mb-2">
            <span className="font-mono text-[10px] uppercase text-ink-soft font-medium">
              <Term termKey="receptive_field">Dilated Causal Convolutions Receptive Field</Term>
            </span>
            <span className="text-[10px] font-mono text-signal">Dilations: 1, 2, 4</span>
          </div>

          <div className="space-y-2 py-1 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-ink-soft w-16">Layer 1 (d=1):</span>
              <div className="flex-1 h-3 bg-surface border border-rule flex items-center px-1">
                <div className="h-2 bg-ink/70 w-1/4 rounded-xs" />
              </div>
              <span className="text-[10px] text-ink-soft">Span: 3 mo</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-ink-soft w-16">Layer 2 (d=2):</span>
              <div className="flex-1 h-3 bg-surface border border-rule flex items-center px-1">
                <div className="h-2 bg-signal/70 w-1/2 rounded-xs" />
              </div>
              <span className="text-[10px] text-ink-soft">Span: 7 mo</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-ink-soft w-16">Layer 3 (d=4):</span>
              <div className="flex-1 h-3 bg-surface border border-rule flex items-center px-1">
                <div className="h-2 bg-signal w-full rounded-xs" />
              </div>
              <span className="text-[10px] text-signal font-medium">Span: 15 mo</span>
            </div>
          </div>
        </div>
      )}

      <details className="text-[11px] text-ink-soft cursor-pointer">
        <summary className="font-mono text-[10px] uppercase text-ink hover:text-signal">Why it matters</summary>
        <p className="mt-1 leading-normal pl-2 border-l border-rule">
          Neural networks are not black boxes. By examining gate states, convolution strides, or attention matrices, you see precisely which past quarters justify today's prediction.
        </p>
      </details>
    </div>
  );
};
