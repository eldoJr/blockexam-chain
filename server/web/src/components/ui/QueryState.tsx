import React from 'react';
import { AlertCircle, RotateCw } from 'lucide-react';
import type { ApiError } from '../../lib/api';
import { Button } from './button';
import { ContentLoader } from './LoadingState';

interface QueryStateProps<T> {
  data: T | undefined;
  error: ApiError | undefined;
  onRetry: () => void;
  children: (data: T) => React.ReactNode;
}

/** Skeleton on first load, an error panel with retry on failure, otherwise the content. */
export function QueryState<T>({ data, error, onRetry, children }: QueryStateProps<T>) {
  if (data !== undefined) return <>{children(data)}</>;
  if (error) {
    return (
      <div role="alert" className="bg-surface border border-line border-l-4 border-l-negative px-s4 py-s4 flex items-start justify-between gap-s4">
        <div className="flex items-start gap-s2">
          <AlertCircle size={18} strokeWidth={1.75} className="text-negative mt-0.5 shrink-0" />
          <div>
            <div className="text-sm font-semibold text-ink">Could not load this page</div>
            <div className="text-sm text-ink-2 mt-s1">{error.message}</div>
          </div>
        </div>
        <Button variant="secondary" size="sm" icon={<RotateCw size={14} strokeWidth={1.75} />} onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }
  return <ContentLoader />;
}

export default QueryState;
