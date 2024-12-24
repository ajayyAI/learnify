import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { ArrowRight, Brain, Code, Rocket } from 'lucide-react';
import Link from 'next/link';

export const Cases = () => {
  const cases = [
    {
      title: 'Web Development',
      description:
        'From beginner to full-stack developer with real-world projects',
      icon: Code,
      gradient: 'from-orange-500/20 to-orange-500/0',
      stats: ['6 Months', '12 Projects', '95% Success'],
      href: '/paths/web-development',
    },
    {
      title: 'Data Science',
      description:
        'Master data analysis, machine learning, and AI applications',
      icon: Brain,
      gradient: 'from-orange-500/20 to-orange-500/0',
      stats: ['8 Months', '10 Projects', '92% Success'],
      href: '/paths/data-science',
    },
    {
      title: 'UI/UX Design',
      description:
        'Create beautiful, user-centered designs that solve real problems',
      icon: Rocket,
      gradient: 'from-orange-500/20 to-orange-500/0',
      stats: ['4 Months', '8 Projects', '97% Success'],
      href: '/paths/ui-design',
    },
  ];

  return (
    <section className="relative w-full overflow-hidden bg-background/50 py-24 md:py-32">
      {/* Gradient Effects */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 right-0 h-[500px] w-[500px] rounded-full bg-orange-500/10 blur-[128px]" />
      </div>

      {/* Grid Pattern */}
      <div className="absolute inset-0 z-0 opacity-10">
        <div className="h-full w-full bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:4rem_4rem]" />
      </div>

      <div className="container relative z-10 px-4 md:px-6">
        <div className="flex flex-col items-center justify-center space-y-4 text-center">
          <div className="inline-flex items-center rounded-lg bg-orange-500/10 px-3 py-1">
            <Rocket className="mr-2 h-4 w-4 text-orange-500" />
            <span className="text-orange-500 text-sm">Learning Paths</span>
          </div>
          <div className="space-y-2">
            <h2 className="font-bold text-3xl tracking-tighter sm:text-5xl">
              Choose Your
              <span className="relative ml-2 text-orange-500">
                Journey
                {/* biome-ignore lint/a11y/noSvgWithoutTitle: <explanation> */}
                <svg
                  className="-bottom-2 absolute left-0 w-full"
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
            </h2>
            <p className="max-w-[900px] text-gray-400 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Structured learning paths designed to take you from beginner to
              professional
            </p>
          </div>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {cases.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="group relative overflow-hidden border-orange-500/20 bg-background/50 transition-all duration-300 hover:border-orange-500/40 hover:shadow-2xl hover:shadow-orange-500/[0.1]"
              >
                <div className="absolute inset-0 z-0">
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                  />
                </div>
                <div className="relative z-10 p-6">
                  <div className="mb-6 inline-flex rounded-lg bg-orange-500/10 p-2">
                    <Icon className="h-6 w-6 text-orange-500" />
                  </div>
                  <h3 className="mb-2 font-bold text-xl">{item.title}</h3>
                  <p className="mb-6 text-gray-400 text-sm">
                    {item.description}
                  </p>
                  <div className="mb-6 grid grid-cols-3 gap-2">
                    {item.stats.map((stat) => (
                      <div
                        key={stat}
                        className="rounded-lg bg-orange-500/5 p-2 text-center text-orange-500 text-xs"
                      >
                        {stat}
                      </div>
                    ))}
                  </div>
                  <Link
                    href={item.href}
                    className="group/link inline-flex w-full items-center"
                  >
                    <Button className="w-full gap-2 bg-orange-500/10 text-orange-500 transition-colors hover:bg-orange-500 hover:text-white">
                      Explore Path
                      <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};
