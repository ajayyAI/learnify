'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { cn } from '@learnify/design-system/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface AnalyticsCardProps {
  title: string;
  value: string | number;
  description?: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    positive: boolean;
  };
  className?: string;
}

export const AnalyticsCard = ({
  title,
  value,
  description,
  subtitle,
  icon: Icon,
  trend,
  className,
}: AnalyticsCardProps) => {
  return (
    <Card className={cn('h-full', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="font-medium text-sm">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="font-bold text-2xl">{value}</div>
        {subtitle && (
          <p className="text-muted-foreground text-xs">{subtitle}</p>
        )}
        {trend && (
          <p className="text-muted-foreground text-xs">
            <span
              className={cn(
                'mr-1',
                trend.positive ? 'text-emerald-500' : 'text-destructive'
              )}
            >
              {trend.positive ? '+' : ''}
              {trend.value}%
            </span>
            from last month
          </p>
        )}
        {description && (
          <p className="text-muted-foreground text-xs">{description}</p>
        )}
      </CardContent>
    </Card>
  );
};

export type { AnalyticsCardProps };
