'use client';

import type { Table } from '@tanstack/react-table';
import { useState } from 'react';

import { Button } from '@learnify/design-system/components/ui/button';
import { Input } from '@learnify/design-system/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import { Cross, X } from 'lucide-react';

interface DataTableToolbarProps<TData> {
  table: Table<TData>;
  filterKey?: string;
  filterPlaceholder?: string;
  filterOptions?: {
    key: string;
    label: string;
    options: { label: string; value: string }[];
  }[];
}

export function DataTableToolbar<TData>({
  table,
  filterKey,
  filterPlaceholder = 'Search...',
  filterOptions = [],
}: DataTableToolbarProps<TData>) {
  const [activeFilter, setActiveFilter] = useState<string | null>(
    filterKey || null
  );

  const isFiltered =
    table.getState().columnFilters.length > 0 ||
    table.getState().globalFilter !== '';

  const handleFilterChange = (value: string) => {
    setActiveFilter(value);
    table.resetColumnFilters();
  };

  const handleFilterInputChange = (value: string) => {
    if (activeFilter) {
      table.getColumn(activeFilter)?.setFilterValue(value);
    }
  };

  const getCurrentFilterValue = () => {
    if (!activeFilter) return '';
    return (table.getColumn(activeFilter)?.getFilterValue() as string) || '';
  };

  return (
    <div className="flex flex-col gap-3 py-4 md:flex-row md:items-center">
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
        {filterOptions.length > 0 ? (
          <div className="flex gap-2">
            <Select
              value={activeFilter || ''}
              onValueChange={handleFilterChange}
            >
              <SelectTrigger className="h-9 w-[180px]">
                <SelectValue placeholder="Select filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {filterOptions.map((option) => (
                    <SelectItem key={option.key} value={option.key}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            {activeFilter && (
              <div className="flex w-full items-center gap-2">
                <Input
                  placeholder={filterPlaceholder}
                  value={getCurrentFilterValue()}
                  onChange={(e) => handleFilterInputChange(e.target.value)}
                  className="h-9 md:w-[300px] lg:w-[400px]"
                />
                {isFiltered && (
                  <Button
                    variant="ghost"
                    onClick={() => table.resetColumnFilters()}
                    className="h-9 px-2 lg:px-3"
                  >
                    <Cross className="h-4 w-4" />
                    <span className="ml-2 hidden lg:inline">Reset</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        ) : filterKey ? (
          <div className="flex w-full max-w-sm items-center gap-2">
            <Input
              placeholder={filterPlaceholder}
              value={
                (table.getColumn(filterKey)?.getFilterValue() as string) || ''
              }
              onChange={(e) =>
                table.getColumn(filterKey)?.setFilterValue(e.target.value)
              }
              className="h-9"
            />
            {isFiltered && (
              <Button
                variant="outline"
                onClick={() => table.resetColumnFilters()}
                className="h-9 px-2 lg:px-3"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
