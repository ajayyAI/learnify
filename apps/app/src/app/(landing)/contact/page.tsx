import BackdropGradient from '@/components/global/backdrop-gradient';
import GradientText from '@/components/global/gradient-text';

const Page = () => {
  return (
    <div className="mt-36 flex flex-col items-center px-10">
      <GradientText
        className="font-semibold text-[90px] leading-none"
        element="H2"
      >
        Contact
      </GradientText>

      <BackdropGradient
        className="h-3/6 w-4/12 md:w-5/12 xl:h-2/6 xl:w-3/12"
        container="items-center"
      >
        <div className="min-h-96 text-2xl text-muted-foreground md:text-3xl xl:text-4xl">
          learnify
        </div>
      </BackdropGradient>
    </div>
  );
};

export default Page;
