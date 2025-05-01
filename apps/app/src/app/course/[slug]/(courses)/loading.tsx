import BackdropGradient from '@/components/global/backdrop-gradient';
import Navbar from '@/components/global/navbar';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

const Loading = () => {
  return (
    <>
      <BackdropGradient
        container="fixed top-0 left-0 -z-10"
        className="h-[420px] w-[420px] opacity-30"
      />
      <Navbar showMenu={false} />
      <div className="relative min-h-[400px]">
        <div className="container mx-auto px-4">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-8 py-12 lg:flex-row">
            {/* Main Content Column */}
            <div className="flex flex-1 flex-col gap-8">
              {/* Hero Section Skeleton */}
              <div className="flex-1">
                <div className="mb-8 space-y-6 lg:hidden">
                  <Skeleton className="aspect-video h-[200px] w-full rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-24 rounded-full" />
                    <Skeleton className="h-8 w-3/4 rounded-md" />
                    <Skeleton className="h-6 w-2/3 rounded-md" />
                  </div>
                </div>
                <div className="hidden lg:block">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="my-4 h-10 w-3/4 rounded-md" />
                  <Skeleton className="mb-6 h-6 w-2/3 rounded-md" />
                  <div className="space-y-4">
                    <Skeleton className="h-5 w-1/2 rounded-md" />
                    <div className="flex flex-wrap items-center gap-6">
                      <Skeleton className="h-5 w-32 rounded-md" />
                      <Skeleton className="h-5 w-24 rounded-md" />
                      <Skeleton className="h-5 w-28 rounded-md" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Stats Section Skeleton */}
              <Skeleton className="h-24 w-full rounded-lg" />

              {/* What You'll Learn Skeleton */}
              <div className="space-y-4">
                <Skeleton className="h-8 w-48 rounded-md" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {new Array(4).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full rounded-md" />
                  ))}
                </div>
              </div>

              {/* Course Content Skeleton */}
              <div className="space-y-4">
                <Skeleton className="h-8 w-48 rounded-md" />
                <div className="space-y-2">
                  {new Array(3).fill(0).map((_, i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-10 w-full rounded-md" />
                      <div className="ml-4 space-y-2">
                        {new Array(3).fill(0).map((_, j) => (
                          <Skeleton key={j} className="h-8 w-full rounded-md" />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Requirements Skeleton */}
              <div className="space-y-4">
                <Skeleton className="h-8 w-48 rounded-md" />
                <div className="space-y-2">
                  {new Array(3).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-6 w-full rounded-md" />
                  ))}
                </div>
              </div>

              {/* Description Skeleton */}
              <div className="space-y-4">
                <Skeleton className="h-8 w-48 rounded-md" />
                <div className="space-y-2">
                  {new Array(4).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-4 w-full rounded-md" />
                  ))}
                </div>
              </div>

              {/* Instructors Skeleton */}
              <div className="space-y-4">
                <Skeleton className="h-8 w-48 rounded-md" />
                {new Array(2).fill(0).map((_, i) => (
                  <div key={i} className="mt-4 space-y-2 rounded-lg">
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-16 w-16 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-6 w-32 rounded-md" />
                        <Skeleton className="h-4 w-48 rounded-md" />
                      </div>
                    </div>
                    <Skeleton className="h-16 w-full rounded-md" />
                  </div>
                ))}
              </div>
            </div>

            {/* Sidebar Skeleton */}
            <div className="hidden lg:block lg:w-[330px]">
              <div className="sticky top-14 w-full overflow-hidden rounded-xl border bg-black/30">
                <Skeleton className="aspect-video w-full" />
                <div className="space-y-6 p-6">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-8 w-24 rounded-md" />
                    <Skeleton className="h-6 w-16 rounded-md" />
                    <Skeleton className="h-6 w-12 rounded-full" />
                  </div>
                  <Skeleton className="h-12 w-full rounded-md" />
                  <div className="flex flex-row items-center justify-center gap-2">
                    <Skeleton className="h-10 w-full rounded-md" />
                    <Skeleton className="h-10 w-20 rounded-md" />
                  </div>
                  <Skeleton className="h-1 w-full rounded-full" />
                  <div className="space-y-3">
                    <Skeleton className="h-6 w-48 rounded-md" />
                    {new Array(5).fill(0).map((_, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton className="h-4 w-4 rounded-full" />
                        <Skeleton className="h-4 w-full rounded-md" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Loading;
