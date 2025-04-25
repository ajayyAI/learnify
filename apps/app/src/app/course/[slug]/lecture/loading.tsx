import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

const Loading = () => {
  return (
    <>
      <div className="flex min-h-screen flex-col lg:flex-row">
        <div className="flex w-full flex-col lg:w-[77%]">
          {/* Media Player Skeleton */}
          <div className="relative aspect-video w-full bg-black/80">
            <Skeleton className="absolute inset-0" />

            {/* Video Controls Skeleton */}
            <div className="absolute right-0 bottom-4 left-0 flex items-center justify-between px-4">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-2 w-48 rounded-full" />
                <Skeleton className="h-8 w-8 rounded-full" />
              </div>
              <Skeleton className="h-8 w-8 rounded-full" />
            </div>
          </div>

          {/* Course Description Section Skeleton */}
          <section className="mx-auto max-w-5xl px-4 py-4 lg:px-12">
            <div className="flex flex-col space-y-2">
              <Skeleton className="h-8 w-1/2 rounded-lg" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-6 rounded-full" />
                <Skeleton className="h-4 w-32 rounded-lg" />
              </div>
            </div>
          </section>
        </div>

        {/* Sidebar Skeleton */}
        <div className="sticky top-0 h-screen w-full overflow-y-auto border-gray-200 border-l bg-background lg:w-[23%]">
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-32 rounded-lg" />
              <Skeleton className="h-5 w-16 rounded-lg" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
            <div className="flex justify-between text-xs">
              <Skeleton className="h-3 w-24 rounded-lg" />
              <Skeleton className="h-3 w-20 rounded-lg" />
              <Skeleton className="h-3 w-16 rounded-lg" />
            </div>
          </div>

          <div className="space-y-1 p-1">
            {[1, 2, 3].map((sectionIndex) => (
              <div key={sectionIndex} className="overflow-hidden rounded-md">
                <div className="bg-muted/20 px-4 py-3">
                  <div className="flex w-full flex-col items-start">
                    <Skeleton className="h-5 w-3/4 rounded-lg" />
                    <div className="mt-1 flex w-full flex-col">
                      <div className="flex items-center justify-between">
                        <Skeleton className="h-3 w-20 rounded-lg" />
                        <Skeleton className="h-3 w-16 rounded-lg" />
                      </div>
                      <Skeleton className="mt-1 h-1 w-full rounded-full" />
                    </div>
                  </div>
                </div>

                <div className="bg-background">
                  {[1, 2, 3].map((lessonIndex) => (
                    <div
                      key={`${sectionIndex}-${lessonIndex}`}
                      className="flex items-center gap-3 border-gray-100 border-b px-4 py-3"
                    >
                      <Skeleton className="h-4 w-4 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-full rounded-lg" />
                        <div className="mt-1 flex items-center gap-2">
                          <Skeleton className="h-3 w-6 rounded-lg" />
                          <Skeleton className="h-3 w-12 rounded-lg" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

export default Loading;
