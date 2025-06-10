'use client';

import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import React from 'react';

type TabItemType = {
  id: string;
  label: string;
};

type PillTabsProps = {
  tabs?: TabItemType[];
  defaultActiveId?: string;
  onTabChange?: (id: string) => void;
  className?: string;
  /** Toggle pill container (background, border, padding) */
  showContainer?: boolean;
};

const MOCK_TABS: TabItemType[] = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

const PillTabs = React.forwardRef<HTMLDivElement, PillTabsProps>(
  (props, ref) => {
    const {
      tabs = MOCK_TABS,
      defaultActiveId = tabs[0]?.id,
      onTabChange,
      className,
      showContainer = true,
    } = props;

    const containerClass = showContainer
      ? 'flex items-center gap-1 rounded-full border border-border bg-background p-1 transition-colors hover:border-foreground/20'
      : 'flex items-center gap-1';

    const [activeTab, setActiveTab] = React.useState(defaultActiveId);

    const handleClick = React.useCallback(
      (id: string) => {
        setActiveTab(id);
        onTabChange?.(id);
      },
      [onTabChange]
    );

    return (
      <div ref={ref} className={cn(containerClass, className)}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleClick(tab.id)}
            className={cn(
              'relative touch-none rounded-full px-4 py-2 transition',
              'font-medium text-sm',
              activeTab === tab.id
                ? 'text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {activeTab === tab.id && (
              <motion.div
                layoutId="pill-tabs-active-pill"
                className="absolute inset-0 rounded-full bg-primary"
                transition={{ type: 'spring', duration: 0.5 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        ))}
      </div>
    );
  }
);

PillTabs.displayName = 'PillTabs';

export default PillTabs;
