'use client';

import { Button } from '@/components/ui/button';
import { ArrowRight, CheckCircle } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

/**
 * Welcome page for new users
 * Clean, simple welcome screen matching the design system
 */
export default function Welcome() {
  const router = useRouter();
  const params = useSearchParams();
  const returnUrl = params.get('returnUrl') || '/';

  const handleContinue = () => {
    router.push(returnUrl);
  };

  return (
    <>
      <div className="mb-6 flex flex-col items-center text-center">
        <h5 className="mb-2 font-bold text-3xl text-themeTextWhite">
          Welcome to Learnify!
        </h5>
        <p className="max-w-sm text-sm text-themeTextGray leading-tight">
          Your account has been created successfully. Ready to start your
          learning journey?
        </p>
      </div>

      <Button onClick={handleContinue} className="w-full">
        Get Started
        <ArrowRight className="ml-2 h-4 w-4" />
      </Button>

      <p className="mt-4 text-center text-themeTextGray text-xs">
        You can update your profile and preferences anytime in settings.
      </p>
    </>
  );
}
