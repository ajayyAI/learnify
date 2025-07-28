'use client';

import { Loader } from '@/components/global/loader';
import { RichTextEditor } from '@/components/global/rich-text-editor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useProfile } from '@/hooks/user';
import { useSessionContext } from '@/providers/session-provider';
import type React from 'react';
import { AvatarUpload } from './avatar-upload';

const ProfileEditForm: React.FC = () => {
  const { user } = useSessionContext();
  const {
    profile,
    isLoading,
    register,
    errors,
    isDirty,
    isPending,
    bioHTML,
    setBioHTML,
    onSubmit,
    handleAvatarComplete,
  } = useProfile();

  if (isLoading) {
    return (
      <div className="flex h-64 w-full items-center justify-center">
        <Loader loading={true}>Loading profile...</Loader>
      </div>
    );
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>Profile Details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="flex flex-col space-y-10">
          <div className="flex justify-center">
            <AvatarUpload
              userName={user?.name || ''}
              currentImage={user?.image || profile?.image}
              onAvatarChange={handleAvatarComplete}
            />
          </div>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {/* Name */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="Full Name"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-red-400 text-xs">{errors.name.message}</p>
              )}
            </div>
            {/* Headline */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="headline">Headline</Label>
              <Input
                id="headline"
                type="text"
                placeholder="Headline"
                {...register('headline')}
              />
              {errors.headline && (
                <p className="text-red-400 text-xs">
                  {errors.headline.message}
                </p>
              )}
            </div>
            {/* Email */}
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={user?.email || ''} disabled />
            </div>
            {/* Bio */}
            <div className="flex flex-col gap-2 md:col-span-2">
              <Label htmlFor="bio">Bio</Label>
              <div className="[&_.rich-text-editor-content-wrapper]:max-h-64 [&_.rich-text-editor-content-wrapper]:overflow-y-auto">
                <RichTextEditor
                  id="bio"
                  value={bioHTML}
                  onChange={setBioHTML}
                  error={errors.bio?.message as string}
                />
              </div>
            </div>
            {/* Submit */}
            <div className="flex justify-end md:col-span-2">
              <Button
                type="submit"
                disabled={!isDirty || isPending}
                className="w-32"
              >
                <Loader loading={isPending}>Save</Loader>
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default ProfileEditForm;
