import React from 'react';
import { Search } from 'lucide-react';

export interface TableColumn<T> {
  key: string;
  header: string;
  render: (row: T, index: number) => React.ReactNode;
  className?: string;
}

interface AdminDataTableProps<T> {
  items: T[];
  columns: TableColumn<T>[];
  getRowKey: (row: T) => string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filterSlot?: React.ReactNode;
  emptyMessage?: string;
}

export function AdminDataTable<T>({
  items,
  columns,
  getRowKey,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  filterSlot,
  emptyMessage = 'No records found.',
}: AdminDataTableProps<T>) {
  return (
    <div className="glass-surface rounded-2xl overflow-hidden border border-[var(--glass-border)]">
      {(onSearchChange || filterSlot) && (
        <div className="p-4 border-b border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {onSearchChange && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchValue ?? ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-white/[0.04] border border-[var(--glass-border)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
          )}
          {filterSlot && <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>}
        </div>
      )}

      {items.length === 0 ? (
        <div className="p-10 text-center text-sm text-[var(--text-secondary)]">{emptyMessage}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--glass-border)] bg-white/[0.02]">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] ${col.className || ''}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--glass-border)]">
              {items.map((item, idx) => (
                <tr key={getRowKey(item)} className="hover:bg-white/[0.025] transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-4 py-3.5 text-sm align-middle ${col.className || ''}`}>
                      {col.render(item, idx)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
