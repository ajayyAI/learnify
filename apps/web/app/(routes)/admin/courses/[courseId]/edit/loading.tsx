import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import { Skeleton } from '@learnify/design-system/components/ui/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@learnify/design-system/components/ui/tabs';

export default function EditCourseLoading() {
  return (
    <div className="flex flex-col gap-6">
      {/* Header section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-3xl tracking-tight">Edit Course</h2>
          <div className="text-muted-foreground">
            <Skeleton className="inline-block h-4 w-64 align-middle" />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Skeleton className="h-4 w-32" />
          <Button variant="outline" disabled>
            Cancel
          </Button>
          <Button disabled>Publish Course</Button>
        </div>
      </div>

      {/* Main content card */}
      <Card>
        <CardContent className="p-6">
          <Tabs defaultValue="basic">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="details">Course Details</TabsTrigger>
              <TabsTrigger value="sections">Sections</TabsTrigger>
              <TabsTrigger value="media">Media</TabsTrigger>
              <TabsTrigger value="pricing">Pricing</TabsTrigger>
              <TabsTrigger value="instructors">Instructors</TabsTrigger>
            </TabsList>

            <div className="mt-6">
              {/* Basic Info Tab */}
              <TabsContent value="basic">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-10 w-1/2" />
                  </div>
                </div>
              </TabsContent>

              {/* Course Details Tab */}
              <TabsContent value="details">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-32 w-full" />
                  </div>
                </div>
              </TabsContent>

              {/* Sections Tab */}
              <TabsContent value="sections">
                <div className="space-y-4">
                  {[...new Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-lg" />
                  ))}
                </div>
              </TabsContent>

              {/* Media Tab */}
              <TabsContent value="media">
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-40 w-full rounded-lg" />
                  <Skeleton className="h-40 w-full rounded-lg" />
                </div>
              </TabsContent>

              {/* Pricing Tab */}
              <TabsContent value="pricing">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-10 w-1/3" />
                  </div>
                </div>
              </TabsContent>

              {/* Instructors Tab */}
              <TabsContent value="instructors">
                <div className="space-y-4">
                  {[...new Array(2)].map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-lg" />
                  ))}
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
