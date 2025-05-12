'use client';

import { useUserForm } from '@/components/forms/user/form';
import { Loader } from '@/components/global/loader';
import { RichTextEditor } from '@/components/global/rich-text-editor';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@learnify/design-system/components/ui/select';
import { Switch } from '@learnify/design-system/components/ui/switch';
import type { User } from '@learnify/types';
import { UserRole } from '@learnify/types';
import type { UserFormValues } from './schema';

type UserFormProps = {
  initialData?: User;
  onSubmit: (data: UserFormValues) => void;
  isLoading: boolean;
  submitText?: string;
};

const UserForm = ({
  initialData,
  onSubmit,
  isLoading,
  submitText = 'Save Changes',
}: UserFormProps) => {
  const form = useUserForm(initialData);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="John Doe" {...field} />
              </FormControl>
              <FormDescription>Full name (2-50 characters)</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Role</FormLabel>
              {typeof field.value === 'string' && field.value === 'ADMIN' ? (
                <div className="flex items-center space-x-2">
                  <FormControl>
                    <Input
                      value="Admin"
                      disabled
                      className="bg-muted text-muted-foreground"
                    />
                  </FormControl>
                  <span className="text-muted-foreground text-xs italic">
                    Admin role cannot be modified
                  </span>
                </div>
              ) : (
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={UserRole.STUDENT}>Student</SelectItem>
                    <SelectItem value={UserRole.INSTRUCTOR}>
                      Instructor
                    </SelectItem>
                  </SelectContent>
                </Select>
              )}
              <FormDescription>
                Note: Admin role can only be assigned by a superadmin
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                <div className="space-y-0.5">
                  <FormLabel>Active Status</FormLabel>
                  <FormDescription>
                    User can access the platform when active
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="emailVerified"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                <div className="space-y-0.5">
                  <FormLabel>Email Verified</FormLabel>
                  <FormDescription>
                    User's email has been verified
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="headline"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Headline</FormLabel>
              <FormControl>
                <Input
                  placeholder="Senior Software Engineer"
                  {...field}
                  value={field.value || ''}
                  maxLength={150}
                />
              </FormControl>
              <FormDescription>
                Short professional headline (max 150 characters)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bio</FormLabel>
              <FormControl>
                <div className="max-h-[300px] overflow-y-auto rounded-md border">
                  <RichTextEditor
                    value={field.value || ''}
                    onChange={field.onChange}
                    error={form.formState.errors.bio?.message}
                    mode="simple"
                    placeholder="Tell us about your experience and expertise..."
                  />
                </div>
              </FormControl>
              <FormDescription>
                Minimum 50 characters, maximum 5000 characters
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="w-full"
          disabled={
            isLoading || (initialData ? !form.formState.isDirty : false)
          }
        >
          <Loader loading={isLoading}>{submitText}</Loader>
        </Button>
      </form>
    </Form>
  );
};

export default UserForm;
