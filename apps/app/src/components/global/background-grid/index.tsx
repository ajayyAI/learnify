import { cn } from '@learnify/design-system/lib/utils';

type Props = {
  className?: string;
};

const GridBackground = ({ className }: Props) => {
  return (
    <div
      className={cn(
        '-z-10 absolute inset-0 h-full w-full bg-[linear-gradient(to_right,#73737320_1px,transparent_1px),linear-gradient(to_bottom,#73737320_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_80%,transparent_100%)]',
        className
      )}
    />
  );
};

export default GridBackground;
