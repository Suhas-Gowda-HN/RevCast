import React from 'react';

interface LedgerColumn<T> {
  header: string;
  accessor?: keyof T;
  render?: (row: T, index: number) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
}

interface LedgerProps<T> {
  columns: LedgerColumn<T>[];
  data: T[];
  keyExtractor: (row: T, index: number) => string | number;
  onRowClick?: (row: T) => void;
  className?: string;
  emptyMessage?: string;
}

export function Ledger<T>({
  columns,
  data,
  keyExtractor,
  onRowClick,
  className = "",
  emptyMessage = "No records recorded."
}: LedgerProps<T>) {
  return (
    <div className={`overflow-x-auto border border-rule bg-surface rounded-sm ${className}`}>
      <table className="w-full text-left border-collapse text-xs font-mono">
        <thead>
          <tr className="border-b border-rule bg-paper/60 text-ink-soft uppercase text-[10px] tracking-wider">
            {columns.map((col, idx) => (
              <th
                key={idx}
                className={`py-2.5 px-3 font-medium ${
                  col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                } ${col.className || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="py-8 text-center text-ink-soft italic">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr
                key={keyExtractor(row, rowIdx)}
                onClick={() => onRowClick && onRowClick(row)}
                className={`border-b border-rule/50 transition-colors ${
                  onRowClick ? 'cursor-pointer hover:bg-paper/80' : ''
                }`}
              >
                {columns.map((col, colIdx) => (
                  <td
                    key={colIdx}
                    className={`py-2.5 px-3 tabular-nums ${
                      col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                    } ${col.className || ''}`}
                  >
                    {col.render ? col.render(row, rowIdx) : col.accessor ? String(row[col.accessor]) : null}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export const Rule: React.FC<{ number?: string; title?: string; className?: string }> = ({
  number,
  title,
  className = ""
}) => {
  return (
    <div className={`flex items-center gap-3 my-8 ${className}`}>
      {number && (
        <span className="font-mono text-xs font-semibold text-signal uppercase tracking-widest whitespace-nowrap">
          {number}
        </span>
      )}
      {title && (
        <span className="font-mono text-xs text-ink uppercase tracking-wider font-medium whitespace-nowrap">
          — {title}
        </span>
      )}
      <div className="h-[1px] bg-rule w-full flex-1" />
    </div>
  );
};

export const Marginalia: React.FC<{
  type?: 'warning' | 'note' | 'signal';
  title?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ type = 'note', title, children, className = "" }) => {
  const borderCol = type === 'warning' ? 'border-signal' : type === 'signal' ? 'border-signal' : 'border-rule';
  return (
    <aside className={`border-l-2 ${borderCol} pl-3 py-1 text-xs text-ink-soft italic font-sans ${className}`}>
      {title && <span className="font-mono font-medium not-italic uppercase tracking-wider text-[10px] text-ink block mb-0.5">{title}</span>}
      {children}
    </aside>
  );
};
