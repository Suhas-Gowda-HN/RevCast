import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

interface StatProps {
  label: string;
  value: string | number;
  delta?: {
    value: number | string;
    isPositive?: boolean;
    label?: string;
  };
  sublabel?: string;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export const Stat: React.FC<StatProps> = ({
  label,
  value,
  delta,
  sublabel,
  prefix = "",
  suffix = "",
  className = ""
}) => {
  return (
    <div className={`border border-rule bg-surface p-4 md:p-5 rounded-sm relative ${className}`}>
      <span className="font-mono text-[11px] uppercase tracking-wider text-ink-soft block mb-1">
        {label}
      </span>
      <div className="flex items-baseline gap-1">
        {prefix && <span className="font-display text-xl text-ink-soft">{prefix}</span>}
        <span className="font-display text-3xl md:text-4xl text-ink tracking-tight tabular-nums font-semibold">
          {value}
        </span>
        {suffix && <span className="font-mono text-sm text-ink-soft ml-0.5">{suffix}</span>}
      </div>

      {(delta || sublabel) && (
        <div className="mt-2.5 flex items-center justify-between text-xs font-mono pt-2 border-t border-rule/50">
          {delta && (
            <div className={`flex items-center gap-0.5 font-medium ${delta.isPositive ? 'text-gain' : delta.isPositive === false ? 'text-loss' : 'text-ink-soft'}`}>
              {delta.isPositive ? <ArrowUpRight size={14} /> : delta.isPositive === false ? <ArrowDownRight size={14} /> : <Minus size={14} />}
              <span className="tabular-nums">{delta.value}</span>
              {delta.label && <span className="text-ink-soft ml-1 text-[10px] uppercase">{delta.label}</span>}
            </div>
          )}
          {sublabel && <span className="text-ink-soft text-[11px] truncate">{sublabel}</span>}
        </div>
      )}
    </div>
  );
};
