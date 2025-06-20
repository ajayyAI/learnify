'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useCourseFormStore, type PricingSettings } from '../../../store/course-form-store';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, Settings, Lock, Award, Eye } from 'lucide-react';

import FormSection from '../../forms/form-section';
import ToggleSwitch from '../../forms/toggle-switch';

// Validation schema
const pricingSchema = z.object({
  basePrice: z.number().min(0, 'Price must be positive'),
  currency: z.string().min(1, 'Please select a currency'),
  isFree: z.boolean(),
  hasSalePrice: z.boolean(),
  salePrice: z.number().optional(),
  saleEndDate: z.string().optional(),
  saleEndTime: z.string().optional(),
  enrollmentLimit: z.number().optional(),
  estimatedDuration: z.number().min(1, 'Duration must be at least 1'),
  durationUnit: z.string(),
  isPublic: z.boolean(),
  requiresPrerequisites: z.boolean(),
  prerequisiteCourses: z.array(z.string()),
  enableCertificate: z.boolean(),
  certificateTemplate: z.string(),
});

const PricingStep: React.FC = () => {
  const { 
    pricing, 
    updatePricing,
    setStepValid,
    setStepCompleted,
    courseInfo
  } = useCourseFormStore();

  const {
    register,
    watch,
    setValue,
    formState: { errors, isValid },
  } = useForm<PricingSettings>({
    resolver: zodResolver(pricingSchema),
    mode: 'onChange',
    defaultValues: pricing,
  });

  const watchedValues = watch();
  const isFree = watch('isFree');
  const hasSalePrice = watch('hasSalePrice');

  // Update store when form values change
  useEffect(() => {
    updatePricing(watchedValues);
  }, [watchedValues, updatePricing]);

  // Update step validation status
  useEffect(() => {
    setStepValid(2, isValid);
    if (isValid) {
      setStepCompleted(2, true);
    }
  }, [isValid, setStepValid, setStepCompleted]);

  const currencies = [
    { value: 'USD', label: 'USD ($)', symbol: '$' },
    { value: 'EUR', label: 'EUR (€)', symbol: '€' },
    { value: 'GBP', label: 'GBP (£)', symbol: '£' },
  ];

  const durationUnits = [
    { value: 'hours', label: 'Hours' },
    { value: 'days', label: 'Days' },
    { value: 'weeks', label: 'Weeks' },
    { value: 'months', label: 'Months' },
  ];

  const certificateTemplates = [
    { value: 'standard', label: 'Standard Certificate' },
    { value: 'premium', label: 'Premium Certificate' },
    { value: 'custom', label: 'Custom Template' },
  ];

  const formatPrice = (price: number | undefined, currency: string) => {
    if (price === undefined || price === null) return '0.00';
    const currencyData = currencies.find(c => c.value === currency);
    const symbol = currencyData?.symbol || '$';
    return `${symbol}${typeof price === 'number' ? price.toFixed(2) : '0.00'}`;
  };

  const calculateDiscount = () => {
    if (!hasSalePrice || !watchedValues.basePrice || !watchedValues.salePrice) {
      return 0;
    }
    return Math.round(((watchedValues.basePrice - watchedValues.salePrice) / watchedValues.basePrice) * 100);
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Pricing Configuration */}
          <FormSection
            title="Pricing Configuration"
            icon={<DollarSign size={20} />}
          >
            {/* Free Course Toggle */}
            <ToggleSwitch
              label="Free Course"
              description="Make this course available for free"
              checked={isFree}
              onChange={(checked) => setValue('isFree', checked)}
            />

            {!isFree && (
              <div className="space-y-6">
                {/* Base Price */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="basePrice">Base Price *</Label>
                    <Input
                      id="basePrice"
                      type="number"
                      step="0.01"
                      min="0"
                      {...register('basePrice', { 
                        required: !isFree,
                        min: 0,
                        valueAsNumber: true
                      })}
                      placeholder="0.00"
                    />
                    {errors.basePrice && (
                      <p className="text-destructive text-sm mt-1">{errors.basePrice.message}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="currency">Currency *</Label>
                    <Select
                      value={watch('currency')}
                      onValueChange={(value) => setValue('currency', value as 'USD' | 'EUR' | 'GBP')}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        {currencies.map(currency => (
                          <SelectItem key={currency.value} value={currency.value}>
                            {currency.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Sale Price Section */}
                <div className="border-t pt-6">
                  <ToggleSwitch
                    label="Sale Pricing"
                    description="Offer a promotional discount"
                    checked={hasSalePrice}
                    onChange={(checked) => setValue('hasSalePrice', checked)}
                    className="mb-4"
                  />

                  {hasSalePrice && (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="salePrice">Sale Price *</Label>
                        <Input
                          id="salePrice"
                          type="number"
                          step="0.01"
                          min="0"
                          {...register('salePrice', { 
                            required: hasSalePrice,
                            valueAsNumber: true
                          })}
                          placeholder="0.00"
                        />
                        {errors.salePrice && (
                          <p className="text-destructive text-sm mt-1">{errors.salePrice.message}</p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="saleEndDate">Sale End Date *</Label>
                          <Input
                            id="saleEndDate"
                            type="date"
                            {...register('saleEndDate', { required: hasSalePrice })}
                          />
                        </div>

                        <div>
                          <Label htmlFor="saleEndTime">Sale End Time *</Label>
                          <Input
                            id="saleEndTime"
                            type="time"
                            {...register('saleEndTime', { required: hasSalePrice })}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </FormSection>

          {/* Advanced Settings */}
          <FormSection
            title="Advanced Settings"
            icon={<Settings size={20} />}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="enrollmentLimit">Enrollment Limit</Label>
                <Input
                  id="enrollmentLimit"
                  type="number"
                  min="1"
                  {...register('enrollmentLimit', { valueAsNumber: true })}
                  placeholder="Unlimited"
                />
                <p className="text-xs text-muted-foreground mt-1">Leave empty for unlimited enrollment</p>
              </div>

              <div>
                <Label htmlFor="estimatedDuration">Estimated Duration *</Label>
                <div className="flex space-x-2">
                  <Input
                    id="estimatedDuration"
                    type="number"
                    min="1"
                    {...register('estimatedDuration', { 
                      required: true,
                      valueAsNumber: true
                    })}
                    placeholder="40"
                    className="flex-1"
                  />
                  <Select
                    value={watch('durationUnit')}
                    onValueChange={(value) => setValue('durationUnit', value as 'hours' | 'days' | 'weeks' | 'months')}
                  >
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {durationUnits.map(unit => (
                        <SelectItem key={unit.value} value={unit.value}>
                          {unit.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </FormSection>

          {/* Access Control */}
          <FormSection
            title="Access Control"
            icon={<Lock size={20} />}
          >
            <div className="space-y-4">
              <ToggleSwitch
                label="Public Listing"
                description="Make course discoverable in public catalog"
                checked={watch('isPublic')}
                onChange={(checked) => setValue('isPublic', checked)}
              />

              <ToggleSwitch
                label="Requires Prerequisites"
                description="Students must complete other courses first"
                checked={watch('requiresPrerequisites')}
                onChange={(checked) => setValue('requiresPrerequisites', checked)}
              />
            </div>
          </FormSection>

          {/* Certificate Settings */}
          <FormSection
            title="Certificate Settings"
            icon={<Award size={20} />}
          >
            <div className="space-y-4">
              <ToggleSwitch
                label="Enable Certificates"
                description="Issue completion certificates to students"
                checked={watch('enableCertificate')}
                onChange={(checked) => setValue('enableCertificate', checked)}
              />

              {watch('enableCertificate') && (
                <div>
                  <Label htmlFor="certificateTemplate">Certificate Template</Label>
                  <Select
                    value={watch('certificateTemplate')}
                    onValueChange={(value) => setValue('certificateTemplate', value as 'standard' | 'premium' | 'custom')}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select template" />
                    </SelectTrigger>
                    <SelectContent>
                      {certificateTemplates.map(template => (
                        <SelectItem key={template.value} value={template.value}>
                          {template.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </FormSection>
        </div>

        {/* Sidebar - Pricing Preview */}
        <div className="lg:col-span-1">
          <div className="sticky top-24">
            <FormSection
              title="Pricing Preview"
              icon={<Eye size={18} />}
              className="bg-muted/50"
            >
              <div className="bg-background rounded-lg border p-4">
                <div className="flex items-start space-x-3 mb-4">
                  <div className="w-16 h-12 bg-muted rounded-lg flex items-center justify-center">
                    <DollarSign size={20} className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-sm line-clamp-2">
                      {courseInfo.title || 'Course Title'}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1">{courseInfo.category || 'Category'}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {isFree ? (
                    <div className="text-center py-2">
                      <span className="text-lg font-bold text-green-600">FREE</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Price:</span>
                        <div className="text-right">
                          {hasSalePrice && watchedValues.salePrice && watchedValues.salePrice < watchedValues.basePrice ? (
                            <>
                              <div className="text-lg font-bold">
                                {formatPrice(watchedValues.salePrice, watchedValues.currency)}
                              </div>
                              <div className="text-sm text-muted-foreground line-through">
                                {formatPrice(watchedValues.basePrice, watchedValues.currency)}
                              </div>
                              <div className="text-xs text-green-600">
                                {calculateDiscount()}% off
                              </div>
                            </>
                          ) : (
                            <div className="text-lg font-bold">
                              {formatPrice(watchedValues.basePrice, watchedValues.currency)}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Duration:</span>
                        <span className="text-sm font-medium">
                          {watchedValues.estimatedDuration} {watchedValues.durationUnit}
                        </span>
                      </div>

                      {watchedValues.enrollmentLimit && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Enrollment:</span>
                          <span className="text-sm font-medium">
                            Limited to {watchedValues.enrollmentLimit} students
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </FormSection>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingStep;
