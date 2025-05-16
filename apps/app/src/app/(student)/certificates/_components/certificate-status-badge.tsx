import { Badge } from '@learnify/design-system/components/ui/badge';
import { cn } from '@learnify/design-system/lib/utils';
import { CheckCircleIcon, XCircleIcon } from 'lucide-react';

interface CertificateStatusBadgeProps {
  status: 'ISSUED' | 'REVOKED';
  className?: string;
}

export function CertificateStatusBadge({
  status,
  className,
}: CertificateStatusBadgeProps) {
  const isValid = status === 'ISSUED';

  return (
    <Badge
      variant={isValid ? 'default' : 'destructive'}
      className={cn(
        'flex min-w-[80px] items-center justify-center gap-1.5 px-2.5 py-0.5 font-medium text-xs',
        className
      )}
    >
      {isValid ? (
        <CheckCircleIcon className="h-3 w-3 shrink-0" />
      ) : (
        <XCircleIcon className="h-3 w-3 shrink-0" />
      )}
      <span className="truncate">{isValid ? 'Valid' : 'Revoked'}</span>
    </Badge>
  );
}
