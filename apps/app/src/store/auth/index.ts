import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type VerificationState = {
  email: string | null;
  expiresAt: number | null;
  lastResendAt: number | null;
  resendCount: number;
};

type AuthVerificationState = {
  verification: VerificationState;
  initVerification: (email: string) => void;
  recordResendAttempt: () => void;
  clearVerification: () => void;
  canResendEmail: () => {
    canResend: boolean;
    reason?: string;
    timeRemaining?: number;
  };
  isVerificationActive: () => boolean;
};

const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_RESEND_ATTEMPTS = 5;
const VERIFICATION_EXPIRY_MS = 60 * 60 * 1000;

export const useAuthStore = create<AuthVerificationState>()(
  persist(
    (set, get) => ({
      verification: {
        email: null,
        expiresAt: null,
        lastResendAt: null,
        resendCount: 0,
      },

      initVerification: (email) => {
        const now = Date.now();
        set({
          verification: {
            email,
            expiresAt: now + VERIFICATION_EXPIRY_MS,
            lastResendAt: now,
            resendCount: 0,
          },
        });
      },

      recordResendAttempt: () => {
        const { verification } = get();
        set({
          verification: {
            ...verification,
            lastResendAt: Date.now(),
            resendCount: verification.resendCount + 1,
          },
        });
      },

      clearVerification: () => {
        set({
          verification: {
            email: null,
            expiresAt: null,
            lastResendAt: null,
            resendCount: 0,
          },
        });
      },

      canResendEmail: () => {
        const { verification } = get();
        const now = Date.now();

        if (
          !verification.email ||
          !verification.expiresAt ||
          verification.expiresAt < now
        ) {
          return {
            canResend: false,
            reason: 'Verification expired or not initialized',
          };
        }

        if (verification.resendCount >= MAX_RESEND_ATTEMPTS) {
          return {
            canResend: false,
            reason: 'Maximum resend attempts reached',
          };
        }

        if (
          verification.lastResendAt &&
          now - verification.lastResendAt < RESEND_COOLDOWN_MS
        ) {
          const timeRemaining = Math.ceil(
            (verification.lastResendAt + RESEND_COOLDOWN_MS - now) / 1000
          );
          return {
            canResend: false,
            reason: 'Cooldown period active',
            timeRemaining,
          };
        }

        return { canResend: true };
      },

      isVerificationActive: () => {
        const { verification } = get();
        const now = Date.now();
        return !!(
          verification.email &&
          verification.expiresAt &&
          verification.expiresAt > now
        );
      },
    }),
    {
      name: 'auth-verification',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ verification: state.verification }),
    }
  )
);
