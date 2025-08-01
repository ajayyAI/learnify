import ProfileEditForm from '@/components/forms/profile';
import BackdropGradient from '@/components/global/backdrop-gradient';
import { PageHeader } from '@/components/global/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { PROFILE_KEYS } from '@/constants/queries';
import { getProfileDetails } from '@/services';
import { getQueryClient } from '@/utils/get-query-client';
import { HydrationBoundary, dehydrate } from '@tanstack/react-query';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function ProfilePage() {
  const hdr = await headers();
  const cookie = hdr.get('cookie');
  if (!cookie) redirect('/sign-in');

  const response = await getProfileDetails({ cookie });
  if (!response.success || !response.data) redirect('/sign-in');

  const queryClient = getQueryClient();
  queryClient.setQueryData(PROFILE_KEYS.detail(), response.data);
  const dehydratedState = dehydrate(queryClient);

  return (
    <>
      <BackdropGradient
        container="fixed inset-0 overflow-hidden -z-10"
        className="mt-10 ml-10 h-[420px] w-[420px] opacity-30"
      />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader title="Account" />
        <Tabs defaultValue="profile" className="space-y-8">
          <TabsList>
            <TabsTrigger value="profile">Profile Details</TabsTrigger>
            <TabsTrigger value="delete">Delete Account</TabsTrigger>
          </TabsList>
          <TabsContent value="profile">
            <HydrationBoundary state={dehydratedState}>
              <ProfileEditForm />
            </HydrationBoundary>
          </TabsContent>
          <TabsContent value="delete">
            <Card className="max-w-3xl">
              <CardHeader>
                <CardTitle>Delete Account</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm">
                  Once you delete your account, there is no going back. Please
                  be certain.
                </p>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="destructive" disabled>
                      Delete Account
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Coming soon</p>
                  </TooltipContent>
                </Tooltip>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
