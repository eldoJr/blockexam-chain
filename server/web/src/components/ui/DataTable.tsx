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

/** Semantic, scrollable, keyboard-reachable table with a sticky header. */
export function DataTable<T>({ caption, columns, rows, rowKey, onRowClick, selectedKey, empty = 'No records', maxHeight = 'max-h-[480px]' }: DataTableProps<T>) {
  const captionId = useId();
  const edge = (i: number) => `${i === 0 ? 'pl-s4' : ''} ${i === columns.length - 1 ? 'pr-s4' : ''}`;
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
                className={`sticky top-0 z-[1] bg-surface h-10 px-s3 text-xs font-semibold text-ink-2 border-b border-ink/70 whitespace-nowrap ${
                  c.align === 'right' ? 'text-right' : 'text-left'
                } ${edge(i)}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-s4 py-s5 text-center text-sm text-ink-3">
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
                className={`transition-colors duration-150 focus-visible:outline-offset-[-2px] ${onRowClick ? 'cursor-pointer' : ''} ${selected ? 'bg-raised' : 'hover:bg-canvas'}`}
              >
                {columns.map((c, i) => (
                  <td
                    key={c.key}
                    className={`h-12 px-s3 border-b border-line text-ink-2 whitespace-nowrap ${c.align === 'right' ? 'text-right tabular-nums' : ''} ${edge(i)} ${
                      i === 0 && selected ? 'shadow-[inset_4px_0_0_var(--accent)]' : ''
                    } ${c.className ?? ''}`}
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
