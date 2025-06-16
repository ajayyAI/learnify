'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useContactForm } from '@/hooks/support';
import { MailIcon, MessageIcon, UserIcon } from '@/icons/contact-icons';
import { PUBLIC } from '@/lib/env/client';
import { ErrorMessage } from '@hookform/error-message';
import { zodResolver } from '@hookform/resolvers/zod';
import { Turnstile } from '@marsidev/react-turnstile';
import type { FC } from 'react';
import { useCallback, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

// Contact form validation schema
const contactFormSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long'),
  email: z.string().email('Please enter a valid email address'),
  message: z
    .string()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message is too long'),
  token: z.string({
    required_error: 'Please complete the security check',
  }),
});

type ContactFormValues = z.infer<typeof contactFormSchema>;

const ContactForm: FC = () => {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: '',
      email: '',
      message: '',
      token: '',
    },
  });

  // Reference to track Turnstile status
  const turnstileStatus = useRef<'success' | 'error' | 'expired' | null>(null);

  const { submitContact, isSubmittingContact } = useContactForm({
    onSuccess: () => {
      reset();
    },
  });

  const onSubmit = useCallback(
    (data: ContactFormValues) => {
      submitContact(data);
    },
    [submitContact]
  );

  return (
    <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm transition-all hover:from-primary/10 hover:to-muted/40 md:p-8">
      <div className="relative z-10">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MessageIcon className="h-5 w-5" />
          </div>
          <h2 className="font-semibold text-2xl">Send us a message</h2>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="name" className="text-muted-foreground">
              Full name
            </Label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <UserIcon className="h-4 w-4 text-muted-foreground" />
              </div>
              <Input
                id="name"
                placeholder="John Doe"
                className="border border-muted-foreground/20 bg-background/80 pl-10"
                {...register('name')}
              />
            </div>
            <ErrorMessage
              errors={errors}
              name="name"
              render={({ message }) => (
                <p className="mt-1 text-destructive text-sm">{message}</p>
              )}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-muted-foreground">
              Email
            </Label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <MailIcon className="h-4 w-4 text-muted-foreground" />
              </div>
              <Input
                id="email"
                placeholder="john.doe@example.com"
                type="email"
                className="border border-muted-foreground/20 bg-background/80 pl-10"
                {...register('email')}
              />
            </div>
            <ErrorMessage
              errors={errors}
              name="email"
              render={({ message }) => (
                <p className="mt-1 text-destructive text-sm">{message}</p>
              )}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message" className="text-muted-foreground">
              Message
            </Label>
            <Textarea
              className="min-h-[150px] resize-none border border-muted-foreground/20 bg-background/80"
              id="message"
              placeholder="Please provide as much detail as possible..."
              {...register('message')}
            />
            <ErrorMessage
              errors={errors}
              name="message"
              render={({ message }) => (
                <p className="mt-1 text-destructive text-sm">{message}</p>
              )}
            />
          </div>

          <div className="mb-4">
            <Turnstile
              siteKey={
                PUBLIC.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||
                '1x00000000000000000000AA'
              }
              onSuccess={(token) => {
                setValue('token', token);
                turnstileStatus.current = 'success';
              }}
              onError={() => {
                turnstileStatus.current = 'error';
              }}
              onExpire={() => {
                turnstileStatus.current = 'expired';
                setValue('token', '');
              }}
              options={{
                refreshExpired: 'auto',
              }}
              className="flex justify-center"
            />
            <ErrorMessage
              errors={errors}
              name="token"
              render={({ message }) => (
                <p className="mt-1 text-center text-destructive text-sm">
                  {message}
                </p>
              )}
            />
          </div>

          <Button
            className="w-full"
            type="submit"
            disabled={isSubmittingContact}
          >
            {isSubmittingContact ? 'Sending...' : 'Send Message'}
          </Button>
        </form>
      </div>
      <div className="-right-16 -top-16 absolute h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
      <div className="-bottom-12 -left-12 absolute h-36 w-36 rounded-full bg-primary/5 blur-3xl transition-all duration-500 group-hover:scale-110" />
    </div>
  );
};

export default ContactForm;
