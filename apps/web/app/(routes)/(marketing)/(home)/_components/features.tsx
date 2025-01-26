import { Card } from '@learnify/design-system/components/ui/card';
import {
  BookOpen,
  Clock,
  Code,
  Headphones,
  ShieldCheck,
  Users,
} from 'lucide-react';

export const Features = () => {
  const features = [
    {
      title: 'Expert-Led Courses',
      description:
        'Learn from industry professionals with years of real-world experience',
      icon: BookOpen,
      gradient: 'from-orange-500/20 via-orange-500/5 to-transparent',
    },
    {
      title: 'Live Support',
      description:
        '24/7 access to mentors and community support for your learning journey',
      icon: Headphones,
      gradient: 'from-orange-500/20 via-orange-500/5 to-transparent',
    },
    {
      title: 'Hands-on Projects',
      description: 'Build real-world projects to strengthen your portfolio',
      icon: Code,
      gradient: 'from-orange-500/20 via-orange-500/5 to-transparent',
    },
    {
      title: 'Flexible Learning',
      description:
        'Learn at your own pace with lifetime access to course content',
      icon: Clock,
      gradient: 'from-orange-500/20 via-orange-500/5 to-transparent',
    },
    {
      title: 'Certification',
      description:
        'Earn industry-recognized certificates upon course completion',
      icon: ShieldCheck,
      gradient: 'from-orange-500/20 via-orange-500/5 to-transparent',
    },
    {
      title: 'Community',
      description: 'Join a vibrant community of learners and professionals',
      icon: Users,
      gradient: 'from-orange-500/20 via-orange-500/5 to-transparent',
    },
  ];

  return (
    <section className="relative w-full overflow-hidden bg-background py-24 md:py-32">
      {/* Gradient Effects */}
      <div className="absolute inset-0 z-0">
        <div className="-translate-x-1/2 absolute top-0 left-1/2 h-[500px] w-[500px] rounded-full bg-orange-500/10 blur-[128px]" />
      </div>

      {/* Grid Pattern */}
      <div className="absolute inset-0 z-0 opacity-10" aria-hidden="true">
        <div className="h-full w-full bg-[linear-gradient(to_right,#333_1px,transparent_1px),linear-gradient(to_bottom,#333_1px,transparent_1px)] bg-[size:2rem_2rem]" />
      </div>

      <div className="container relative z-10 px-4 md:px-6">
        <div className="flex flex-col items-center justify-center space-y-4 text-center">
          <div className="inline-flex items-center rounded-lg bg-orange-500/10 px-3 py-1">
            <ShieldCheck className="mr-2 h-4 w-4 text-orange-500" />
            <span className="text-orange-500 text-sm">Why Choose Us</span>
          </div>
          <div className="space-y-2">
            <h2 className="font-bold text-3xl tracking-tighter sm:text-5xl">
              Features that Set Us
              <span className="relative ml-2 text-orange-500">
                Apart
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
              Discover the unique features that make our platform the best
              choice for your learning journey
            </p>
          </div>
        </div>

        <div className="mx-auto mt-16 grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card
                key={feature.title}
                className="group relative overflow-hidden border-orange-500/20 bg-background/50 transition-all duration-300 hover:border-orange-500/40 hover:shadow-2xl hover:shadow-orange-500/[0.1]"
              >
                <div className="absolute inset-0 z-0">
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
                  />
                </div>
                <div className="relative z-10 p-6">
                  <div className="mb-6 inline-flex rounded-lg bg-orange-500/10 p-2">
                    <Icon className="h-6 w-6 text-orange-500" />
                  </div>
                  <h3 className="mb-2 font-bold text-xl">{feature.title}</h3>
                  <p className="text-gray-400 text-sm">{feature.description}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};
