import { Button } from '@learnify/design-system/components/ui/button';
import { PlayerOverlay } from './player-overlay';

interface ErrorOverlayProps {
  error: string;
  onRetry: () => void;
}

export const ErrorOverlay = ({ error, onRetry }: ErrorOverlayProps) => (
  <PlayerOverlay>
    <div className="flex flex-col items-center justify-center gap-2 p-4">
      <span className="text-center text-red-400">{error}</span>
      <Button
        variant="outline"
        onClick={onRetry}
        className="mt-2 rounded-lg bg-purple-600 px-4 py-2 text-white hover:bg-purple-700"
      >
        Retry
      </Button>
    </div>
  </PlayerOverlay>
);
