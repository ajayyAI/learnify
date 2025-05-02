'use client';

import type { EnhancedChartData } from '@/hooks/dashboard';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface EnrollmentChartProps {
  data: EnhancedChartData[];
  title: string;
  description?: string;
}

export const EnrollmentChart = ({
  data,
  title,
  description,
}: EnrollmentChartProps) => {
  return (
    <Card className="col-span-4">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{
                top: 10,
                right: 30,
                left: 0,
                bottom: 0,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                dataKey="name"
                tick={{ fill: 'hsl(var(--foreground))' }}
                tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: 'hsl(var(--foreground))' }}
                tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: 'hsl(var(--foreground))' }}
                tickLine={{ stroke: 'hsl(var(--muted-foreground))' }}
                axisLine={{ stroke: 'hsl(var(--border))' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '6px',
                  color: 'hsl(var(--foreground))',
                }}
                formatter={(value: number, name: string) => {
                  if (name === 'revenue') {
                    return [`₹${value.toLocaleString()}`, 'Revenue'];
                  }
                  return [value, name === 'enrollments' ? 'Enrollments' : name];
                }}
              />
              <Legend />
              <Area
                type="monotone"
                dataKey="enrollments"
                name="Enrollments"
                yAxisId="left"
                stroke="hsl(var(--primary))"
                fill="hsl(var(--primary)/0.2)"
                activeDot={{ r: 8 }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                yAxisId="right"
                stroke="hsl(var(--success))"
                fill="hsl(var(--success)/0.2)"
                activeDot={{ r: 8 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
