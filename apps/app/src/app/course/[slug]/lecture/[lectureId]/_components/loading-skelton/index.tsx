import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

const LoadingSkelton = () => {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Main Content Area - 77% width on desktop */}
      <div className="flex w-full flex-col lg:w-[77%]">
        {/* Media Player Skeleton with more accurate controls */}
        <div className="relative aspect-video w-full bg-black/80">
          <Skeleton className="absolute inset-0" />

          {/* Video Title Skeleton */}
          <div className="absolute top-4 right-4 left-4">
            <Skeleton className="h-5 w-64 rounded-md" />
          </div>

          {/* Video Controls Skeleton - More accurately represents player UI */}
          <div className="absolute right-0 bottom-0 left-0 flex flex-col">
            {/* Progress Bar */}
            <Skeleton className="h-1 w-full" />

            {/* Control Panel */}
            <div className="flex items-center justify-between p-4">
              {/* Left Controls */}
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded-full" /> {/* Play/Pause */}
                <Skeleton className="h-8 w-8 rounded-full" /> {/* Volume */}
                <Skeleton className="h-4 w-16 rounded-md" /> {/* Time */}
              </div>

              {/* Center Controls - Navigation */}
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-full" /> {/* Previous */}
                <Skeleton className="h-8 w-8 rounded-full" /> {/* Next */}
              </div>

              {/* Right Controls */}
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-16 rounded-md" /> {/* Duration */}
                <Skeleton className="h-8 w-8 rounded-full" /> {/* Settings */}
                <Skeleton className="h-8 w-8 rounded-full" /> {/* Fullscreen */}
              </div>
            </div>
          </div>
        </div>

        {/* Course Description Section Skeleton - Matches the actual structure */}
        <section className="mx-auto max-w-5xl px-4 py-6 lg:px-12">
          <div className="space-y-6">
            {/* Course Header */}
            <div className="space-y-3">
              <Skeleton className="h-7 w-3/4 rounded-lg" /> {/* Course Title */}
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />{' '}
                {/* Instructor Avatar */}
                <Skeleton className="h-5 w-40 rounded-lg" />{' '}
                {/* Instructor Name */}
              </div>
            </div>
            <Skeleton className="h-px w-full" /> {/* Separator */}
            {/* By the Numbers Section */}
            <div className="flex flex-col sm:flex-row">
              <Skeleton className="h-5 w-32 rounded-lg sm:w-1/3" />{' '}
              {/* Section Title */}
              <div className="mt-2 w-full space-y-2 sm:mt-0 sm:w-2/3">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4" /> {/* Icon */}
                  <Skeleton className="h-4 w-40 rounded-lg" /> {/* Stat */}
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4" /> {/* Icon */}
                  <Skeleton className="h-4 w-32 rounded-lg" /> {/* Stat */}
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4" /> {/* Icon */}
                  <Skeleton className="h-4 w-48 rounded-lg" /> {/* Stat */}
                </div>
              </div>
            </div>
            <Skeleton className="h-px w-full" /> {/* Separator */}
            {/* Description Section */}
            <div className="flex flex-col sm:flex-row">
              <Skeleton className="h-5 w-32 rounded-lg sm:w-1/3" />{' '}
              {/* Section Title */}
              <div className="mt-2 w-full space-y-3 sm:mt-0 sm:w-2/3">
                <Skeleton className="h-4 w-full rounded-lg" />
                <Skeleton className="h-4 w-full rounded-lg" />
                <Skeleton className="h-4 w-3/4 rounded-lg" />
              </div>
            </div>
            <Skeleton className="h-px w-full" /> {/* Separator */}
            {/* Instructors Section */}
            <div className="flex flex-col sm:flex-row">
              <Skeleton className="h-5 w-32 rounded-lg sm:w-1/3" />{' '}
              {/* Section Title */}
              <div className="mt-2 w-full sm:mt-0 sm:w-2/3">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-12 w-12 rounded-full" />{' '}
                  {/* Instructor Avatar */}
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-40 rounded-lg" />{' '}
                    {/* Instructor Name */}
                    <Skeleton className="h-4 w-full rounded-lg" />{' '}
                    {/* Bio Line 1 */}
                    <Skeleton className="h-4 w-3/4 rounded-lg" />{' '}
                    {/* Bio Line 2 */}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Sidebar Skeleton - 23% width on desktop */}
      <div className="sticky top-0 h-screen w-full overflow-y-auto border-gray-200 border-l bg-background lg:w-[23%]">
        {/* Sidebar Header */}
        <div className="border-b p-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-32 rounded-lg" /> {/* Course Content */}
            <Skeleton className="h-8 w-8 rounded-full" /> {/* Close Button */}
          </div>
        </div>

        {/* Course Progress Overview */}
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-32 rounded-lg" /> {/* Progress Text */}
            <Skeleton className="h-5 w-16 rounded-lg" /> {/* Percentage */}
          </div>
          <Skeleton className="h-2 w-full rounded-full" /> {/* Progress Bar */}
          <div className="flex justify-between text-xs">
            <Skeleton className="h-3 w-24 rounded-lg" />{' '}
            {/* Completed Lessons */}
            <Skeleton className="h-3 w-20 rounded-lg" /> {/* Total Duration */}
            <Skeleton className="h-3 w-16 rounded-lg" /> {/* Remaining */}
          </div>
        </div>

        {/* Course Chapters and Lessons */}
        <div className="space-y-1 p-1">
          {[1, 2, 3, 4].map((sectionIndex) => (
            <div key={sectionIndex} className="overflow-hidden rounded-md">
              {/* Chapter Header */}
              <div className="bg-muted/20 px-4 py-3">
                <div className="flex w-full flex-col items-start">
                  <Skeleton className="h-5 w-3/4 rounded-lg" />{' '}
                  {/* Chapter Title */}
                  <div className="mt-1 flex w-full flex-col">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-3 w-20 rounded-lg" />{' '}
                      {/* Lesson Count */}
                      <Skeleton className="h-3 w-16 rounded-lg" />{' '}
                      {/* Duration */}
                    </div>
                    <Skeleton className="mt-1 h-1 w-full rounded-full" />{' '}
                    {/* Chapter Progress */}
                  </div>
                </div>
              </div>

              {/* Lessons */}
              <div className="bg-background">
                {Array.from({ length: sectionIndex === 1 ? 4 : 3 }).map(
                  (_, lessonIndex) => (
                    <div
                      key={`${sectionIndex}-${lessonIndex}`}
                      className="flex items-center gap-3 border-gray-100 border-b px-4 py-3"
                    >
                      {/* Completion Status */}
                      <Skeleton className="h-4 w-4 rounded-full" />

                      {/* Lesson Content */}
                      <div className="flex-1">
                        <Skeleton className="h-4 w-full rounded-lg" />{' '}
                        {/* Lesson Title */}
                        <div className="mt-1 flex items-center gap-2">
                          {lessonIndex % 2 === 0 ? (
                            <>
                              {/* Video Lesson */}
                              <Skeleton className="h-3 w-6 rounded-lg" />{' '}
                              {/* Video Icon */}
                              <Skeleton className="h-3 w-12 rounded-lg" />{' '}
                              {/* Duration */}
                            </>
                          ) : (
                            <>
                              {/* Document Lesson */}
                              <Skeleton className="h-3 w-6 rounded-lg" />{' '}
                              {/* Document Icon */}
                              <Skeleton className="h-3 w-16 rounded-lg" />{' '}
                              {/* Reading Time */}
                            </>
                          )}
                          {lessonIndex % 3 === 0 && (
                            <Skeleton className="ml-2 h-3 w-14 rounded-lg" />
                          )}
                        </div>
                      </div>

                      {/* Locked Status for some lessons */}
                      {sectionIndex > 2 && lessonIndex > 0 && (
                        <Skeleton className="h-4 w-4 rounded-full" />
                      )}
                    </div>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LoadingSkelton;
