'use client';

import { Card } from '@/components/ui/card';
import { MessageCircle } from 'lucide-react';
import { Feedback } from '.';

export const FeedbackCard = () => {
  return (
    <Card className="group relative flex min-h-[280px] flex-1 flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-4 backdrop-blur-sm transition-all hover:from-primary/10 hover:to-muted/40 sm:min-h-[320px] sm:p-8">
      <div className="relative z-10 flex flex-1 flex-col gap-4 sm:gap-6">
        <div className="flex flex-col gap-3 sm:gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary sm:h-14 sm:w-14">
            <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <h3 className="font-semibold text-xl sm:text-2xl">
            Share Your Thoughts
          </h3>
        </div>

        <div className="flex flex-1 flex-col gap-3 sm:gap-4">
          <p className="text-muted-foreground text-sm sm:text-base">
            We value your feedback! Let us know what you think about this
            lecture to help us improve.
          </p>

          <div className="mt-auto pt-2">
            <Feedback
              mode="button"
              title="Share your feedback"
              buttonTitle="Leave Feedback"
              placeholder="What did you think of this lecture?"
              collectEmail={false}
              showNameField={false}
              hideButton={false}
            />
          </div>
        </div>
      </div>

      {/* Decorative gradient blurs - hidden on mobile for better performance */}
      <div className="-right-16 -top-16 absolute hidden h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110 sm:block" />
      <div className="-bottom-12 -left-12 absolute hidden h-36 w-36 rounded-full bg-primary/5 blur-3xl transition-all duration-500 group-hover:scale-110 sm:block" />
    </Card>
  );
};
