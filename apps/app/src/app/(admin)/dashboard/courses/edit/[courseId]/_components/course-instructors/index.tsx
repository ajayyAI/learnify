'use client';

import {
  useAddInstructorToCourse,
  useRemoveInstructorFromCourse,
} from '@/hooks/instructors';
import { useDebounce } from '@/hooks/use-debounce';
import { useUserSearch } from '@/hooks/user-search';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@learnify/design-system/components/ui/avatar';
import { Badge } from '@learnify/design-system/components/ui/badge';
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import type { Course, Instructor } from '@learnify/types';
import {
  AlertTriangle,
  CheckCircle,
  Loader2,
  Search,
  Trash2,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';

interface CourseInstructorsProps {
  course: Course;
  isLoading: boolean;
}

type CourseInstructorEntry = Course['instructors'][number];

interface InstructorCardProps {
  entry: CourseInstructorEntry;
  isRemoving: boolean;
  removeInstructor: (id: string) => void;
}

function InstructorCard({
  entry,
  isRemoving,
  removeInstructor,
}: InstructorCardProps) {
  const id = entry.instructorId;
  const { name = '', image, headline = '', bio = '' } = entry.instructor;
  const { status, acceptedAt } = entry;
  const missingFields: string[] = [];
  if (!headline) missingFields.push('headline');
  if (!bio) missingFields.push('bio');
  if (!image) missingFields.push('image');
  return (
    <div className="flex items-center justify-between rounded-md border p-3">
      <div className="flex items-center gap-3 truncate">
        {missingFields.length > 0 ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex h-5 w-5 items-center justify-center">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </div>
            </TooltipTrigger>
            <TooltipContent>
              Missing {missingFields.join(' and ')}
            </TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex h-5 w-5 items-center justify-center">
                <CheckCircle className="h-4 w-4 text-green-500" />
              </div>
            </TooltipTrigger>
            <TooltipContent>All details present</TooltipContent>
          </Tooltip>
        )}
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
          <div className="flex items-center gap-2">
            <p className="truncate font-medium text-sm">{name}</p>
            {status === 'ACCEPTED' && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-green-200 bg-green-50 px-1.5 py-0 text-green-700 dark:border-green-800 dark:bg-green-950/30 dark:text-green-400"
              >
                <CheckCircle className="h-3 w-3" />
                <span className="text-[10px]">Accepted</span>
              </Badge>
            )}
            {status === 'INVITED' && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-blue-200 bg-blue-50 px-1.5 py-0 text-blue-700 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-400"
              >
                <Loader2 className="h-3 w-3 animate-spin" />
                <span className="text-[10px]">Invited</span>
              </Badge>
            )}
            {status === 'DECLINED' && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-red-200 bg-red-50 px-1.5 py-0 text-red-700 dark:border-red-800 dark:bg-red-950/30 dark:text-red-400"
              >
                <XCircle className="h-3 w-3" />
                <span className="text-[10px]">Declined</span>
              </Badge>
            )}
            {status === 'REMOVED' && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-slate-200 bg-slate-50 px-1.5 py-0 text-slate-700 dark:border-slate-800 dark:bg-slate-950/30 dark:text-slate-400"
              >
                <Trash2 className="h-3 w-3" />
                <span className="text-[10px]">Removed</span>
              </Badge>
            )}
          </div>
          {headline && (
            <p className="truncate text-muted-foreground text-xs">{headline}</p>
          )}
          {status === 'ACCEPTED' && acceptedAt && (
            <p className="text-muted-foreground text-xs">
              Accepted {new Date(acceptedAt).toLocaleDateString()}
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
}

// Component to render current instructors list
function CurrentInstructorList({
  instructorList,
  isRemoving,
  removeInstructor,
}: {
  instructorList: Course['instructors'];
  isRemoving: boolean;
  removeInstructor: (id: string) => void;
}) {
  return (
    <section>
      {instructorList.length === 0 ? (
        <EmptyState />
      ) : (
        <ScrollArea className="max-h-[300px] space-y-3 pr-2">
          {instructorList.map((entry) => (
            <InstructorCard
              key={entry.instructorId}
              entry={entry}
              isRemoving={isRemoving}
              removeInstructor={removeInstructor}
            />
          ))}
        </ScrollArea>
      )}
    </section>
  );
}

// Component to handle adding instructors
function AddInstructorForm({
  courseId,
  existingIds,
}: {
  courseId: string;
  existingIds: string[];
}) {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query);
  const { data: users = [], isFetching } = useUserSearch(debounced);
  const selectable = useMemo(
    () => users.filter((u) => !existingIds.includes(u.id)),
    [users, existingIds]
  );
  const { addInstructor, isAdding } = useAddInstructorToCourse({
    courseId,
    onSuccess: () => setQuery(''),
  });
  return (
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
      {debounced.length >= 2 && !isAdding && (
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
                onClick={() => {
                  setQuery('');
                  addInstructor(u as Instructor);
                }}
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
  );
}

export default function CourseInstructors({
  course,
  isLoading,
}: CourseInstructorsProps) {
  /* ------------------------------ state ------------------------------ */
  const instructorList = course.instructors ?? [];

  /* ------------------------- mutations ------------------------------- */
  const { removeInstructor, isRemoving } = useRemoveInstructorFromCourse({
    courseId: course.id,
  });

  // validation summary
  const invalidList = instructorList.filter(({ instructor }) => {
    const { headline, bio, image } = instructor;
    return !headline || !bio || !image;
  });
  const allValid = invalidList.length === 0;
  const noInstructors = instructorList.length === 0;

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

  return (
    <Card className="mx-auto max-w-6xl">
      <CardHeader>
        <CardTitle>Instructors</CardTitle>
        <CardDescription>
          Add additional instructors to collaborate on this course
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* validation summary */}
        <Card className="border bg-muted p-1">
          <div className="flex items-center gap-2 p-2 text-xs">
            <div className="flex h-5 w-5 items-center justify-center">
              {noInstructors ? (
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              ) : allValid ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              )}
            </div>
            <span className="font-medium text-muted-foreground">
              {noInstructors
                ? 'Validation Issues: You need at least one instructor.'
                : allValid
                  ? 'Validation Passed: All instructors have complete profiles.'
                  : `Validation Issues: ${invalidList.length} instructor${invalidList.length > 1 ? 's' : ''} missing profile fields.`}
            </span>
          </div>
        </Card>

        {/* ----------------- current instructors ----------------- */}
        <CurrentInstructorList
          instructorList={instructorList}
          isRemoving={isRemoving}
          removeInstructor={removeInstructor}
        />

        {/* ------------------------ add form --------------------- */}
        <AddInstructorForm
          courseId={course.id}
          existingIds={instructorList.map((inst) => inst.instructor.id)}
        />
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
