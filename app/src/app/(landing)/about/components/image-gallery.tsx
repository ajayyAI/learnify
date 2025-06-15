import ProgressiveImage from '@/components/global/progressive-image';
import { Lightbulb } from 'lucide-react';

interface ImageGalleryProps {
  mainImage: {
    src: string;
    alt: string;
  };
  secondaryContent?: {
    title: string;
    description: string;
    icon?: string;
  };
  breakout: {
    src: string;
    alt: string;
    title: string;
    description: string;
    buttonText: string;
    buttonUrl: string;
  };
}

export const ImageGallery = ({
  mainImage,
  secondaryContent,
  breakout,
}: ImageGalleryProps) => {
  return (
    <div className="grid gap-7 lg:grid-cols-3">
      <div className="relative h-full min-h-[300px] w-full lg:col-span-2">
        <ProgressiveImage
          src={mainImage.src}
          alt={mainImage.alt}
          fillContainer
          priority
          quality={90}
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="rounded-xl object-cover"
          containerClassName="h-full w-full"
        />
      </div>
      <div className="flex h-full flex-col gap-6 md:flex-row lg:flex-col">
        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm transition-all hover:from-primary/10 hover:to-muted/40 md:w-1/2 lg:w-full">
          <div className="relative z-10 flex h-full flex-col gap-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ProgressiveImage
                src={breakout.src}
                alt={breakout.alt}
                width={24}
                height={24}
                quality={80}
                className="h-6 w-6 object-contain"
              />
            </div>
            <div className="space-y-3">
              <h3 className="font-semibold text-xl">{breakout.title}</h3>
              <p className="text-muted-foreground">{breakout.description}</p>
            </div>
            <a
              href={breakout.buttonUrl}
              className="mt-auto inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground text-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:w-auto"
            >
              {breakout.buttonText}
            </a>
          </div>
          {/* Decorative elements */}
          <div className="-right-16 -top-16 absolute h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
          <div className="-bottom-12 -left-12 absolute h-36 w-36 rounded-full bg-primary/5 blur-3xl transition-all duration-500 group-hover:scale-110" />
        </div>

        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm transition-all hover:from-primary/10 hover:to-muted/40 md:w-1/2 lg:w-full">
          <div className="relative z-10 flex h-full flex-col gap-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Lightbulb className="h-6 w-6" />
            </div>
            <div className="space-y-3">
              <h3 className="font-semibold text-xl">
                {secondaryContent?.title || 'Our Expertise'}
              </h3>
              <p className="text-muted-foreground">
                {secondaryContent?.description ||
                  'Learnify brings together industry experts and passionate educators to deliver high-quality learning experiences.'}
              </p>
            </div>
          </div>
          {/* Decorative elements */}
          <div className="-right-16 -top-16 absolute h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
          <div className="-bottom-12 -left-12 absolute h-36 w-36 rounded-full bg-primary/5 blur-3xl transition-all duration-500 group-hover:scale-110" />
          <div className="-right-8 -translate-y-1/2 absolute top-1/2 h-24 w-24 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
        </div>
      </div>
    </div>
  );
};
