'use client';

import { LectureSidebar } from '@/app/course/[slug]/lecture/[lectureId]/_components/sidebar';
import { cn } from '@learnify/design-system/lib/utils';
import { memo } from 'react';

interface SidebarContainerProps {
  slug: string;
  activeLectureId: string;
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  onLectureChange: (lectureId: string) => void;
}

/**
 * Sidebar container component
 * Handles the sidebar rendering and mobile/desktop layout differences
 */
export const SidebarContainer = memo(function SidebarContainer({
  slug,
  activeLectureId,
  isSidebarOpen,
  toggleSidebar,
  onLectureChange,
}: SidebarContainerProps) {
  return (
    <>
      {/* Sidebar - Desktop (fixed width) & Mobile (slide-in) */}
      <div
        className={cn(
          // Mobile styles
          'fixed inset-y-0 right-0 z-40 h-full w-[320px] transform overflow-hidden border-white/10 border-t border-l bg-background transition-transform duration-300 ease-in-out lg:translate-x-0',
          isSidebarOpen ? 'translate-x-0' : 'translate-x-full',
          // Desktop styles
          'lg:relative lg:inset-auto lg:block lg:h-screen lg:w-[380px] lg:flex-shrink-0 lg:transform-none xl:w-[420px]'
        )}
      >
        <LectureSidebar
          slug={slug}
          activeLectureId={activeLectureId}
          onLectureChange={(lectureId) => {
            onLectureChange(lectureId);
          }}
          onClose={isSidebarOpen ? toggleSidebar : undefined}
        />
      </div>

      {/* Backdrop for mobile sidebar */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={toggleSidebar}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              toggleSidebar();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Close sidebar"
        />
      )}
    </>
  );
});
