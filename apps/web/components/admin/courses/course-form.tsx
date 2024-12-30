'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { CourseLevel, type CourseCategory } from '@learnify/types';
import { useEffect, useState } from 'react';
import { getCategories } from '@/app/actions/courses';
import { ModuleManager } from './module-manager';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { PlusCircle, X } from 'lucide-react';
import { CourseStepper } from './course-stepper';

const courseFormSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100),
  description: z.string().min(1, 'Description is required'),
  categoryId: z.number().min(1, 'Category is required'),
  price: z.number().min(0, 'Price must be 0 or greater'),
  discountedPrice: z.number().optional(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']),
  whatYouLearn: z.array(z.string()).min(1, 'Add at least one learning outcome'),
  requirements: z.array(z.string()).min(1, 'Add at least one requirement'),
  language: z.string().default('en'),
  estimatedDuration: z.number().min(1, 'Duration is required'),
});

type CourseFormValues = z.infer<typeof courseFormSchema>;

const defaultValues: CourseFormValues = {
  title: '',
  description: '',
  categoryId: 0,
  price: 0,
  discountedPrice: undefined,
  level: 'ALL_LEVELS',
  whatYouLearn: [],
  requirements: [],
  language: 'en',
  estimatedDuration: 0,
};

export function CourseForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [newLearningOutcome, setNewLearningOutcome] = useState('');
  const [newRequirement, setNewRequirement] = useState('');
  const [showModuleManager, setShowModuleManager] = useState(false);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues,
    mode: 'onChange',
  });

  useEffect(() => {
    async function fetchCategories() {
      const response = await getCategories();
      setCategories(response.data.items);
    }
    fetchCategories();
  }, []);

  async function onSubmit(data: CourseFormValues) {
    try {
      console.log(data);
      setShowModuleManager(true);
      setCurrentStep(3);
      setCompletedSteps([1, 2]);
    } catch (_error) {
      console.error('error');
    } finally {
      setIsSubmitting(false);
    }
  }

  const addLearningOutcome = () => {
    if (!newLearningOutcome.trim()) return;
    const currentOutcomes = form.getValues('whatYouLearn') || [];
    form.setValue('whatYouLearn', [...currentOutcomes, newLearningOutcome.trim()], {
      shouldValidate: true,
    });
    setNewLearningOutcome('');
  };

  const removeLearningOutcome = (index: number) => {
    const currentOutcomes = form.getValues('whatYouLearn') || [];
    form.setValue(
      'whatYouLearn',
      currentOutcomes.filter((_, i) => i !== index),
      { shouldValidate: true }
    );
  };

  const addRequirement = () => {
    if (!newRequirement.trim()) return;
    const currentRequirements = form.getValues('requirements') || [];
    form.setValue('requirements', [...currentRequirements, newRequirement.trim()], {
      shouldValidate: true,
    });
    setNewRequirement('');
  };

  const removeRequirement = (index: number) => {
    const currentRequirements = form.getValues('requirements') || [];
    form.setValue(
      'requirements',
      currentRequirements.filter((_, i) => i !== index),
      { shouldValidate: true }
    );
  };

  if (showModuleManager) {
    return (
      <div className="space-y-8">
        <CourseStepper currentStep={currentStep} completedSteps={completedSteps} />
        <ModuleManager
          courseId="temp-id"
          initialModules={[]}
          onUpdate={() => {}}
        />
      </div>
    );
  }

  const renderBasicInfo = () => (
    <div className="space-y-6">
      <FormField
        control={form.control}
        name="title"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Course Title</FormLabel>
            <FormControl>
              <Input placeholder="e.g., Complete Web Development Bootcamp" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Course Description</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Describe what your course is about and what students will learn"
                className="min-h-[100px]"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select
                onValueChange={(value) => field.onChange(Number.parseInt(value))}
                value={field.value?.toString()}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((category: CourseCategory) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="level"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Course Level</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select course level" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {Object.values(CourseLevel).map((level) => (
                    <SelectItem key={level} value={level}>
                      {level.charAt(0) + level.slice(1).toLowerCase().replace('_', ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );

  const renderCourseDetails = () => (
    <div className="space-y-6">
      <FormField
        control={form.control}
        name="whatYouLearn"
        render={() => (
          <FormItem>
            <FormLabel>What Students Will Learn</FormLabel>
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., Build responsive web applications"
                      value={newLearningOutcome}
                      onChange={(e) => setNewLearningOutcome(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addRequirement();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addLearningOutcome}
                    >
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {(form.getValues('whatYouLearn') || []).map(
                      (item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between rounded-md border p-2"
                        >
                          <span>{item}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeLearningOutcome(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="requirements"
        render={() => (
          <FormItem>
            <FormLabel>Course Requirements</FormLabel>
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., Basic understanding of HTML & CSS"
                      value={newRequirement}
                      onChange={(e) => setNewRequirement(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addRequirement();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addRequirement}
                    >
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {(form.getValues('requirements') || []).map(
                      (item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between rounded-md border p-2"
                        >
                          <span>{item}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeRequirement(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="price"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Course Price</FormLabel>
              <FormControl>
                <div className="relative">
                  <span className="-translate-y-1/2 absolute top-1/2 left-3 text-muted-foreground">
                    $
                  </span>
                  <Input
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9]*\.?[0-9]*"
                    className="pl-7"
                    placeholder="0.00"
                    {...field}
                    value={field.value || ''}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9.]/g, '');
                      const parts = value.split('.');
                      if (parts.length > 2) return;
                      if (parts[1]?.length > 2) return;
                      field.onChange(value ? Number.parseFloat(value) : 0);
                    }}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="discountedPrice"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Discounted Price (Optional)</FormLabel>
              <FormControl>
                <div className="relative">
                  <span className="-translate-y-1/2 absolute top-1/2 left-3 text-muted-foreground">
                    $
                  </span>
                  <Input
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9]*\.?[0-9]*"
                    className="pl-7"
                    placeholder="0.00"
                    value={field.value || ''}
                    onChange={(e) => {
                      const value = e.target.value.replace(/[^0-9.]/g, '');
                      const parts = value.split('.');
                      if (parts.length > 2) return;
                      if (parts[1]?.length > 2) return;
                      field.onChange(
                        value ? Number.parseFloat(value) : undefined
                      );
                    }}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="estimatedDuration"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Estimated Duration (minutes)</FormLabel>
            <FormControl>
              <Input
                type="number"
                placeholder="e.g., 120 minutes"
                {...field}
                onChange={(e) =>
                  field.onChange(Number.parseInt(e.target.value) || 0)
                }
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <CourseStepper currentStep={currentStep} completedSteps={completedSteps} />
        
        <Card>
          <CardContent className="pt-6">
            {currentStep === 1 ? renderBasicInfo() : renderCourseDetails()}
          </CardContent>
        </Card>

        <div className="flex justify-end">
          {currentStep > 1 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setCurrentStep(currentStep - 1)}
            >
              Previous
            </Button>
          )}
          {currentStep === 1 ? (
            <Button
              type="button"
              onClick={async () => {
                const isValid = await form.trigger(['title', 'description', 'categoryId', 'level']);
                if (isValid) {
                  const values = form.getValues();
                  if (!values.title?.trim() || !values.description?.trim() || !values.categoryId) {
                    return;
                  }
                  setCurrentStep(2);
                  setCompletedSteps([...completedSteps, 1]);
                }
              }}
            >
              Next
            </Button>
          ) : (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create Course'}
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}
