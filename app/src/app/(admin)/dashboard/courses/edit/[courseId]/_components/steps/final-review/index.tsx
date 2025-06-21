'use client';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { CheckCircle, CheckSquare } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';

const FinalReviewStep: React.FC = () => {
  const { form } = useCourseForm();
  const formData = form.getValues();
  const errors = form.formState.errors;

  // Check completion status of each section
  const sections = [
    {
      title: 'Course Information',
      completed:
        !errors.courseInfo &&
        formData.courseInfo.title &&
        formData.courseInfo.subtitle &&
        formData.courseInfo.description,
      data: formData.courseInfo,
    },
    {
      title: 'Pricing & Access',
      completed: !errors.pricing,
      data: formData.pricing,
    },
    {
      title: 'Curriculum',
      completed: !errors.curriculum && formData.curriculum.chapters.length > 0,
      data: formData.curriculum,
    },
    {
      title: 'Content Upload',
      completed: !errors.content,
      data: formData.content,
    },
    {
      title: 'Instructor Details',
      completed:
        !errors.instructor &&
        formData.instructor.primaryInstructor &&
        formData.instructor.instructorBio,
      data: formData.instructor,
    },
  ];

  const allSectionsComplete = sections.every((section) => section.completed);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <CheckSquare size={20} />
                <span>Course Review</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {sections.map((section, index) => (
                <div
                  key={index}
                  className="flex items-start space-x-4 rounded-lg border p-4"
                >
                  <div
                    className={`mt-1 flex h-6 w-6 items-center justify-center rounded-full ${
                      section.completed
                        ? 'bg-green-100 text-green-600'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {section.completed ? (
                      <CheckCircle size={16} />
                    ) : (
                      <div className="h-2 w-2 rounded-full bg-current" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3
                      className={`font-semibold ${section.completed ? 'text-foreground' : 'text-muted-foreground'}`}
                    >
                      {section.title}
                    </h3>
                    <div className="mt-1 text-muted-foreground text-sm">
                      {section.title === 'Course Information' && (
                        <div>
                          <p>Title: {formData.courseInfo.title || 'Not set'}</p>
                          <p>
                            Category:{' '}
                            {formData.courseInfo.category || 'Not set'}
                          </p>
                          <p>Level: {formData.courseInfo.level || 'Not set'}</p>
                        </div>
                      )}
                      {section.title === 'Pricing & Access' && (
                        <div>
                          <p>
                            Price:{' '}
                            {formData.pricing.isFree
                              ? 'Free'
                              : `$${formData.pricing.basePrice || 0}`}
                          </p>
                          <p>
                            Access:{' '}
                            {formData.pricing.isPublic ? 'Public' : 'Private'}
                          </p>
                        </div>
                      )}
                      {section.title === 'Curriculum' && (
                        <div>
                          <p>{formData.curriculum.chapters.length} chapters</p>
                          <p>
                            {formData.curriculum.chapters.reduce(
                              (total, chapter) =>
                                total + chapter.lessons.length,
                              0
                            )}{' '}
                            lessons
                          </p>
                        </div>
                      )}
                      {section.title === 'Instructor Details' && (
                        <div>
                          <p>
                            Primary:{' '}
                            {formData.instructor.primaryInstructor || 'Not set'}
                          </p>
                          <p>
                            Credentials:{' '}
                            {formData.instructor.credentials.length}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              <div className="border-t pt-6">
                <FormField
                  control={form.control}
                  name="publish.acceptTerms"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel>
                          I accept the terms and conditions for publishing
                        </FormLabel>
                        <p className="text-muted-foreground text-sm">
                          By checking this box, you agree to our content
                          policies and publishing guidelines.
                        </p>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Publish Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Sections Complete</span>
                  <span className="font-medium text-sm">
                    {sections.filter((s) => s.completed).length}/
                    {sections.length}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary">
                  <div
                    className="h-2 rounded-full bg-primary transition-all duration-300"
                    style={{
                      width: `${(sections.filter((s) => s.completed).length / sections.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {!allSectionsComplete && (
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3">
                  <p className="text-sm text-yellow-800">
                    Complete all sections to publish your course.
                  </p>
                </div>
              )}

              {allSectionsComplete && !form.watch('publish.acceptTerms') && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <p className="text-blue-800 text-sm">
                    Accept the terms and conditions to publish.
                  </p>
                </div>
              )}

              {allSectionsComplete && form.watch('publish.acceptTerms') && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                  <div className="flex items-center space-x-2">
                    <CheckCircle size={16} className="text-green-600" />
                    <p className="font-medium text-green-800 text-sm">
                      Ready to publish!
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-4">
                <div className="flex flex-wrap gap-1">
                  {formData.courseInfo.tags.slice(0, 3).map((tag, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                  {formData.courseInfo.tags.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{formData.courseInfo.tags.length - 3}
                    </Badge>
                  )}
                </div>
                <p className="text-muted-foreground text-xs">
                  {formData.courseInfo.level} • {formData.courseInfo.language}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default FinalReviewStep;
