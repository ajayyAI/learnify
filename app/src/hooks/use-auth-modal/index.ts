'use client';

import { useSession } from '@/lib/auth/auth-client';
import { useCallback, useState } from 'react';

/**
 * Interface for the return value of the useAuthModal hook
 */
interface UseAuthModalReturn {
  /**
   * Whether the auth modal is currently open
   */
  isOpen: boolean;

  /**
   * Function to open the auth modal
   */
  openAuthModal: () => void;

  /**
   * Function to close the auth modal
   */
  closeAuthModal: () => void;

  /**
   * Function to toggle the auth modal
   */
  toggleAuthModal: () => void;

  /**
   * Function to check if user is authenticated and open modal if not
   * @returns boolean indicating if the user is authenticated
   */
  requireAuth: () => boolean;

  /**
   * Function to handle the open state change
   */
  handleOpenChange: (open: boolean) => void;

  /**
   * Whether the user is authenticated
   */
  isAuthenticated: boolean;
}

/**
 * Hook to manage authentication modal state
 *
 * This hook provides functions to open, close, and toggle the auth modal,
 * as well as a function to check if the user is authenticated and open
 * the modal if not.
 *
 * @example
 * ```tsx
 * const { isOpen, openAuthModal, closeAuthModal, requireAuth, handleOpenChange } = useAuthModal();
 *
 * // In a component that requires authentication
 * const handleProtectedAction = () => {
 *   if (requireAuth()) {
 *     // User is authenticated, perform the action
 *     performAction();
 *   }
 *   // If not authenticated, the modal will be shown automatically
 * };
 *
 * // In your component JSX
 * return (
 *   <>
 *     <Button onClick={handleProtectedAction}>Perform Action</Button>
 *     <AuthModal
 *       open={isOpen}
 *       onOpenChange={handleOpenChange}
 *       onSuccess={performAction}
 *     />
 *   </>
 * );
 * ```
 */
export const useAuthModal = (): UseAuthModalReturn => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;

  const openAuthModal = useCallback((): void => {
    setIsOpen(true);
  }, []);

  const closeAuthModal = useCallback((): void => {
    setIsOpen(false);
  }, []);

  const toggleAuthModal = useCallback((): void => {
    setIsOpen((prev) => !prev);
  }, []);

  const handleOpenChange = useCallback((open: boolean): void => {
    setIsOpen(open);
  }, []);

  /**
   * Check if user is authenticated and open modal if not
   * @returns boolean indicating if the user is authenticated
   */
  const requireAuth = useCallback((): boolean => {
    if (!isAuthenticated) {
      openAuthModal();
      return false;
    }
    return true;
  }, [isAuthenticated, openAuthModal]);

  return {
    isOpen,
    openAuthModal,
    closeAuthModal,
    toggleAuthModal,
    requireAuth,
    handleOpenChange,
    isAuthenticated,
  };
};

export default useAuthModal;
