import { Skeleton } from '@learnify/design-system/components/ui/skeleton';

export function SectionSkeleton() {
  return (
    <div className="space-y-6">
      {[...new Array(3)].map((_, index) => (
        <div key={index} className="space-y-4">
          {/* Section Header Skeleton */}
          <div className="flex items-center gap-3 bg-muted/5 px-4 py-2.5">
            <div className="flex items-center gap-2">
              {/* Drag Handle Skeleton */}
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted/50">
                <Skeleton className="h-4 w-4 rounded-md" />
              </div>
              {/* Folder Icon Skeleton */}
              <div className="relative flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                <span className="-right-2 -top-2 absolute flex h-4 w-4 items-center justify-center rounded-full bg-default text-[10px]">
                  <Skeleton className="h-4 w-4 rounded-full" />
                </span>
                <Skeleton className="h-4 w-4 rounded-md" />
              </div>
            </div>
            {/* Title and Actions Skeleton */}
            <div className="flex-1 space-y-2">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            {/* Action Buttons Skeleton */}
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-8 rounded-md" />
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
          </div>
          {/* Section Content Skeleton */}
          <div className="space-y-4 px-4 py-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
