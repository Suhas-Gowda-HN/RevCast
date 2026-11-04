import React from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface XRayToggleProps {
  isOpen: boolean;
  onToggle: () => void;
  className?: string;
}

export const XRayToggle: React.FC<XRayToggleProps> = ({ isOpen, onToggle, className = "" }) => {
  return (
    <button
      onClick={onToggle}
      className={`inline-flex items-center gap-2 px-3 py-1.5 border rounded-sm font-mono text-xs transition-all ${
        isOpen
          ? 'bg-signal text-white border-signal shadow-sm'
          : 'bg-surface text-ink border-rule hover:border-signal/60 hover:text-signal'
      } ${className}`}
      title="Toggle Model X-Ray Deep Learning Visualizer"
    >
      {isOpen ? <EyeOff size={14} /> : <Eye size={14} />}
      <span className="font-semibold tracking-wider uppercase text-[11px]">
        {isOpen ? "Model X-Ray: On" : "Model X-Ray: Off"}
      </span>
      <span className={`w-2 h-2 rounded-full ${isOpen ? 'bg-white animate-pulse' : 'bg-signal'}`} />
    </button>
  );
};
