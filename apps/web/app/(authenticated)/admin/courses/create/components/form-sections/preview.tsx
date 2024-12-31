'use client';

import {
  BookOpen,
  CheckCircle2,
  Clock,
  Globe2,
  GraduationCap,
  ListTodo,
} from 'lucide-react';
import { type UseFormWatch } from 'react-hook-form';
import { type CourseFormValues } from '../types';

interface PreviewProps {
  watch: UseFormWatch<CourseFormValues>;
}

export function Preview({ watch }: PreviewProps) {
  return (
    <div className="space-y-8">
      <div className="rounded-lg border bg-card p-6">
        <h3 className="font-semibold text-lg">{watch('title')}</h3>
        <div className="mt-2 flex flex-wrap gap-4 text-muted-foreground text-sm">
          <div className="flex items-center gap-1">
            <GraduationCap className="h-4 w-4" />
            {watch('level')}
          </div>
          <div className="flex items-center gap-1">
            <Globe2 className="h-4 w-4" />
            {watch('language') === 'en'
              ? 'English'
              : watch('language') === 'es'
                ? 'Spanish'
                : 'French'}
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {watch('estimatedDuration')} hours
          </div>
        </div>

        <div className="prose prose-sm mt-4">
          <div dangerouslySetInnerHTML={{ __html: watch('description') }} />
        </div>

        <div className="mt-6">
          <h4 className="font-medium">What You'll Learn</h4>
          <ul className="mt-2 space-y-1">
            {watch('whatYouLearn')?.map((item, index) => (
              <li key={index} className="flex items-start gap-2">
                <CheckCircle2 className="mt-1 h-4 w-4 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <h4 className="font-medium">Requirements</h4>
          <ul className="mt-2 space-y-1">
            {watch('requirements')?.map((item, index) => (
              <li key={index} className="flex items-start gap-2">
                <ListTodo className="mt-1 h-4 w-4" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <h4 className="font-medium">Course Content</h4>
          <div className="mt-4 space-y-4">
            {watch('modules')?.map((module, moduleIndex) => (
              <div key={moduleIndex} className="rounded-lg border p-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  <h5 className="font-medium">{module.title}</h5>
                </div>
                {module.description && (
                  <p className="mt-1 text-muted-foreground text-sm">
                    {module.description}
                  </p>
                )}
                <ul className="mt-4 space-y-3">
                  {module.chapters.map((chapter, chapterIndex) => (
                    <li key={chapterIndex} className="flex items-center gap-2">
                      <div className="flex h-5 w-5 items-center justify-center rounded-full border text-xs">
                        {chapterIndex + 1}
                      </div>
                      <span className="text-sm">{chapter.title}</span>
                      {chapter.isPreview && (
                        <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-primary text-xs">
                          Preview
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
