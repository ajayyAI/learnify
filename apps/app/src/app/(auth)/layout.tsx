import BackdropGradient from '@/components/global/backdrop-gradient';
import GlassCard from '@/components/global/glass-card';
import ProgressiveImage from '@/components/global/progressive-image';
import type * as React from 'react';

type Props = {
  children: React.ReactNode;
};

const AuthLayout = ({ children }: Props) => {
  return (
    <>
      <div className="flex h-screen w-full overflow-hidden">
        <div className="relative hidden h-full w-1/2 p-8 md:block">
          <ProgressiveImage
            src="/signin-tree.jpg"
            alt="Learnify"
            fillContainer
            priority
            quality={90}
            sizes="(min-width: 768px) 50vw, 100vw"
            containerClassName="rounded-xl  overflow-hidden shadow-md"
          />
        </div>

        <div className="relative flex h-full w-full items-center justify-center p-3 md:w-1/2">
          <div className="flex w-full flex-col items-center py-24">
            <BackdropGradient
              className="md:-top-20 -top-50 h-4/6 w-10/12 opacity-40 sm:h-3/6 sm:w-8/12"
              container="flex flex-col items-center"
            >
              <GlassCard className="w-full xs:w-full max-w-md p-5 sm:p-10">
                {children}
              </GlassCard>
            </BackdropGradient>
          </div>
        </div>
      </div>
    </>
  );
};

export default AuthLayout;
