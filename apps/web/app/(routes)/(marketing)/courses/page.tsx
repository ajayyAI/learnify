'use client';

import { getCourses } from '@/app/(server)/actions/course/course-list';
import { Pagination } from '@/components/pagination';
import { Button } from '@learnify/design-system/components/ui/button';
import type { CourseListResponse } from '@learnify/types';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { CourseFilters } from './_components/course-filters';
import { CourseList } from './_components/course-list';
import Loading from './loading';

interface CoursesPageProps {
  page: string;
  search: string;
  sort: string;
}

const ITEMS_PER_PAGE = 12;
const VALID_SORT_OPTIONS = [
  'newest',
  'popular',
  'price-low',
  'price-high',
] as const;
type SortOption = (typeof VALID_SORT_OPTIONS)[number];

// Option 2: Extend the meta type locally.
type ExtendedMeta = CourseListResponse['meta'] & {
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

interface ExtendedCourseListResponse {
  items: CourseListResponse['items'];
  meta: ExtendedMeta;
}

export default function CoursesPageWrapper() {
  const searchParams = useSearchParams();
  const page = searchParams.get('page') || '1';
  const search = searchParams.get('search') || '';
  const sort = (searchParams.get('sort') || 'newest') as SortOption;

  return <CoursesPage page={page} search={search} sort={sort} />;
}

function CoursesPage({ page, search, sort }: CoursesPageProps) {
  const [courseData, setCourseData] =
    useState<ExtendedCourseListResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const params = new URLSearchParams();
      params.set('page', page);
      params.set('limit', String(ITEMS_PER_PAGE));

      if (search?.trim()) {
        params.set('search', search.trim());
      }

      params.set(
        'sort',
        VALID_SORT_OPTIONS.includes(sort as SortOption) ? sort : 'newest'
      );

      const response = await getCourses(params.toString());

      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'Failed to fetch courses');
      }

      const {
        page: currentPage,
        limit,
        totalItems,
      } = response.meta.pagination as CourseListResponse['meta'];

      // Compute additional pagination fields.
      const totalPages = Math.ceil(totalItems / limit);
      const hasNextPage = currentPage < totalPages;
      const hasPreviousPage = currentPage > 1;

      // Set the course data with computed meta values.
      setCourseData({
        items: response.data.items,
        meta: {
          page: currentPage,
          limit,
          totalItems,
          totalPages,
          hasNextPage,
          hasPreviousPage,
        },
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'An unexpected error occurred';
      setError(errorMessage);
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Error fetching courses:', error);
    } finally {
      setIsLoading(false);
    }
  }, [page, search, sort]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  if (isLoading) {
    return <Loading />;
  }

  if (error) {
    return (
      <div
        className="flex min-h-[50vh] flex-col items-center justify-center px-4 py-16 text-center"
        role="alert"
      >
        <div className="mb-4 rounded-full bg-destructive/10 p-4">
          <svg
            className="h-8 w-8 text-destructive"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h3 className="font-semibold text-foreground text-lg">
          Error Loading Courses
        </h3>
        <p className="mt-2 max-w-sm text-muted-foreground text-sm">{error}</p>
        <Button
          onClick={fetchCourses}
          className="mt-4 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground text-sm hover:bg-primary/90"
          aria-label="Retry loading courses"
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!courseData) {
    return null;
  }

  const showPagination = courseData.meta.totalItems > ITEMS_PER_PAGE;

  return (
    <main className="mx-auto max-w-7xl px-4 py-28 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-4">
          <h1 className="font-bold text-4xl text-foreground tracking-tight sm:text-5xl">
            Explore Courses
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Discover expert-led courses designed to help you master new skills
            and advance your career.
          </p>
        </div>
        <CourseFilters initialSort={sort} />
      </div>

      {courseData.items.length === 0 ? (
        <output
          className="flex flex-col items-center justify-center py-16 text-center"
          aria-label="No courses found"
        >
          <div className="mb-4 rounded-full bg-muted p-4">
            <svg
              className="h-8 w-8 text-muted-foreground"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              role="img"
              aria-hidden="true"
            >
              <title>No courses found</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h2 className="font-semibold text-foreground text-lg">
            No Courses Found
          </h2>
          <p className="mt-2 max-w-sm text-muted-foreground text-sm">
            {search
              ? `No courses match your search criteria "${search}". Try adjusting your filters or search term.`
              : 'There are no courses available at the moment. Please check back later.'}
          </p>
        </output>
      ) : (
        <>
          <section aria-label="Course list">
            <CourseList courses={courseData.items} />
          </section>
          {showPagination && (
            <nav className="mt-12 flex justify-center" aria-label="Pagination">
              <Pagination
                page={courseData.meta.page}
                totalPages={courseData.meta.totalPages}
                hasNextPage={courseData.meta.hasNextPage}
                hasPreviousPage={courseData.meta.hasPreviousPage}
              />
            </nav>
          )}
        </>
      )}
    </main>
  );
}
