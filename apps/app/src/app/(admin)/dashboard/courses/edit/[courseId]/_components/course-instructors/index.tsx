'use client';

import {
  useAddInstructorToCourse,
  useRemoveInstructorFromCourse,
} from '@/hooks/course';
import { useDebounce } from '@/hooks/use-debounce';
import { useUserSearch } from '@/hooks/user-search';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Input } from '@learnify/design-system/components/ui/input';
import { ScrollArea } from '@learnify/design-system/components/ui/scroll-area';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import type { Course } from '@learnify/types';
import { AlertTriangle, Loader2, Search, Trash2, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';

interface CourseInstructorsProps {
  course: Course;
  isLoading: boolean;
}

export default function CourseInstructors({
  course,
  isLoading,
}: CourseInstructorsProps) {
  /* ------------------------------ state ------------------------------ */
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query);
  const { data: users = [], isFetching } = useUserSearch(debounced);
  const selectable = useMemo(
    () =>
      users.filter(
        (u) =>
          !course.instructors?.some((inst) =>
            typeof inst === 'string'
              ? inst === u.id
              : inst.instructor.id === u.id
          )
      ),
    [users, course.instructors]
  );

  /* ------------------------- mutations ------------------------------- */
  const { addInstructor, isAdding } = useAddInstructorToCourse({
    courseId: course.id,
    onSuccess: () => setQuery(''),
  });
  const { removeInstructor, isRemoving } = useRemoveInstructorFromCourse({
    courseId: course.id,
  });

  /* ---------------------------- render ------------------------------- */
  if (isLoading) {
    return (
      <Card className="mx-auto max-w-6xl">
        <CardContent className="space-y-2 p-4">
          {[...new Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-md" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const instructorList = course.instructors ?? [];

  return (
    <Card className="mx-auto max-w-6xl">
      <CardHeader>
        <CardTitle>Instructors</CardTitle>
        <CardDescription>
          Add additional instructors to collaborate on this course
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* ----------------- current instructors ----------------- */}
        <section>
          {instructorList.length === 0 ? (
            <EmptyState />
          ) : (
            <ScrollArea className="max-h-[300px] space-y-3 pr-2">
              {/* biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation> */}
              {instructorList.map((inst) => {
                const id = typeof inst === 'string' ? inst : inst.instructorId;
                const name =
                  typeof inst === 'string'
                    ? 'Unknown'
                    : (inst.instructor.name ?? 'Unknown');
                const image =
                  typeof inst === 'string' ? undefined : inst.instructor.image;
                const headline =
                  typeof inst === 'string'
                    ? ''
                    : (inst.instructor.headline ?? '');
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between rounded-md border p-3"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <Avatar className="h-10 w-10">
                        {image && <AvatarImage src={image} alt={name} />}
                        <AvatarFallback>
                          {name
                            .split(' ')
                            .map((p) => p[0])
                            .slice(0, 2)
                            .join('')
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-sm">{name}</p>
                        {headline && (
                          <p className="truncate text-muted-foreground text-xs">
                            {headline}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:bg-destructive/10"
                      aria-label="Remove instructor"
                      disabled={isRemoving}
                      onClick={() => removeInstructor(id)}
                    >
                      {isRemoving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                );
              })}
            </ScrollArea>
          )}
        </section>

        {/* ------------------------ add form --------------------- */}
        <section className="space-y-2">
          <div className="relative">
            <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users by name or email…"
              className="pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={isAdding}
              aria-label="Search users"
            />
          </div>

          {debounced.length >= 2 && (
            <div className="rounded-md border bg-background">
              {isFetching && (
                <p className="p-3 text-center text-muted-foreground text-xs">
                  <Loader2 className="mr-1 inline h-3 w-3 animate-spin" />
                  Searching…
                </p>
              )}

              {!isFetching && selectable.length === 0 && (
                <p className="p-3 text-center text-muted-foreground text-xs">
                  No matching users
                </p>
              )}

              {!isFetching &&
                selectable.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => addInstructor(u.id)}
                    disabled={isAdding}
                    className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted"
                  >
                    <Avatar className="h-8 w-8">
                      {u.image && <AvatarImage src={u.image} alt={u.name} />}
                      <AvatarFallback>
                        {u.name
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm">{u.name}</p>
                      <p className="truncate text-muted-foreground text-xs">
                        {u.email}
                      </p>
                    </div>
                    <UserPlus className="ml-auto h-4 w-4 text-muted-foreground" />
                  </button>
                ))}
            </div>
          )}
        </section>
      </CardContent>
    </Card>
  );
}

/* --------------------------- helpers --------------------------- */
function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-md border border-dashed p-8 text-center">
      <AlertTriangle className="h-6 w-6 text-muted-foreground" />
      <p className="text-muted-foreground text-sm">
        No instructors assigned yet
      </p>
      <p className="text-muted-foreground text-xs">
        Use the search to add instructors
      </p>
    </div>
  );
}
