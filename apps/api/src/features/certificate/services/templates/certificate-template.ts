import { cn } from '@/lib/utils';

type LearnifyLogoProps = {
  className?: string;
};

export const LearnifyLogo = ({ className }: LearnifyLogoProps) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      className={cn('h-8 w-8 p-1 sm:h-10 sm:w-10', className)}
    >
      <title>learnify-logo</title>
      <defs>
        <linearGradient id="learnify-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9043F6" />
          <stop offset="100%" stopColor="#7028DF" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="20" fill="url(#learnify-gradient)" />
      <text
        x="50"
        y="68"
        textAnchor="middle"
        fill="white"
        fontSize="55"
        fontWeight="bold"
        fontFamily="system-ui, sans-serif"
      >
        L
      </text>
    </svg>
  );
};
