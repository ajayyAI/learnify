'use client';

import { useSearch } from '@/hooks/search';
import { Input } from '@learnify/design-system/components/ui/input';
import { cn } from '@learnify/design-system/lib/utils';
import { SearchIcon } from 'lucide-react';

type SearchType = 'COURSES' | 'USERS';

type Props = {
  className?: string;
  inputStyle?: string;
  placeholder?: string;
  searchType: SearchType;
  iconStyle?: string;
  glass?: boolean;
};

const Search = ({
  searchType,
  className,
  glass,
  iconStyle,
  inputStyle,
  placeholder,
}: Props) => {
  const { query, onSearchQuery } = useSearch(searchType);

  return (
    <div
      className={cn(
        'flex items-center gap-2 border-2',
        className,
        glass &&
          'backdrop--blur__safari bg-opacity-20 bg-clip-padding backdrop-blur-2xl backdrop-filter'
      )}
    >
      <SearchIcon className={cn(iconStyle || 'text-themeTextGray')} />
      <Input
        onChange={onSearchQuery}
        value={query}
        className={cn('border-0 bg-transparent', inputStyle)}
        placeholder={placeholder}
        type="text"
      />
    </div>
  );
};

export default Search;
