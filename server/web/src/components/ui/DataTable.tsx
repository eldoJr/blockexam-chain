import { useId } from 'react';
import type React from 'react';

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  align?: 'left' | 'right';
  className?: string;
}

interface DataTableProps<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  selectedKey?: string;
  empty?: string;
  maxHeight?: string;
}

/** Semantic, scrollable, keyboard-reachable table with sticky header. */
export function DataTable<T>({ caption, columns, rows, rowKey, onRowClick, selectedKey, empty = 'No records', maxHeight = 'max-h-[480px]' }: DataTableProps<T>) {
  const captionId = useId();
  return (
    <div role="region" aria-labelledby={captionId} tabIndex={0} className={`overflow-auto ${maxHeight} focus-visible:outline-offset-[-2px]`}>
      <table className="w-full text-sm border-separate border-spacing-0">
        <caption id={captionId} className="sr-only">
          {caption}
        </caption>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={c.key}
                scope="col"
                className={`sticky top-0 z-[1] bg-canvas h-9 px-3 text-xs font-medium text-ink-3 border-y border-line whitespace-nowrap ${
                  c.align === 'right' ? 'text-right' : 'text-left'
                } ${i === 0 ? 'pl-5' : ''} ${i === columns.length - 1 ? 'pr-5' : ''}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-5 py-12 text-center text-sm text-ink-3">
                {empty}
              </td>
            </tr>
          )}
          {rows.map((row) => {
            const key = rowKey(row);
            const selected = key === selectedKey;
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={
                  onRowClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                tabIndex={onRowClick ? 0 : undefined}
                aria-selected={onRowClick ? selected : undefined}
                className={`group transition-colors duration-150 focus-visible:outline-offset-[-2px] ${onRowClick ? 'cursor-pointer' : ''} ${
                  selected ? 'bg-accent-soft/70' : 'hover:bg-canvas'
                }`}
              >
                {columns.map((c, i) => (
                  <td
                    key={c.key}
                    className={`h-11 px-3 border-b border-line text-ink-2 whitespace-nowrap ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${
                      i === 0 ? `pl-5 ${selected ? 'shadow-[inset_2px_0_0_theme(colors.accent.DEFAULT)]' : ''}` : ''
                    } ${i === columns.length - 1 ? 'pr-5' : ''} ${c.className ?? ''}`}
                  >
                    {c.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
