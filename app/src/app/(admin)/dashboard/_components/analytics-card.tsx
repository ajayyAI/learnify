'use client';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { type LucideIcon, TrendingDown, TrendingUp } from 'lucide-react';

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
    <Card className={cn('relative overflow-hidden', className)}>
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div className="space-y-1">
          <CardDescription className="font-medium text-sm">
            {title}
          </CardDescription>
          <CardTitle className="font-bold text-2xl tabular-nums">
            {value}
          </CardTitle>
        </div>
        <div className="flex items-center space-x-2">
          {trend && (
            <Badge variant="outline" className="gap-1">
              {trend.positive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              <span
                className={cn(
                  trend.positive ? 'text-emerald-600' : 'text-red-600'
                )}
              >
                {trend.positive ? '+' : ''}
                {trend.value}%
              </span>
            </Badge>
          )}
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {subtitle && (
            <p className="text-muted-foreground text-sm">{subtitle}</p>
          )}
          {trend && (
            <div className="flex items-center gap-2 text-sm">
              <span
                className={cn(
                  'flex items-center gap-1 font-medium',
                  trend.positive ? 'text-emerald-600' : 'text-red-600'
                )}
              >
                {trend.positive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                {trend.positive ? 'Trending up' : 'Trending down'} this month
              </span>
            </div>
          )}
          {description && (
            <p className="text-muted-foreground text-sm">{description}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export type { AnalyticsCardProps };
