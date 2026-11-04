import React, { useState, useEffect } from 'react';
import { CheckCircle2, HelpCircle, Sun, Moon, Zap, ZapOff } from 'lucide-react';
import { api } from '../../api/client';

export const TickerStrip: React.FC<{ items?: Array<{ label: string; value: string; metric: string }>; className?: string }> = ({
  items = [
    { label: "Cafe Bella Vista", value: "Next month ₹5.42 L", metric: "sMAPE 8.9%" },
    { label: "Academic Tutor", value: "Next month ₹44.5 K", metric: "sMAPE 11.4%" },
    { label: "SaaS Enterprise", value: "Next month ₹22.8 L", metric: "sMAPE 4.3%" },
    { label: "Retail Shop", value: "Next month ₹8.15 L", metric: "sMAPE 6.8%" },
    { label: "Consulting Agency", value: "Next month ₹14.3 L", metric: "sMAPE 9.2%" }
  ],
  className = ""
}) => {
  return (
    <div className={`overflow-hidden border-y border-rule bg-surface/50 py-2.5 select-none ${className}`}>
      <div className="flex w-max animate-ticker hover:[animation-play-state:paused] gap-12 font-mono text-xs text-ink-soft">
        {[...items, ...items, ...items].map((item, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="font-medium text-ink">{item.label}</span>
            <span>·</span>
            <span className="text-signal font-semibold tabular-nums">{item.value}</span>
            <span>·</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-paper border border-rule/60 text-ink tabular-nums">{item.metric}</span>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes ticker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-33.333%); }
        }
        .animate-ticker {
          animation: ticker 28s linear infinite;
        }
      `}</style>
    </div>
  );
};

export const DataBadge: React.FC<{ isReal?: boolean; label?: string; className?: string }> = ({
  isReal = true,
  label,
  className = ""
}) => {
  return (
    <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10px] font-mono tracking-wider uppercase border ${
      isReal
        ? 'border-gain/40 text-gain bg-gain/5'
        : 'border-rule text-ink-soft bg-paper'
    } ${className}`}>
      {isReal ? (
        <>
          <CheckCircle2 size={11} className="text-gain shrink-0" />
          <span>{label || "Real values from your model"}</span>
        </>
      ) : (
        <>
          <span className="w-1.5 h-1.5 rounded-full bg-ink-soft/50 shrink-0" />
          <span>{label || "Illustration"}</span>
        </>
      )}
    </div>
  );
};

export const Term: React.FC<{ termKey: string; children: React.ReactNode }> = ({ termKey, children }) => {
  const [definition, setDefinition] = useState<{ simple: string; engineer: string; term: string } | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    api.getGlossary().then((data) => {
      if (data?.terms?.[termKey]) {
        setDefinition(data.terms[termKey]);
      }
    }).catch(() => {});
  }, [termKey]);

  return (
    <span className="relative inline-block">
      <span
        onClick={() => setShowTooltip(!showTooltip)}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className="border-b border-dotted border-signal/80 cursor-help hover:text-signal transition-colors inline-flex items-center gap-0.5"
      >
        {children}
      </span>
      {showTooltip && definition && (
        <span className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-surface border border-rule shadow-lg rounded-sm text-left pointer-events-none block animate-in fade-in zoom-in-95 duration-150">
          <span className="font-mono text-[10px] text-signal font-semibold uppercase tracking-wider block mb-1">
            Glossary: {definition.term}
          </span>
          <span className="text-xs text-ink block leading-relaxed mb-1.5">
            {definition.simple}
          </span>
          <span className="font-mono text-[10px] text-ink-soft block leading-normal border-t border-rule pt-1.5">
            {definition.engineer}
          </span>
        </span>
      )}
    </span>
  );
};

export const ThemeToggle: React.FC = () => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const isDarkStored = localStorage.getItem('revcast_theme') === 'dark' ||
      (!('revcast_theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setIsDark(isDarkStored);
    if (isDarkStored) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggle = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('revcast_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('revcast_theme', 'light');
    }
  };

  return (
    <button
      onClick={toggle}
      className="p-1.5 border border-rule rounded-sm text-ink-soft hover:text-ink bg-surface transition-colors"
      title="Toggle Light / Dark theme"
      aria-label="Toggle theme"
    >
      {isDark ? <Sun size={15} /> : <Moon size={15} />}
    </button>
  );
};

export const MotionToggle: React.FC = () => {
  const [reduced, setReduced] = useState(false);

  const toggle = () => {
    const next = !reduced;
    setReduced(next);
    if (next) {
      document.documentElement.classList.add('reduce-motion');
      localStorage.setItem('revcast_reduced_motion', 'true');
    } else {
      document.documentElement.classList.remove('reduce-motion');
      localStorage.setItem('revcast_reduced_motion', 'false');
    }
  };

  return (
    <button
      onClick={toggle}
      className={`p-1.5 border border-rule rounded-sm transition-colors text-xs font-mono flex items-center gap-1 ${
        reduced ? 'bg-signal/10 text-signal border-signal/40' : 'text-ink-soft hover:text-ink bg-surface'
      }`}
      title="Toggle reduced motion"
      aria-label="Toggle reduced motion"
    >
      {reduced ? <ZapOff size={14} /> : <Zap size={14} />}
      <span className="hidden sm:inline text-[10px] uppercase">{reduced ? "Motion: Off" : "Motion: On"}</span>
    </button>
  );
};

export const Odometer: React.FC<{ value: number; prefix?: string; suffix?: string; className?: string }> = ({
  value,
  prefix = "",
  suffix = "",
  className = ""
}) => {
  const [displayVal, setDisplayVal] = useState(value);

  useEffect(() => {
    let start = displayVal;
    const end = value;
    if (start === end) return;
    const duration = 600;
    const startTime = performance.now();

    const update = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // easeOutCubic
      const ease = 1 - Math.pow(1 - progress, 3);
      const curr = Math.round(start + (end - start) * ease);
      setDisplayVal(curr);
      if (progress < 1) {
        requestAnimationFrame(update);
      }
    };
    requestAnimationFrame(update);
  }, [value]);

  return (
    <span className={`tabular-nums font-mono ${className}`}>
      {prefix}{displayVal.toLocaleString()}{suffix}
    </span>
  );
};
