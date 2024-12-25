'use client';

import { ArrowRight, BookOpen, Brain, Code, Rocket } from 'lucide-react';
import { motion } from 'motion/react';

const cases = [
  {
    icon: <Code className="h-6 w-6" />,
    title: 'Real-World Projects',
    description: 'Build production-ready applications with modern technologies',
    stats: '50+ Projects',
  },
  {
    icon: <Brain className="h-6 w-6" />,
    title: 'AI Integration',
    description: 'Learn to leverage AI tools in your development workflow',
    stats: '20+ AI Tools',
  },
  {
    icon: <BookOpen className="h-6 w-6" />,
    title: 'Industry Knowledge',
    description: 'Get insights from experienced professionals',
    stats: '100+ Hours',
  },
];

export const Cases = () => {
  return (
    <section className="relative w-full overflow-hidden bg-background py-24">
      {/* Gradient Effects */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-0 right-0 h-[400px] w-[400px] rounded-full bg-orange-500/5 blur-[100px]" />
        <div className="absolute bottom-0 left-0 h-[400px] w-[400px] rounded-full bg-orange-500/5 blur-[100px]" />
      </div>

      {/* Grid Pattern */}
      <div className="absolute inset-0 z-0 opacity-5">
        <div className="h-full w-full bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:3rem_3rem]" />
      </div>

      <div className="container relative z-10 px-4 md:px-6">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center rounded-lg bg-orange-500/10 px-3 py-1">
            <Rocket className="mr-2 h-4 w-4 text-orange-500" />
            <span className="text-orange-500 text-sm">Success Stories</span>
          </div>

          <h2 className="mt-6 font-bold text-4xl tracking-tighter md:text-5xl">
            Transform Your Career with
            <span className="relative mt-2 block text-orange-500">
              Hands-on Experience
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

          <p className="mt-6 text-gray-400 text-xl">
            Discover how our comprehensive learning approach helps you master
            in-demand skills
          </p>
        </div>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          {cases.map((item, index) => (
            <motion.div
              // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              viewport={{ once: true }}
              className="group relative rounded-2xl border border-orange-500/10 bg-background/50 p-6 backdrop-blur-sm transition-all hover:border-orange-500/20 hover:bg-orange-500/5"
            >
              <div className="mb-4 inline-flex rounded-lg bg-orange-500/10 p-3 text-orange-500">
                {item.icon}
              </div>
              <h3 className="mb-2 font-semibold text-xl">{item.title}</h3>
              <p className="mb-4 text-gray-400">{item.description}</p>
              <div className="flex items-center justify-between">
                <span className="font-medium text-orange-500 text-sm">
                  {item.stats}
                </span>
                <ArrowRight className="h-4 w-4 text-orange-500 opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
