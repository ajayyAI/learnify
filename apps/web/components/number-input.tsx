'use client';

import { Input } from '@learnify/design-system/components/ui/input';
import { cn } from '@learnify/design-system/lib/utils';
import type React from 'react';
import { useState } from 'react';

interface NumberInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'value' | 'onChange'
  > {
  prefix?: string;
  suffix?: string;
  value?: number | null;
  onChange?: (value: number | null) => void;
  error?: boolean;
  success?: boolean;
  min?: number;
  max?: number;
  step?: number;
}

export function NumberInput({
  prefix,
  suffix,
  value,
  onChange,
  error,
  success,
  className,
  min,
  max,
  step = 1,
  ...props
}: NumberInputProps) {
  const [isFocused, setIsFocused] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;

    if (val === '') {
      onChange?.(null);
      return;
    }

    const numericValue = Number.parseFloat(val);
    if (!Number.isNaN(numericValue)) {
      if (min !== undefined && numericValue < min) return;
      if (max !== undefined && numericValue > max) return;
      onChange?.(numericValue);
    }
  };

  return (
    <div className="relative">
      {prefix && (
        <span className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 text-muted-foreground">
          {prefix}
        </span>
      )}
      <Input
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        max={max}
        className={cn(
          'h-12 bg-background text-base transition-all duration-200',
          prefix && 'pl-7',
          suffix && 'pr-7',
          isFocused && 'ring-2 ring-ring/20',
          error && 'border-destructive',
          success && 'border-success',
          className
        )}
        value={value ?? ''}
        onChange={handleChange}
        onFocus={(e) => {
          setIsFocused(true);
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          props.onBlur?.(e);
        }}
        {...props}
      />
      {suffix && (
        <span className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-3 text-muted-foreground">
          {suffix}
        </span>
      )}
    </div>
  );
}
