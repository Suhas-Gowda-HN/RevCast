import React, { useState } from 'react';
import { Table, Eye, EyeOff } from 'lucide-react';

interface FigureProps {
  number: number | string;
  title: string;
  caption: string;
  children: React.ReactNode;
  tableData?: Array<Record<string, any>>;
  className?: string;
}

export const Figure: React.FC<FigureProps> = ({
  number,
  title,
  caption,
  children,
  tableData,
  className = ""
}) => {
  const [showTable, setShowTable] = useState(false);

  return (
    <figure className={`border border-rule bg-surface p-4 md:p-6 rounded-sm relative flex flex-col justify-between ${className}`}>
      <div className="flex items-start justify-between border-b border-rule pb-3 mb-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-signal font-medium block">
            Fig. {number} — {title}
          </span>
          <p className="text-xs text-ink-soft mt-0.5">{caption}</p>
        </div>
        {tableData && tableData.length > 0 && (
          <button
            onClick={() => setShowTable(!showTable)}
            className="flex items-center gap-1 text-[11px] font-mono text-ink-soft hover:text-signal border border-rule px-2 py-1 rounded-sm bg-paper transition-colors"
            title="Toggle data table alternative for accessibility"
          >
            {showTable ? <EyeOff size={12} /> : <Eye size={12} />}
            <span>{showTable ? "Chart" : "Data"}</span>
          </button>
        )}
      </div>

      <div className="min-h-[220px] flex-1 flex flex-col justify-center">
        {showTable && tableData ? (
          <div className="overflow-x-auto max-h-[300px] text-xs font-mono">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-rule text-ink-soft text-left">
                  {Object.keys(tableData[0]).map((k) => (
                    <th key={k} className="p-1.5 uppercase text-[10px]">{k}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableData.slice(0, 12).map((row, i) => (
                  <tr key={i} className="border-b border-rule/50 hover:bg-paper">
                    {Object.values(row).map((v, j) => (
                      <td key={j} className="p-1.5 tabular-nums">{String(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          children
        )}
      </div>
    </figure>
  );
};
