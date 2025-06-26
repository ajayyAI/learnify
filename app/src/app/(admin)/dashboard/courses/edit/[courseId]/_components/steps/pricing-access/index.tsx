'use client';

import { Badge } from '@/components/ui/badge';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useCategoryName } from '@/hooks/course-form/use-category-name';
import { Award, DollarSign, Eye, Lightbulb, Settings } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const PricingAccessStep: React.FC = () => {
  const { form } = useCourseForm();

  const watchedPricing = form.watch('pricing');
  const watchedCourseInfo = form.watch('courseInfo');

  const { categoryName: courseCategory } = useCategoryName(
    watchedCourseInfo.category
  );

  const formatPrice = (
    price: number | string | undefined,
    currency: string
  ) => {
    const numPrice =
      typeof price === 'string' ? Number.parseFloat(price) : price || 0;
    const symbols = { USD: '$', EUR: '€', GBP: '£', INR: '₹' };
    return `${symbols[currency as keyof typeof symbols] || '₹'}${numPrice.toFixed(2)}`;
  };

  const calculateDiscount = () => {
    if (
      !watchedPricing.hasSalePrice ||
      !watchedPricing.basePrice ||
      !watchedPricing.salePrice
    ) {
      return 0;
    }
    const basePrice =
      typeof watchedPricing.basePrice === 'string'
        ? Number.parseFloat(watchedPricing.basePrice)
        : watchedPricing.basePrice;
    const salePrice =
      typeof watchedPricing.salePrice === 'string'
        ? Number.parseFloat(watchedPricing.salePrice)
        : watchedPricing.salePrice;
    return Math.round(((basePrice - salePrice) / basePrice) * 100);
  };

  const courseTitle =
    watchedCourseInfo.title || 'Complete Web Development Bootcamp';

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {/* Pricing Configuration */}
          <FormSection
            title="Pricing Configuration"
            description="Set your course pricing and promotional offers."
            icon={<DollarSign size={20} />}
            className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
          >
            <div className="space-y-6">
              {/* Free Course Toggle */}
              <FormField
                control={form.control}
                name="pricing.isFree"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between rounded-xl border-2 bg-background/50 p-4 backdrop-blur-sm">
                      <div className="flex-1">
                        <FormLabel className="cursor-pointer font-medium text-foreground text-sm">
                          Free Course
                        </FormLabel>
                        <p className="mt-1 text-muted-foreground text-xs">
                          Make this course available for free
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {!watchedPricing.isFree && (
                <div className="space-y-6">
                  {/* Base Price & Currency */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="md:col-span-2">
                      <FormField
                        control={form.control}
                        name="pricing.basePrice"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="font-medium text-foreground">
                              Base Price *
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                min="0"
                                placeholder="0.00"
                                className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div>
                      <FormField
                        control={form.control}
                        name="pricing.currency"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="font-medium text-foreground">
                              Currency
                            </FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              disabled={true}
                            >
                              <FormControl>
                                <SelectTrigger className="cursor-not-allowed rounded-xl border-2 bg-background/30 opacity-50 backdrop-blur-sm">
                                  <SelectValue placeholder="Select currency" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="rounded-xl border-2 bg-background/95 backdrop-blur-sm">
                                <SelectItem value="INR" className="rounded-lg">
                                  INR (₹)
                                </SelectItem>
                                <SelectItem value="USD" className="rounded-lg">
                                  USD ($)
                                </SelectItem>
                                <SelectItem value="EUR" className="rounded-lg">
                                  EUR (€)
                                </SelectItem>
                                <SelectItem value="GBP" className="rounded-lg">
                                  GBP (£)
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <p className="mt-1 text-muted-foreground text-xs">
                              Currently only INR is supported
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Sale Pricing Section */}
                  <div className="rounded-xl border-2 border-dashed bg-background/30 p-6 backdrop-blur-sm">
                    <FormField
                      control={form.control}
                      name="pricing.hasSalePrice"
                      render={({ field }) => (
                        <FormItem>
                          <div className="mb-4 flex items-center justify-between">
                            <div>
                              <FormLabel className="cursor-pointer font-medium text-foreground text-sm">
                                Promotional Price
                              </FormLabel>
                              <p className="mt-1 text-muted-foreground text-xs">
                                Offer a discounted price for a limited time
                              </p>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {watchedPricing.hasSalePrice && (
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="pricing.salePrice"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="font-medium text-foreground">
                                Sale Price *
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  placeholder="0.00"
                                  className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                                  {...field}
                                  value={field.value ?? ''}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <FormField
                            control={form.control}
                            name="pricing.saleEndDate"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="font-medium text-foreground">
                                  Sale End Date (Coming Soon)
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    type="date"
                                    disabled={true}
                                    className="cursor-not-allowed rounded-xl border-2 bg-background/30 opacity-50 backdrop-blur-sm"
                                    {...field}
                                    value={field.value ?? ''}
                                  />
                                </FormControl>
                                <p className="mt-1 text-muted-foreground text-xs">
                                  Date scheduling will be available soon
                                </p>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="pricing.saleEndTime"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="font-medium text-foreground">
                                  Sale End Time (Coming Soon)
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    type="time"
                                    disabled={true}
                                    className="cursor-not-allowed rounded-xl border-2 bg-background/30 opacity-50 backdrop-blur-sm"
                                    {...field}
                                    value={field.value ?? ''}
                                  />
                                </FormControl>
                                <p className="mt-1 text-muted-foreground text-xs">
                                  Time scheduling will be available soon
                                </p>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </FormSection>

          {/* Advanced Settings */}
          <FormSection
            title="Advanced Settings"
            description="Configure course duration and access settings."
            icon={<Settings size={20} />}
            className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
          >
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="pricing.estimatedDuration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-medium text-foreground">
                        Estimated Duration *
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          placeholder="40"
                          className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:bg-background focus:ring-2 focus:ring-primary/20"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pricing.durationUnit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-medium text-foreground">
                        Duration Unit *
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="rounded-xl border-2 bg-background/50 backdrop-blur-sm transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/20">
                            <SelectValue placeholder="Select unit" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-xl border-2 bg-background/95 backdrop-blur-sm">
                          <SelectItem value="hours" className="rounded-lg">
                            Hours
                          </SelectItem>
                          <SelectItem value="days" className="rounded-lg">
                            Days
                          </SelectItem>
                          <SelectItem value="weeks" className="rounded-lg">
                            Weeks
                          </SelectItem>
                          <SelectItem value="months" className="rounded-lg">
                            Months
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </FormSection>
        </div>

        {/* Sidebar - Enhanced Pricing Preview */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 h-fit space-y-6">
            <FormSection
              title="Pricing Preview"
              icon={<Eye size={18} />}
              className="rounded-xl border-2 bg-muted/50 backdrop-blur-sm"
            >
              <div className="rounded-xl border-2 bg-background/50 p-4 backdrop-blur-sm">
                <div className="mb-4 flex items-start space-x-3">
                  <div className="flex h-12 w-16 items-center justify-center rounded-lg bg-surface/50">
                    <DollarSign size={20} className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <h4 className="line-clamp-2 font-medium text-foreground text-sm">
                      {courseTitle}
                    </h4>
                    <p className="mt-1 text-muted-foreground text-xs">
                      {courseCategory}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {watchedPricing.isFree ? (
                    <div className="py-4 text-center">
                      <Badge className="rounded-full bg-green-100 px-4 py-2 font-bold text-green-700 text-lg">
                        FREE
                      </Badge>
                    </div>
                  ) : (
                    <div className="text-center">
                      {watchedPricing.hasSalePrice &&
                      watchedPricing.salePrice &&
                      watchedPricing.basePrice &&
                      Number.parseFloat(watchedPricing.salePrice.toString()) <
                        Number.parseFloat(
                          watchedPricing.basePrice.toString()
                        ) ? (
                        <div className="space-y-2">
                          <div className="text-muted-foreground text-sm line-through">
                            {formatPrice(
                              watchedPricing.basePrice,
                              watchedPricing.currency
                            )}
                          </div>
                          <div className="font-bold text-2xl text-primary">
                            {formatPrice(
                              watchedPricing.salePrice,
                              watchedPricing.currency
                            )}
                          </div>
                          <Badge className="rounded-full bg-green-100 text-green-700">
                            {calculateDiscount()}% OFF
                          </Badge>
                        </div>
                      ) : (
                        <div className="font-bold text-2xl text-primary">
                          {formatPrice(
                            watchedPricing.basePrice,
                            watchedPricing.currency
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-3 border-t pt-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Duration:</span>
                      <span className="text-foreground">
                        {watchedPricing.estimatedDuration}{' '}
                        {watchedPricing.durationUnit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Access:</span>
                      <span className="text-foreground">Public</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Certificate:
                      </span>
                      <div className="flex items-center space-x-1">
                        <Award size={12} className="text-primary" />
                        <span className="text-foreground">Yes</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </FormSection>

            {/* Pro Tips Section - Now in Sidebar */}
            <div className="rounded-xl border-2 bg-accent/10 p-6 backdrop-blur-sm">
              <div className="flex items-start space-x-3">
                <Lightbulb size={16} className="mt-0.5 text-yellow-500" />
                <div>
                  <h4 className="mb-3 font-medium text-sm text-yellow-600">
                    Pricing Best Practices
                  </h4>
                  <ul className="list-inside list-disc space-y-1 text-muted-foreground text-xs">
                    <li>Research competitor pricing for similar courses</li>
                    <li>Consider your target audience's budget</li>
                    <li>
                      Use promotional pricing to boost initial enrollments
                    </li>
                    <li>Certificates increase perceived value</li>
                    <li>Free courses are great for building an audience</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingAccessStep;
