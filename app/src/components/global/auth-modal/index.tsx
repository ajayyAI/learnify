'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useSession } from '@/lib/auth/auth-client';
import { ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import SignInForm from '../../forms/sign-in';
import SignUpForm from '../../forms/sign-up';
import { GoogleAuthButton } from '../google-oauth-button';

export interface AuthModalProps {
  /**
   * Whether the modal is open
   */
  open: boolean;

  /**
   * Callback when the modal open state changes
   */
  onOpenChange: (open: boolean) => void;

  /**
   * Optional title for the modal
   * @default "Sign in to continue"
   */
  title?: string;

  /**
   * Optional description for the modal
   * @default "You need to be signed in to access this feature"
   */
  description?: string;

  /**
   * Optional callback when the user successfully signs in
   */
  onSuccess?: () => void;

  /**
   * Optional redirect URL after successful sign in
   */
  redirectUrl?: string;

  /**
   * Optional custom trigger element
   */
  trigger?: ReactNode;
}

/**
 * Authentication modal component that can be used throughout the application
 * to prompt users to sign in when they try to access authenticated features
 */
export const AuthModal = ({
  open,
  onOpenChange,
  title = 'Sign in to continue',
  description = 'You need to be signed in to access this feature',
  onSuccess,
  redirectUrl,
  trigger,
}: AuthModalProps) => {
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const router = useRouter();
  const { data: session } = useSession();

  // Check if user is authenticated and call onSuccess if needed
  useEffect(() => {
    if (session?.user && open) {
      onOpenChange(false);
      if (onSuccess) {
        onSuccess();
      } else if (redirectUrl) {
        router.push(redirectUrl);
      }
    }
  }, [session, open, onOpenChange, onSuccess, redirectUrl, router]);

  // Handle successful authentication
  const handleAuthSuccess = () => {
    // Close the modal
    onOpenChange(false);

    // Call the onSuccess callback if provided
    if (onSuccess) {
      onSuccess();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && trigger}
      <DialogContent className="p-6 sm:max-w-md md:max-w-lg">
        {/* Background gradient */}
        <div className="absolute inset-0 overflow-hidden rounded-lg">
          <div
            className="-translate-x-1/2 absolute top-0 left-1/2 h-[500px] w-[900px] opacity-70"
            aria-hidden="true"
          />
        </div>

        {/* Header */}
        <DialogHeader className="relative z-10">
          <DialogTitle className="font-bold text-2xl">
            {isSignUp ? 'Create an account' : title}
          </DialogTitle>
          <DialogDescription>
            {isSignUp ? 'Sign up to get started with Learnify' : description}
          </DialogDescription>
        </DialogHeader>

        {/* Content */}
        <div className="relative z-10 space-y-6">
          {/* Form */}
          <div className="rounded-lg border-gray-800 backdrop-blur-sm">
            {isSignUp ? (
              <SignUpForm
                onSuccess={handleAuthSuccess}
                callbackURL={redirectUrl}
                shouldRedirect={false}
              />
            ) : (
              <SignInForm
                onSuccess={handleAuthSuccess}
                callbackURL={redirectUrl}
                shouldRedirect={false}
              />
            )}
          </div>

          {/* Social login */}
          <div className="space-y-4">
            <div className="relative flex items-center">
              <Separator className="flex-1 bg-gray-800" />
              <span className="px-2 text-muted-foreground text-xs">
                OR CONTINUE WITH
              </span>
              <Separator className="flex-1 bg-gray-800" />
            </div>
            <GoogleAuthButton callbackURL={redirectUrl} />
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="relative z-10 mt-6 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
          <p className="text-center text-muted-foreground text-sm">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}
          </p>
          <Button
            variant="outline"
            onClick={() => setIsSignUp(!isSignUp)}
            className="flex items-center gap-1"
          >
            {isSignUp ? 'Sign In' : 'Sign Up'}{' '}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AuthModal;
