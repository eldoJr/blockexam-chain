import React from 'react';

export const ContentLoader: React.FC = () => {
  return (
    <main className="flex-1 p-8 overflow-auto">
      <div className="mb-8">
        <div className="w-32 h-6 bg-bg-light/10 animate-pulse mb-2"></div>
        <div className="w-48 h-4 bg-bg-light/5 animate-pulse"></div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-bg-secondary rounded-lg p-6 border border-bg-light/10">
            <div className="w-24 h-4 bg-bg-light/10 animate-pulse mb-2"></div>
            <div className="w-16 h-6 bg-bg-light/5 animate-pulse"></div>
          </div>
        ))}
      </div>
    </main>
  );
};

export default ContentLoader;