'use client';

import CourseEnrollmentCelebration from '@/app/course/[slug]/(courses)/_components/enrollment-celebration';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

interface PaymentCelebrationContextType {
  showCelebration: (courseTitle: string) => void;
  hideCelebration: () => void;
}

const PaymentCelebrationContext = createContext<
  PaymentCelebrationContextType | undefined
>(undefined);

interface PaymentSuccessEvent {
  detail: {
    courseTitle: string;
    courseSlug: string;
  };
}

interface PaymentCelebrationProviderProps {
  children: ReactNode;
}

export function PaymentCelebrationProvider({
  children,
}: PaymentCelebrationProviderProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');

  // Listen for payment success events
  useEffect(() => {
    const handlePaymentSuccess = (
      event: CustomEvent<PaymentSuccessEvent['detail']>
    ) => {
      if (event.detail?.courseTitle) {
        showCelebration(event.detail.courseTitle);
      }
    };

    // Add event listener
    window.addEventListener(
      'payment:success',
      handlePaymentSuccess as EventListener
    );

    // Clean up
    return () => {
      window.removeEventListener(
        'payment:success',
        handlePaymentSuccess as EventListener
      );
    };
  }, []);

  const showCelebration = useCallback((title: string) => {
    setCourseTitle(title);
    setIsVisible(true);
  }, []);

  const hideCelebration = useCallback(() => {
    setIsVisible(false);
  }, []);

  const handleStartLearning = useCallback(() => {
    hideCelebration();
    // Navigation is handled by the payment hook
  }, [hideCelebration]);

  return (
    <PaymentCelebrationContext.Provider
      value={{ showCelebration, hideCelebration }}
    >
      {children}
      {isVisible && (
        <CourseEnrollmentCelebration
          courseTitle={courseTitle}
          onClose={hideCelebration}
          onStartLearning={handleStartLearning}
        />
      )}
    </PaymentCelebrationContext.Provider>
  );
}

export function usePaymentCelebration() {
  const context = useContext(PaymentCelebrationContext);
  if (context === undefined) {
    throw new Error(
      'usePaymentCelebration must be used within a PaymentCelebrationProvider'
    );
  }
  return context;
}
