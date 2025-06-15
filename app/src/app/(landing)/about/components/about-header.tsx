import GradientText from '@/components/global/gradient-text';
import { Sparkles } from 'lucide-react';

interface AboutHeaderProps {
  title: string;
  description: string;
}

export const AboutHeader = ({
  title = 'About Learnify',
  description,
}: AboutHeaderProps) => {
  return (
    <div className="group relative mb-20 overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm md:p-12">
      <div className="relative z-10">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 font-medium text-primary text-sm">
          <Sparkles className="h-4 w-4" />
          <span>The Future of Learning</span>
        </div>
        <h1 className="mb-6 font-semibold text-4xl tracking-tight md:text-5xl lg:text-6xl">
          <GradientText>{title}</GradientText>
        </h1>
        <p className="max-w-3xl text-lg text-muted-foreground leading-relaxed md:text-xl">
          {description}
        </p>
      </div>

      {/* Decorative elements */}
      <div className="-right-20 -top-20 absolute h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="-bottom-20 -left-20 absolute h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
      <div className="-translate-y-1/2 absolute top-1/2 right-0 h-32 w-32 translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
    </div>
  );
};
