import type * as React from 'react';

export const PlayerOverlay = ({ children }: { children: React.ReactNode }) => (
  <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80">
    {children}
  </div>
);
