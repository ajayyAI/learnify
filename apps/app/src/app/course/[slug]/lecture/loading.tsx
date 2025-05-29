import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

const LoadingSkelton = () => {
  return (
    <div className="flex flex-1 flex-col">
      {/* Navbar */}
      <div className="flex w-full items-center justify-between bg-themeBlack px-4 py-2 sm:px-8">
        <div className="flex items-center gap-5">
          <Skeleton className="h-8 w-32 rounded-md" /> {/* Logo */}
          <Skeleton className="hidden h-5 w-40 rounded-md sm:block" />{' '}
          {/* Course Title */}
        </div>
        <div className="flex items-center gap-4">
          {/* Progress Circle */}
          <div className="flex items-center gap-0">
            <Skeleton className="h-6 w-6 rounded-full sm:h-8 sm:w-8" />
            <Skeleton className="ml-1 h-6 w-20 rounded-md" />{' '}
            {/* Progress Text */}
          </div>
          {/* User Avatar */}
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>

      <div className="relative flex flex-1 overflow-hidden">
        {/* Main Content */}
        <div className="relative flex-1 overflow-auto content-scrollbar">
          {/* Mobile Header - Only shown on mobile */}
          <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-white/10 border-b bg-background px-4 lg:hidden">
            <Skeleton className="h-9 w-9 rounded-md" /> {/* Menu button */}
            <Skeleton className="h-5 w-40 rounded-md" /> {/* Title */}
            <div className="w-9" /> {/* Spacer */}
          </div>

          {/* Media Player Container */}
          <div className="bg-background py-4">
            <div className="mx-auto max-w-6xl px-4">
              <div className="overflow-hidden rounded-xl shadow-lg">
                {/* Video Player Skeleton */}
                <div className="relative aspect-video w-full bg-black/80">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Skeleton className="h-12 w-12 rounded-full" />
                  </div>

                  {/* Video Controls Skeleton */}
                  <div className="absolute right-0 bottom-0 left-0 flex flex-col">
                    <Skeleton className="h-1 w-full" />
                    <div className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-4 w-16 rounded-md" />
                      </div>
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-8 w-8 rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Course Description */}
          <div className="mx-auto w-full max-w-6xl px-4 py-6">
            <div className="space-y-6">
              <div className="space-y-3">
                <Skeleton className="h-7 w-3/4 rounded-lg" />
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <Skeleton className="h-5 w-40 rounded-lg" />
                </div>
              </div>
              <Skeleton className="h-px w-full" />
              <div className="space-y-4">
                <Skeleton className="h-4 w-full rounded-lg" />
                <Skeleton className="h-4 w-full rounded-lg" />
                <Skeleton className="h-4 w-3/4 rounded-lg" />
              </div>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32 rounded-lg" />
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4 rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32 rounded-lg" />
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4 rounded-lg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="fixed inset-y-0 right-0 z-40 hidden h-screen w-[380px] transform overflow-hidden border-white/10 border-l bg-background transition-transform duration-300 ease-in-out lg:relative lg:block lg:translate-x-0 xl:w-[420px]">
          <div className="flex h-full flex-col">
            {/* Sidebar Header */}
            <div className="flex items-center justify-between border-white/10 border-b p-4">
              <Skeleton className="h-6 w-32 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-full" />
            </div>

            {/* Sidebar Content */}
            <div className="flex-1 overflow-y-auto">
              {Array.from({ length: 4 }).map((_, chapterIndex) => (
                <div key={chapterIndex} className="border-white/10 border-b">
                  <div className="px-4 py-3">
                    <div className="flex w-full flex-col items-start">
                      <Skeleton className="h-5 w-3/4 rounded-lg" />
                      <div className="mt-1 flex w-full items-center justify-between">
                        <Skeleton className="h-3 w-24 rounded-lg" />
                        <Skeleton className="h-3 w-16 rounded-lg" />
                      </div>
                    </div>
                  </div>
                  {chapterIndex === 0 && (
                    <div className="bg-muted/20">
                      {Array.from({ length: 3 }).map((_, lessonIndex) => (
                        <div
                          key={lessonIndex}
                          className="flex h-14 items-center px-6 py-3"
                        >
                          <div className="flex min-w-0 flex-1 flex-col">
                            <div className="flex items-center gap-2">
                              <Skeleton className="h-4 w-4 rounded-full" />
                              <Skeleton className="h-4 w-3/4 rounded-lg" />
                            </div>
                            <div className="mt-1 flex items-center gap-2">
                              <Skeleton className="h-3 w-4 rounded-md" />
                              <Skeleton className="h-3 w-16 rounded-lg" />
                            </div>
                          </div>
                          <Skeleton className="h-4 w-4 rounded-sm" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoadingSkelton;
