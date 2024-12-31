'use client';

import { Card } from '@learnify/design-system/components/ui/card';
import {
  BookOpen,
  Clock,
  Globe2,
  GraduationCap,
  Link as LinkIcon,
  ListTodo,
  User,
} from 'lucide-react';
import type { UseFormWatch } from 'react-hook-form';
import type { CourseFormValues } from '../../types';

interface PreviewProps {
  watch: UseFormWatch<CourseFormValues>;
}

export function Preview({ watch }: PreviewProps) {
  const modules = watch('modules');
  const totalChapters = modules.reduce(
    (acc, module) => acc + module.chapters.length,
    0
  );

  return (
    <div className="space-y-8">
      {/* Course Overview */}
      <section className="space-y-4">
        <h2 className="font-medium text-lg">Course Overview</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm">
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Level:</span>
              <span>{watch('level')}</span>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Duration:</span>
              <span>{watch('estimatedDuration')} hours</span>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm">
              <Globe2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Language:</span>
              <span>{watch('language')}</span>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm">
              <BookOpen className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Content:</span>
              <span>
                {modules.length} modules, {totalChapters} chapters
              </span>
            </div>
          </Card>
        </div>
      </section>

      {/* Course Description */}
      <section className="space-y-4">
        <h2 className="font-medium text-lg">Description</h2>
        <div className="prose prose-sm max-w-none">{watch('description')}</div>
      </section>

      {/* Requirements */}
      <section className="space-y-4">
        <h2 className="font-medium text-lg">Requirements</h2>
        <div className="space-y-2">
          {watch('requirements').map((requirement, index) => (
            <div key={index} className="flex items-start gap-2">
              <ListTodo className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
              <span>{requirement}</span>
            </div>
          ))}
        </div>
      </section>

      {/* What You'll Learn */}
      <section className="space-y-4">
        <h2 className="font-medium text-lg">What You'll Learn</h2>
        <div className="space-y-2">
          {watch('whatYouLearn').map((outcome, index) => (
            <div key={index} className="flex items-start gap-2">
              <ListTodo className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
              <span>{outcome}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Instructor */}
      <section className="space-y-4">
        <h2 className="font-medium text-lg">About the Instructor</h2>
        <Card className="p-6">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <User className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-medium">{watch('instructor.name')}</h3>
                <p className="text-muted-foreground text-sm">
                  {watch('instructor.title')}
                </p>
              </div>
            </div>

            <div className="prose prose-sm max-w-none">
              {watch('instructor.bio')}
            </div>

            {watch('instructor.website') && (
              <div className="flex items-center gap-2 text-sm">
                <LinkIcon className="h-4 w-4 text-muted-foreground" />
                <a
                  href={watch('instructor.website')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {watch('instructor.website')}
                </a>
              </div>
            )}
          </div>
        </Card>
      </section>

      {/* Course Content */}
      <section className="space-y-4">
        <h2 className="font-medium text-lg">Course Content</h2>
        <div className="space-y-4">
          {modules.map((module) => (
            <Card key={module.id} className="p-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">{module.title}</h3>
                  <span className="text-muted-foreground text-sm">
                    {module.chapters.length} chapters
                  </span>
                </div>
                {module.description && (
                  <p className="text-muted-foreground text-sm">
                    {module.description}
                  </p>
                )}
                <div className="space-y-2">
                  {module.chapters.map((chapter) => (
                    <div
                      key={chapter.id}
                      className="flex items-center justify-between rounded-md border p-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{chapter.title}</span>
                        {chapter.isPreview && (
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-primary text-xs">
                            Preview
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
