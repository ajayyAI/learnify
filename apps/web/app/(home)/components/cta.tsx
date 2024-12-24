import { Button } from '@learnify/design-system/components/ui/button';
import Link from 'next/link';

export const CTA = () => {
  return (
    <section className="w-full bg-background py-12 md:py-24 lg:py-32">
      <div className="container px-4 md:px-6">
        <div className="flex flex-col items-center justify-center space-y-4 text-center">
          <div className="space-y-2">
            <h2 className="font-bold text-3xl tracking-tighter sm:text-5xl">
              Ready to Start Your Learning Journey?
            </h2>
            <p className="max-w-[900px] text-gray-400 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Join thousands of successful students who have transformed their
              careers with Learnify
            </p>
          </div>
          <div className="flex flex-col gap-2 min-[400px]:flex-row">
            <Link href="/courses">
              <Button size="lg" className="bg-orange-500 hover:bg-orange-600">
                Browse Courses
              </Button>
            </Link>
            <Link href="/contact">
              <Button size="lg" variant="outline">
                Talk to an Advisor
              </Button>
            </Link>
          </div>
          <p className="text-gray-400 text-sm">
            30-day money-back guarantee • No credit card required
          </p>
        </div>
      </div>
    </section>
  );
};
