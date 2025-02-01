'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@learnify/design-system/components/ui/card';
import { Checkbox } from '@learnify/design-system/components/ui/checkbox';
import {
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
} from '@learnify/design-system/components/ui/form';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import type { Instructor } from '@learnify/types/src';
import { Trash2 } from 'lucide-react';
import { InstructorSelector } from './components/instructor-selector';
import { useInstructorForm } from './hooks/use-instructor-form';

interface InstructorsProps {
  courseId: string;
  initialInstructors?: Instructor[];
}

export function Instructors({
  courseId,
  initialInstructors,
}: InstructorsProps) {
  const {
    instructors,
    profiles,
    loading,
    searchError,
    handleInstructorSelect,
    handleUpdateInstructor,
    handleRemoveInstructor,
  } = useInstructorForm(courseId, initialInstructors);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Course Instructors</CardTitle>
        <CardDescription>
          Add and manage instructors for this course
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {instructors.length === 0 ? (
          <div className="py-6 text-center text-muted-foreground text-sm">
            No instructors added yet. Use the search below to add an instructor.
          </div>
        ) : (
          instructors.map((instructor) => {
            const profile = profiles[instructor.instructorId];
            const isLoading = loading[instructor.instructorId];

            return (
              <div
                key={instructor.instructorId}
                className="relative space-y-4 rounded-lg border p-4"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                  onClick={() =>
                    handleRemoveInstructor(instructor.instructorId)
                  }
                  disabled={isLoading}
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Remove instructor</span>
                </Button>

                <FormItem>
                  <FormLabel>Instructor</FormLabel>
                  <FormControl>
                    <InstructorSelector
                      value={instructor.instructorId}
                      selectedInstructor={profile}
                      disabled
                    />
                  </FormControl>
                </FormItem>

                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g. Senior Software Engineer at Google"
                      className="resize-none"
                      value={instructor.title || ''}
                      onChange={(e) =>
                        handleUpdateInstructor(instructor.instructorId, {
                          title: e.target.value,
                        })
                      }
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormDescription>
                    A brief title or role description for this instructor
                  </FormDescription>
                </FormItem>

                <FormItem>
                  <FormLabel>Bio</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Write a brief bio..."
                      className="resize-none"
                      value={instructor.bio || ''}
                      onChange={(e) =>
                        handleUpdateInstructor(instructor.instructorId, {
                          bio: e.target.value,
                        })
                      }
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormDescription>
                    A short biography highlighting expertise and experience
                  </FormDescription>
                </FormItem>

                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={instructor.featured}
                      onCheckedChange={(checked) =>
                        handleUpdateInstructor(instructor.instructorId, {
                          featured: checked as boolean,
                        })
                      }
                      disabled={isLoading}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Featured Instructor</FormLabel>
                    <FormDescription>
                      Feature this instructor prominently on the course page
                    </FormDescription>
                  </div>
                </FormItem>
              </div>
            );
          })
        )}
      </CardContent>
      <CardFooter>
        <div className="w-full">
          <FormItem>
            <FormLabel>Add Instructor</FormLabel>
            <FormControl>
              <InstructorSelector
                value=""
                onChange={handleInstructorSelect}
                disabled={loading.save}
                error={searchError || undefined}
              />
            </FormControl>
            <FormDescription>
              Search for instructors by name or email
            </FormDescription>
          </FormItem>
        </div>
      </CardFooter>
    </Card>
  );
}
