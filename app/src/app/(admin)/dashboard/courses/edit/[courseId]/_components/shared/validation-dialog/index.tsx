'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import type {
  CourseValidationError,
  CourseValidationResult,
  CourseValidationWarning,
} from '@/services/course-publishing-service';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  DollarSign,
  FileText,
  Globe,
  Image,
  RefreshCw,
  Users,
  Video,
  X,
} from 'lucide-react';
import type React from 'react';
import { useMemo } from 'react';

interface ValidationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  validation: CourseValidationResult | null;
  isValidating: boolean;
  onPublish: () => void;
  onRefreshValidation: () => void;
  isPublishing: boolean;
}

const ValidationDialog: React.FC<ValidationDialogProps> = ({
  open,
  onOpenChange,
  validation,
  isValidating,
  onPublish,
  onRefreshValidation,
  isPublishing,
}) => {
  // Group errors and warnings by field for better organization
  const groupedValidation = useMemo(() => {
    if (!validation) return { errors: {}, warnings: {} };

    const errors: Record<string, CourseValidationError[]> = {};
    const warnings: Record<string, CourseValidationWarning[]> = {};

    validation.errors.forEach((error) => {
      if (!errors[error.field]) errors[error.field] = [];
      errors[error.field].push(error);
    });

    validation.warnings.forEach((warning) => {
      if (!warnings[warning.field]) warnings[warning.field] = [];
      warnings[warning.field].push(warning);
    });

    return { errors, warnings };
  }, [validation]);

  const getFieldDisplayName = (field: string): string => {
    const fieldNames: Record<string, string> = {
      title: 'Course Title',
      subtitle: 'Course Subtitle',
      description: 'Course Description',
      category: 'Course Category',
      level: 'Course Level',
      learningObjectives: 'Learning Objectives',
      instructors: 'Instructors',
      curriculum: 'Course Content',
      pricing: 'Pricing',
      thumbnail: 'Course Thumbnail',
      promoVideo: 'Promotional Video',
    };
    return fieldNames[field] || field;
  };

  const getFieldIcon = (field: string) => {
    switch (field) {
      case 'instructors':
        return <Users className="h-4 w-4" />;
      case 'curriculum':
        return <BookOpen className="h-4 w-4" />;
      case 'pricing':
        return <DollarSign className="h-4 w-4" />;
      case 'thumbnail':
        return <Image className="h-4 w-4" />;
      case 'promoVideo':
        return <Video className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  const canPublish = validation?.isValid && !isValidating && !isPublishing;
  const hasErrors = validation && validation.errors.length > 0;
  const hasWarnings = validation && validation.warnings.length > 0;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Publish Course
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isValidating
              ? 'Validating your course for publishing...'
              : validation?.isValid
                ? 'Your course is ready to be published!'
                : 'Please resolve the following issues before publishing your course.'}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="max-h-96">
          <ScrollArea className="h-full">
            <div className="space-y-4">
              {/* Loading State */}
              {isValidating && (
                <div className="flex items-center justify-center py-8">
                  <div className="flex items-center gap-3">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                    <span className="text-muted-foreground">
                      Validating course...
                    </span>
                  </div>
                </div>
              )}

              {/* Success State */}
              {validation?.isValid && !isValidating && (
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-primary" />
                      <div>
                        <h3 className="font-medium">
                          Course Ready for Publishing
                        </h3>
                        <p className="text-muted-foreground text-sm">
                          All required fields are complete and your course meets
                          publishing standards.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Errors */}
              {hasErrors && !isValidating && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-destructive" />
                    <h3 className="font-medium text-destructive">
                      Required Issues ({validation.errors.length})
                    </h3>
                  </div>

                  {Object.entries(groupedValidation.errors).map(
                    ([field, fieldErrors]) => (
                      <Card key={field} className="border-destructive/50">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 text-muted-foreground">
                              {getFieldIcon(field)}
                            </div>
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium text-sm">
                                  {getFieldDisplayName(field)}
                                </h4>
                                <Badge
                                  variant="destructive"
                                  className="h-5 text-xs"
                                >
                                  {fieldErrors.length} issue
                                  {fieldErrors.length !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                              <ul className="space-y-1">
                                {fieldErrors.map((error, index) => (
                                  <li
                                    key={index}
                                    className="text-destructive text-sm"
                                  >
                                    • {error.message}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  )}
                </div>
              )}

              {/* Warnings */}
              {hasWarnings && !isValidating && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <h3 className="font-medium text-amber-700 dark:text-amber-300">
                      Recommendations ({validation.warnings.length})
                    </h3>
                  </div>

                  {Object.entries(groupedValidation.warnings).map(
                    ([field, fieldWarnings]) => (
                      <Card
                        key={field}
                        className="border-amber-200 dark:border-amber-800"
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 text-muted-foreground">
                              {getFieldIcon(field)}
                            </div>
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium text-sm">
                                  {getFieldDisplayName(field)}
                                </h4>
                                <Badge
                                  variant="outline"
                                  className="h-5 text-xs"
                                >
                                  {fieldWarnings.length} suggestion
                                  {fieldWarnings.length !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                              <ul className="space-y-1">
                                {fieldWarnings.map((warning, index) => (
                                  <li
                                    key={index}
                                    className="text-muted-foreground text-sm"
                                  >
                                    • {warning.message}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  )}

                  <Card className="border-amber-200 dark:border-amber-800">
                    <CardContent className="p-4">
                      <p className="text-muted-foreground text-sm">
                        <strong>Note:</strong> These are recommendations to
                        improve your course quality.
                      </p>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        <AlertDialogFooter className="flex flex-col gap-3 sm:flex-row sm:gap-2">
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              onClick={onRefreshValidation}
              disabled={isValidating || isPublishing}
              className="flex-1 px-4 py-2.5 sm:flex-none"
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${isValidating ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>
            <AlertDialogCancel
              disabled={isPublishing}
              className="flex-1 px-4 py-2.5 sm:flex-none"
            >
              <X className="mr-2 h-4 w-4" />
              Cancel
            </AlertDialogCancel>
          </div>
          <AlertDialogAction
            onClick={onPublish}
            disabled={!canPublish}
            className="w-full px-6 py-2.5 sm:w-auto"
          >
            {isPublishing ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <Globe className="mr-2 h-4 w-4" />
                Publish Course
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ValidationDialog;
