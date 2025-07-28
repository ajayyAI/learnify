'use client';

import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Check, Clock, Loader2, X } from 'lucide-react';

export type StatusType =
  | 'empty'
  | 'queued'
  | 'preparing'
  | 'uploading'
  | 'processing'
  | 'ready'
  | 'failed'
  | 'error'
  | 'incomplete'
  | 'pending';

interface StatusBadgeProps {
  status: StatusType;
  progress?: number;
  className?: string;
}

export function StatusBadge({ status, progress, className }: StatusBadgeProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'empty':
        return {
          icon: Clock,
          text: 'Empty',
          variant: 'outline' as const,
          iconClass: 'text-muted-foreground',
        };
      case 'queued':
        return {
          icon: Clock,
          text: 'Queued',
          variant: 'outline' as const,
          iconClass: 'text-muted-foreground',
        };
      case 'preparing':
        return {
          icon: Loader2,
          text: 'Preparing',
          variant: 'secondary' as const,
          iconClass: 'text-blue-600 animate-spin',
        };
      case 'uploading':
        return {
          icon: Loader2,
          text: progress ? `${Math.round(progress)}%` : 'Uploading',
          variant: 'secondary' as const,
          iconClass: 'text-blue-600 animate-spin',
        };
      case 'processing':
        return {
          icon: Loader2,
          text: 'Processing',
          variant: 'secondary' as const,
          iconClass: 'text-orange-600 animate-spin',
        };
      case 'ready':
        return {
          icon: Check,
          text: 'Ready',
          variant: 'default' as const,
          iconClass: 'text-green-600',
        };
      case 'failed':
      case 'error':
        return {
          icon: X,
          text: 'Failed',
          variant: 'destructive' as const,
          iconClass: 'text-destructive',
        };
      case 'incomplete':
        return {
          icon: AlertTriangle,
          text: 'Incomplete',
          variant: 'destructive' as const,
          iconClass: 'text-destructive',
        };
      case 'pending':
        return {
          icon: Clock,
          text: 'Pending',
          variant: 'outline' as const,
          iconClass: 'text-muted-foreground',
        };
      default:
        return {
          icon: Clock,
          text: 'Unknown',
          variant: 'outline' as const,
          iconClass: 'text-muted-foreground',
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={className}>
      <Icon size={10} className={`mr-1 ${config.iconClass}`} />
      {config.text}
    </Badge>
  );
}
