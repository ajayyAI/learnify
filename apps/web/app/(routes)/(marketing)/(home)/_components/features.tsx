import { Card } from '@learnify/design-system/components/ui/card';
import {
  BookOpen,
  Clock,
  Code,
  Headphones,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Section } from './shared/section';

export const Features = () => {
  const features = [
    {
      title: 'Expert-Led Courses',
      description:
        'Learn from industry professionals with years of real-world experience',
      icon: BookOpen,
      size: 'large',
    },
    {
      title: 'Live Support',
      description:
        '24/7 access to mentors and community support for your learning journey',
      icon: Headphones,
      size: 'small',
    },
    {
      title: 'Hands-on Projects',
      description: 'Build real-world projects to strengthen your portfolio',
      icon: Code,
      size: 'small',
    },
    {
      title: 'Flexible Learning',
      description:
        'Learn at your own pace with lifetime access to course content',
      icon: Clock,
      size: 'small',
    },
    {
      title: 'Certification',
      description:
        'Earn industry-recognized certificates upon course completion',
      icon: ShieldCheck,
      size: 'small',
    },
    {
      title: 'Community',
      description: 'Join a vibrant community of learners and professionals',
      icon: Users,
      size: 'large',
    },
  ] as const;

  return (
    <Section variant="glass" bentoLayout>
      <div className="flex flex-col items-center justify-center space-y-4 text-center">
        <div className="group inline-flex items-center rounded-2xl bg-orange-500/10 px-4 py-2 transition-all duration-300 hover:bg-orange-500/15">
          <ShieldCheck className="mr-2 h-5 w-5 text-orange-500 transition-transform duration-300 group-hover:scale-110" />
          <span className="bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-medium text-base text-transparent">
            Why Choose Us
          </span>
        </div>
        <div className="space-y-3">
          <h2 className="font-bold text-3xl tracking-tight sm:text-5xl">
            Features that Set Us
            <span className="relative ml-2 bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text text-transparent">
              Apart
              <svg
                className="-bottom-2 absolute left-0 w-full"
                height="8"
                viewBox="0 0 300 8"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M1 5.5C71.6307 0.166667 142.261 0.166667 212.892 5.5C283.523 10.8333 354.154 10.8333 424.785 5.5"
                  stroke="url(#gradient)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient
                    id="gradient"
                    x1="0"
                    y1="0"
                    x2="300"
                    y2="0"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#f97316" />
                    <stop offset="1" stopColor="#ea580c" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
          </h2>
          <p className="mx-auto max-w-[900px] text-gray-400/90 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
            Discover the unique features that make our platform the best choice
            for your learning journey
          </p>
        </div>
      </div>

      <div className="mx-auto mt-16 grid max-w-7xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <Card
              key={feature.title}
              className={`group relative overflow-hidden rounded-3xl border border-orange-500/10 bg-orange-500/[0.02] p-8 backdrop-blur-sm transition-all duration-500 hover:bg-orange-500/[0.03] ${
                feature.size === 'large' ? 'md:col-span-2 lg:col-span-1' : ''
              }`}
            >
              <div className="-z-10 absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(249,115,22,0.05),transparent_70%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/10 to-orange-600/10">
                <Icon className="h-7 w-7 text-orange-500 transition-transform duration-300 group-hover:scale-110" />
              </div>
              <h3 className="mt-6 bg-gradient-to-r from-orange-500 to-orange-600 bg-clip-text font-semibold text-2xl text-transparent">
                {feature.title}
              </h3>
              <p className="mt-3 text-gray-400/90 text-lg">
                {feature.description}
              </p>
            </Card>
          );
        })}
      </div>
    </Section>
  );
};
