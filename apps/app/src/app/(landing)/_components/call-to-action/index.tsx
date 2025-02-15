import GradientText from '@/components/global/gradient-text';
import { BadgePlus } from '@/icons';
import { Button } from '@learnify/design-system/components/ui/button';
import Link from 'next/link';

const CallToAction = () => {
  return (
    <div className="flex flex-col items-start gap-y-5 md:items-center md:gap-y-0">
      <GradientText
        className="font-semibold text-[35px] leading-tight md:text-[40px] lg:text-[55px] xl:text-[70px] 2xl:text-[80px]"
        element="H1"
      >
        Elevate Your <br className="md:hidden" /> Skills
      </GradientText>
      <p className="text-left text-muted-foreground text-sm md:text-center">
        Discover a curated selection of expert-led courses designed
        <br className="md:hidden" />
        &nbsp;to help you master new skills, <br className="hidden md:block" />
        boost your career,
        <br className="md:hidden" />
        &nbsp;and achieve your goals.
      </p>
      <div className="flex w-full flex-col gap-5 md:mt-5 md:flex-row md:justify-center">
        <Link href="/sign-in">
          <Button className="flex w-full gap-2 rounded-xl text-base">
            <BadgePlus /> Get Started
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default CallToAction;
