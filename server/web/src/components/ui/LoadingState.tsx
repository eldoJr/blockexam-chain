import React from 'react';

/** Static skeleton; shimmer only when motion is allowed. */
export const ContentLoader: React.FC = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading">
    {Array.from({ length: 6 }, (_, i) => (
      <div key={i} className="bg-surface border border-line rounded-xl p-6">
        <div className="w-24 h-3 rounded bg-raised motion-safe:animate-pulse mb-4" />
        <div className="w-16 h-6 rounded bg-raised motion-safe:animate-pulse" />
      </div>
    ))}
  </div>
);

export default ContentLoader;
