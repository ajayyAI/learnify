'use client';

import { SessionExpiredModal } from '@/components/global/auth-modal/session-expired-modal';
import { setSessionExpiryHandler } from '@/lib/api/api-client';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

interface SessionExpiryContextType {
  triggerSessionExpiry: () => void;
  isSessionExpired: boolean;
}

const SessionExpiryContext = createContext<
  SessionExpiryContextType | undefined
>(undefined);

interface SessionExpiryProviderProps {
  children: ReactNode;
}

export function SessionExpiryProvider({
  children,
}: SessionExpiryProviderProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const triggerSessionExpiry = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  useEffect(() => {
    setSessionExpiryHandler(triggerSessionExpiry);
    return () =>
      setSessionExpiryHandler(() => {
        // Cleanup: reset session expiry handler
      });
  }, [triggerSessionExpiry]);

  const handleModalClose = (open: boolean) => {
    if (!open) return;
    setIsModalOpen(open);
  };

  return (
    <SessionExpiryContext.Provider
      value={{ triggerSessionExpiry, isSessionExpired: isModalOpen }}
    >
      {children}
      <SessionExpiredModal open={isModalOpen} onOpenChange={handleModalClose} />
    </SessionExpiryContext.Provider>
  );
}

export function useSessionExpiry(): SessionExpiryContextType {
  const context = useContext(SessionExpiryContext);
  if (!context) {
    throw new Error(
      'useSessionExpiry must be used within a SessionExpiryProvider'
    );
  }
  return context;
}
