import { Button } from '@learnify/design-system/components/ui/button';
import { AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { type ReactNode, useState } from 'react';

const ValidationErrorList = ({
  errors,
  onClose,
  footer,
}: {
  errors: string[];
  onClose?: () => void;
  footer?: ReactNode;
}) => {
  const initialErrorLimit = 3;
  const [showAllErrors, setShowAllErrors] = useState(
    errors.length <= initialErrorLimit
  );
  if (!errors || errors.length === 0) return null;

  const displayErrors = showAllErrors
    ? errors
    : errors.slice(0, initialErrorLimit);
  const hasMoreErrors = errors.length > initialErrorLimit;

  return (
    <div className="space-y-6">
      <div className="max-h-[60vh] overflow-y-auto py-4">
        <ul className="space-y-4">
          {displayErrors.map((error, index) => (
            <li
              key={index}
              className="flex items-start gap-3 rounded-md bg-destructive/10 p-3"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-destructive" />
              <span className="font-medium text-foreground text-sm">
                {error}
              </span>
            </li>
          ))}
        </ul>

        {hasMoreErrors && (
          <div className="mt-4 flex justify-center">
            <Button
              variant="link"
              onClick={() => setShowAllErrors(!showAllErrors)}
              className="text-brand"
            >
              {showAllErrors ? (
                <>
                  Show less <ChevronUp className="ml-1 inline-block h-4 w-4" />
                </>
              ) : (
                <>
                  Show {errors.length - initialErrorLimit} more errors{' '}
                  <ChevronDown className="ml-1 inline-block h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      {footer || (
        <div className="flex justify-end pt-2">
          <Button onClick={onClose} variant="default" size="lg">
            Got it
          </Button>
        </div>
      )}
    </div>
  );
};

export default ValidationErrorList;
