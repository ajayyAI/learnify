'use client';

import { Button } from '@/components/ui/button';
import type { PricingData } from '@/types/course-form';
import { DollarSign, Edit } from 'lucide-react';
import type React from 'react';
import { useCourseForm } from '../../shared/course-edit/form-context';
import FormSection from '../../shared/form-section';

const PricingSection: React.FC = () => {
  const { form, navigateToStep } = useCourseForm();
  const formData = form.getValues();

  const handleEditSection = () => {
    navigateToStep('pricing-access');
  };

  const formatPrice = (pricing: PricingData) => {
    if (!pricing || pricing.isFree) return 'Free';

    const currencySymbols: Record<string, string> = {
      USD: '$',
      EUR: '€',
      GBP: '£',
      INR: '₹',
    };

    const symbol = currencySymbols[pricing.currency] || '₹';

    if (pricing.hasSalePrice && pricing.salePrice) {
      return (
        <div className="flex items-center space-x-2">
          <span className="font-bold">
            {symbol}
            {pricing.salePrice.toFixed(2)}
          </span>
          <span className="text-muted-foreground line-through">
            {symbol}
            {pricing.basePrice.toFixed(2)}
          </span>
        </div>
      );
    }

    return (
      <span className="font-bold">
        {symbol}
        {pricing.basePrice.toFixed(2)}
      </span>
    );
  };

  return (
    <FormSection
      title="Pricing"
      description="Review your course pricing and accessibility"
      icon={<DollarSign size={20} />}
      className="rounded-xl border-2 bg-card/50 backdrop-blur-sm"
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleEditSection}
          className="rounded-xl border-2 bg-background/30 backdrop-blur-sm transition-all duration-200 hover:border-primary hover:bg-background/50"
        >
          <Edit size={14} className="mr-1" />
          Edit
        </Button>
      }
    >
      <div className="flex items-center justify-between rounded-xl border-2 bg-background/30 p-4 backdrop-blur-sm">
        <div>
          <p className="font-medium text-foreground">Course Price</p>
          <p className="mt-1 text-muted-foreground text-sm">
            {formData.pricing.hasSalePrice && formData.pricing.salePrice && (
              <span className="mr-2 text-green-600">
                {Math.round(
                  ((formData.pricing.basePrice - formData.pricing.salePrice) /
                    formData.pricing.basePrice) *
                    100
                )}
                % OFF
              </span>
            )}
            Valid pricing with clear display
          </p>
        </div>
        <div className="text-right">
          <div className="text-lg">{formatPrice(formData.pricing)}</div>
          {formData.pricing.hasSalePrice && formData.pricing.saleEndDate && (
            <div className="text-muted-foreground text-xs">
              Sale ends on{' '}
              {new Date(formData.pricing.saleEndDate).toLocaleDateString()}
            </div>
          )}
        </div>
      </div>
    </FormSection>
  );
};

export default PricingSection;
