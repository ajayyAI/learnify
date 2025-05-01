import BackdropGradient from '@/components/global/backdrop-gradient';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

const Loading = () => (
  <>
    <BackdropGradient
      container="fixed inset-0 overflow-hidden -z-10"
      className="mt-10 ml-10 h-[420px] w-[420px] opacity-30"
    />
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Static header during loading */}
      <h1 className="pb-5 font-bold text-2xl sm:text-4xl">
        Explore Our Courses
      </h1>
      <div className="grid gap-5 py-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="space-y-3">
            <Skeleton className="aspect-video w-full" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-12" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </>
);

export default Loading;
