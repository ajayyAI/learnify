import { Button } from '@learnify/design-system/components/ui/button';
import { ArrowRight, Rocket } from 'lucide-react';
import Link from 'next/link';

export const Hero = () => {
  return (
    <section className="relative w-full overflow-hidden bg-background py-24 md:py-32 lg:py-40">
      {/* Gradient Effects */}
      <div className="absolute inset-0 z-0">
        <div className="absolute -left-4 top-0 h-[500px] w-[500px] rounded-full bg-orange-500/10 blur-[128px]" />
        <div className="absolute -right-4 bottom-0 h-[500px] w-[500px] rounded-full bg-orange-500/10 blur-[128px]" />
      </div>

      {/* Grid Pattern */}
      <div className="absolute inset-0 z-0 opacity-10">
        <div className="h-full w-full bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      </div>

      <div className="container relative z-10 px-4 md:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center rounded-lg bg-orange-500/10 px-3 py-1">
            <Rocket  className="mr-2 h-4 w-4 text-orange-500" />
            <span className='text-orange-500 text-sm'>
              Unlock Your Potential
            </span>
          </div>

          <h1 className="mt-6 font-bold text-4xl tracking-tighter md:text-6xl lg:text-7xl">
            Master the Skills That
            <span className="relative mt-2 block text-orange-500">
              Drive the Future
                {/* biome-ignore lint/a11y/noSvgWithoutTitle: <explanation> */}
                <svg
                className='-bottom-2 absolute left-0 w-full'
                height="6"
                viewBox="0 0 300 6"
                fill="none"
              >
                <path
                  d="M1 5C71.6307 -0.333333 142.261 -0.333333 212.892 5C283.523 10.3333 354.154 10.3333 424.785 5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-6 text-xl text-gray-400 md:text-2xl">
            Join a community of innovators and learn from industry experts.
            <span className="block mt-2">
              Transform your career with cutting-edge skills.
            </span>
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/courses" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full bg-orange-500 hover:bg-orange-600 h-12 px-8 text-base"
              >
                <span>Get Started Now</span>
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/courses" className="w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="w-full h-12 px-8 text-base group border-orange-500/20 hover:bg-orange-500/5"
              >
                View All Courses
              </Button>
            </Link>
          </div>

          <div className="mt-12 flex items-center justify-center gap-8 text-gray-400">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-orange-500" />
              <span>Live Projects</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-orange-500" />
              <span>Industry Experts</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-orange-500" />
              <span>Career Support</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
