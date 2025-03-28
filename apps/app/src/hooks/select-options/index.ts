import type { UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';

type Option = {
  value: string;
  label: string;
  id: string;
  disabled?: boolean;
};

type UseSelectOptionsProps<T> = {
  query: UseQueryResult<T[], unknown>;
  getOption: (item: T) => Option;
  placeholderLabel?: string;
  lazy?: boolean;
};

export const useSelectOptions = <T>({
  query,
  getOption,
  placeholderLabel = 'Select an option',
  lazy = false,
}: UseSelectOptionsProps<T>) => {
  const placeholderOption: Option = {
    value: '',
    label: placeholderLabel,
    id: 'placeholder',
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const options = useMemo(() => {
    if (lazy && !query.isFetching && !query.data && !query.isError) {
      return [placeholderOption];
    }

    if (query.isLoading) {
      return [
        {
          value: '',
          label: 'Loading...',
          id: 'loading',
          disabled: true,
        },
      ];
    }

    if (query.isError) {
      return [
        {
          value: '',
          label: 'Error loading options',
          id: 'error',
          disabled: true,
        },
      ];
    }

    const fetchedOptions = query.data?.map(getOption) || [];
    return [placeholderOption, ...fetchedOptions];
  }, [
    query.isLoading,
    query.isError,
    query.isFetching,
    query.data,
    getOption,
    lazy,
  ]);

  return { options };
};
