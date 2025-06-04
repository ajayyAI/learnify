import { Loader2 } from 'lucide-react';
import { PlayerOverlay } from './player-overlay';

export const LoaderOverlay = () => (
  <PlayerOverlay>
    <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
  </PlayerOverlay>
);
