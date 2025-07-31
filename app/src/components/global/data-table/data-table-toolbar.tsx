'use client';

import type { Table } from '@tanstack/react-table';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Cross, X } from 'lucide-react';
import type { TableFilterConfig } from './types';

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  filter: TableFilterConfig;
}

export function DataTableToolbar<TData>({
  table,
  filter,
}: DataTableToolbarProps<TData>) {
  const [activeFilter, setActiveFilter] = useState<string>(filter.key);

  const isFiltered = table.getState().columnFilters.length > 0;

  const handleFilterChange = (value: string) => {
    setActiveFilter(value);
    table.resetColumnFilters();
  };

  const handleFilterInputChange = (value: string) => {
    table.getColumn(activeFilter)?.setFilterValue(value);
  };

  const getCurrentFilterValue = () => {
    return (table.getColumn(activeFilter)?.getFilterValue() as string) || '';
  };

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
        {filter.options && filter.options.length > 0 ? (
          <div className="flex gap-2">
            <Select value={activeFilter} onValueChange={handleFilterChange}>
              <SelectTrigger className="h-9 w-[180px] rounded-lg border-border/50">
                <SelectValue placeholder="Select filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {filter.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <div className="flex w-full items-center gap-2">
              <Input
                placeholder={filter.placeholder || 'Search...'}
                value={getCurrentFilterValue()}
                onChange={(e) => handleFilterInputChange(e.target.value)}
                className="h-9 rounded-lg border-border/50 md:w-[300px] lg:w-[400px]"
              />
              {isFiltered && (
                <Button
                  variant="ghost"
                  onClick={() => table.resetColumnFilters()}
                  className="h-9 rounded-lg px-2 lg:px-3"
                >
                  <Cross className="h-4 w-4" />
                  <span className="ml-2 hidden lg:inline">Reset</span>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex w-full max-w-sm items-center gap-2">
            <Input
              placeholder={filter.placeholder || 'Search...'}
              value={getCurrentFilterValue()}
              onChange={(e) => handleFilterInputChange(e.target.value)}
              className="h-9 rounded-lg border-border/50"
            />
            {isFiltered && (
              <Button
                variant="outline"
                onClick={() => table.resetColumnFilters()}
                className="h-9 rounded-lg px-2 lg:px-3"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
