import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

const LoadingSkelton = () => {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background lg:flex-row">
      <div className="mx-auto w-full max-w-[1920px]">
        {/* Mobile Header */}
        <div className="sticky top-0 z-50 flex h-14 items-center justify-between border-white/10 border-b bg-background px-4 lg:hidden">
          <Skeleton className="h-9 w-9 rounded-md" /> {/* Menu button */}
          <Skeleton className="h-5 w-40 rounded-md" /> {/* Title */}
          <div className="w-9" /> {/* Spacer */}
        </div>

        {/* Main Content */}
        <div className="flex flex-1 flex-col">
          {/* Media Player Container - Centered with border radius */}
          <div className="bg-background py-4">
            <div className="mx-auto max-w-6xl px-4">
              <div className="overflow-hidden rounded-xl shadow-lg">
                {/* Video Player Skeleton */}
                <div className="relative aspect-video w-full bg-black/80">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Skeleton className="h-12 w-12 rounded-full" />{' '}
                    {/* Loading spinner */}
                  </div>

                  {/* Video Controls Skeleton */}
                  <div className="absolute right-0 bottom-0 left-0 flex flex-col">
                    {/* Progress Bar */}
                    <Skeleton className="h-1 w-full" />

                    {/* Control Panel */}
                    <div className="flex items-center justify-between p-4">
                      {/* Left Controls */}
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />{' '}
                        {/* Play/Pause */}
                        <Skeleton className="h-4 w-16 rounded-md" />{' '}
                        {/* Time */}
                      </div>

                      {/* Right Controls */}
                      <div className="flex items-center gap-2">
                        <Skeleton className="h-8 w-8 rounded-full" />{' '}
                        {/* Settings */}
                        <Skeleton className="h-8 w-8 rounded-full" />{' '}
                        {/* Fullscreen */}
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
              {/* Course Header */}
              <div className="space-y-3">
                <Skeleton className="h-7 w-3/4 rounded-lg" />{' '}
                {/* Course Title */}
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />{' '}
                  {/* Instructor Avatar */}
                  <Skeleton className="h-5 w-40 rounded-lg" />{' '}
                  {/* Instructor Name */}
                </div>
              </div>
              <Skeleton className="h-px w-full" /> {/* Separator */}
              {/* Description Paragraphs */}
              <div className="space-y-4">
                <Skeleton className="h-4 w-full rounded-lg" />
                <Skeleton className="h-4 w-full rounded-lg" />
                <Skeleton className="h-4 w-3/4 rounded-lg" />
              </div>
              {/* Content Details */}
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32 rounded-lg" />{' '}
                  {/* Section Title */}
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4 rounded-lg" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32 rounded-lg" />{' '}
                  {/* Section Title */}
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4 rounded-lg" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="fixed inset-y-0 right-0 z-40 hidden h-full w-[380px] border-white/10 border-t border-l bg-background lg:relative lg:block xl:w-[420px]">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between border-white/10 border-b p-4">
            <Skeleton className="h-6 w-32 rounded-lg" /> {/* Course Content */}
            <Skeleton className="h-8 w-8 rounded-full" /> {/* Close Button */}
          </div>

          {/* Sidebar Content */}
          <div className="flex-1 overflow-y-auto">
            {/* Chapters */}
            {Array.from({ length: 4 }).map((_, chapterIndex) => (
              <div key={chapterIndex} className="border-white/10 border-b">
                {/* Chapter Header */}
                <div className="px-4 py-3">
                  <div className="flex w-full flex-col items-start">
                    <Skeleton className="h-5 w-3/4 rounded-lg" />{' '}
                    {/* Chapter Title */}
                    <div className="mt-1 flex w-full items-center justify-between">
                      <Skeleton className="h-3 w-24 rounded-lg" />{' '}
                      {/* Lesson Count */}
                      <Skeleton className="h-3 w-16 rounded-lg" />{' '}
                      {/* Duration */}
                    </div>
                  </div>
                </div>

                {/* Chapter Content - Only show for first chapter */}
                {chapterIndex === 0 && (
                  <div className="bg-muted/20">
                    {/* Lessons */}
                    {Array.from({ length: 3 }).map((_, lessonIndex) => (
                      <div
                        key={lessonIndex}
                        className="flex h-14 items-center px-6 py-3"
                      >
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-4 w-4 rounded-full" />{' '}
                            {/* Lesson Number */}
                            <Skeleton className="h-4 w-3/4 rounded-lg" />{' '}
                            {/* Lesson Title */}
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <Skeleton className="h-3 w-4 rounded-md" />{' '}
                            {/* Content Type Icon */}
                            <Skeleton className="h-3 w-16 rounded-lg" />{' '}
                            {/* Duration */}
                          </div>
                        </div>
                        <Skeleton className="h-4 w-4 rounded-sm" />{' '}
                        {/* Checkbox */}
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
  );
};

export default LoadingSkelton;
