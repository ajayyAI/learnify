import { PlayerOverlay } from './player-overlay';

export const UnavailableMessage = () => (
  <PlayerOverlay>
    <span className="text-muted-foreground">Video unavailable</span>
  </PlayerOverlay>
);
