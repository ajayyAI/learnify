'use client';

import AuthModal from '@/components/global/auth-modal';
import { useSession } from '@/lib/auth/auth-client';
import {
  type JSX,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useState,
} from 'react';

// Define the configuration type for the modal
export interface AuthModalConfig {
  /**
   * Title for the modal
   */
  title?: string;

  /**
   * Description for the modal
   */
  description?: string;

  /**
   * Callback when the user successfully signs in
   */
  onSuccess?: () => void;

  /**
   * URL to redirect to after successful sign in
   */
  redirectUrl?: string;
}

interface AuthModalContextType {
  /**
   * Whether the auth modal is currently open
   */
  isOpen: boolean;

  /**
   * Function to open the auth modal
   * @param config Optional configuration for the modal
   */
  openAuthModal: (config?: AuthModalConfig) => void;

  /**
   * Function to close the auth modal
   */
  closeAuthModal: () => void;

  /**
   * Function to check if user is authenticated and open modal if not
   * @param config Optional configuration for the modal
   * @returns boolean indicating if the user is authenticated
   */
  requireAuth: (config?: AuthModalConfig) => boolean;

  /**
   * Function to handle the open state change
   */
  handleOpenChange: (open: boolean) => void;

  /**
   * Whether the user is authenticated
   */
  isAuthenticated: boolean;
}

interface AuthModalProviderProps {
  /**
   * Children components
   */
  children: ReactNode;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(
  undefined
);

/**
 * Provider component for the authentication modal
 *
 * This provider makes the authentication modal and its state management
 * accessible throughout the application.
 */
export const AuthModalProvider = ({
  children,
}: AuthModalProviderProps): JSX.Element => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [modalConfig, setModalConfig] = useState<AuthModalConfig>({
    title: 'Sign in to continue',
    description: 'You need to be signed in to access this feature',
    onSuccess: undefined,
    redirectUrl: undefined,
  });

  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;

  const openAuthModal = useCallback((config?: AuthModalConfig): void => {
    if (config) {
      setModalConfig((prev) => ({ ...prev, ...config }));
    }
    setIsOpen(true);
  }, []);

  const closeAuthModal = useCallback((): void => {
    setIsOpen(false);
  }, []);

  const handleOpenChange = useCallback((open: boolean): void => {
    setIsOpen(open);
  }, []);

  const requireAuth = useCallback(
    (config?: AuthModalConfig): boolean => {
      if (!isAuthenticated) {
        openAuthModal(config);
        return false;
      }
      return true;
    },
    [isAuthenticated, openAuthModal]
  );

  const value = {
    isOpen,
    openAuthModal,
    closeAuthModal,
    requireAuth,
    handleOpenChange,
    isAuthenticated,
  };

  return (
    <AuthModalContext.Provider value={value}>
      {children}
      <AuthModal
        open={isOpen}
        onOpenChange={handleOpenChange}
        title={modalConfig.title}
        description={modalConfig.description}
        onSuccess={modalConfig.onSuccess}
        redirectUrl={modalConfig.redirectUrl}
      />
    </AuthModalContext.Provider>
  );
};

/**
 * Hook to use the authentication modal context
 *
 * @example
 * ```tsx
 * const { requireAuth } = useAuthModalContext();
 *
 * const handleProtectedAction = () => {
 *   if (requireAuth({
 *     title: 'Sign in to continue',
 *     description: 'You need to be signed in to access this feature'
 *   })) {
 *     // User is authenticated, perform the action
 *     performAction();
 *   }
 *   // If not authenticated, the modal will be shown automatically
 * };
 * ```
 */
export const useAuthModalContext = (): AuthModalContextType => {
  const context = useContext(AuthModalContext);

  if (context === undefined) {
    throw new Error(
      'useAuthModalContext must be used within an AuthModalProvider'
    );
  }

  return context;
};

export default AuthModalProvider;
