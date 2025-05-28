import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

const Loading = () => {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <div className="mx-auto w-full max-w-[1920px]">
        {/* Mobile Header */}
        <div className="sticky top-0 z-50 flex h-14 items-center justify-between border-white/10 border-b bg-background px-4 lg:hidden">
          <Skeleton className="h-9 w-9 rounded-md" />
          <Skeleton className="h-5 w-40 rounded-md" />
          <div className="w-9" />
        </div>

        {/* Main Content */}
        <div className="flex flex-1 flex-col items-center justify-center p-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <Skeleton className="mt-4 h-6 w-48 rounded-lg" />
          <Skeleton className="mt-2 h-4 w-64 rounded-lg" />
        </div>
      </div>
    </div>
  );
};

export default Loading;
