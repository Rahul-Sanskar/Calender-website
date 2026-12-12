import React, { Suspense } from 'react';

// Separately loaded bundle so Fabric.js never impacts homepage or lightweight utility pages
const LazyStudioWorkspace = React.lazy(() => import('./StudioWorkspace'));

export const StudioLoader: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen bg-[#111110] text-[#FAF8F4] flex flex-col items-center justify-center gap-4 p-6">
          <div className="w-10 h-10 rounded-full border-2 border-[#2E2C28] border-t-[#C83E2B] animate-spin" />
          <div className="text-center space-y-1">
            <p className="font-serif text-2xl">Opening Daypress Design Studio</p>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#8C867C]">
              Loading Fabric.js Canvas · 100% Local Browser Workspace
            </p>
          </div>
        </div>
      }
    >
      <LazyStudioWorkspace />
    </Suspense>
  );
};
