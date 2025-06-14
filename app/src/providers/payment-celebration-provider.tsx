'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

interface PaymentCelebrationContextType {
  showCelebration: (courseTitle: string, courseSlug: string) => void;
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

// Dynamically import the celebration component
const CourseEnrollmentCelebration = dynamic(
  () =>
    import('@/components/global/enrollment-completion-celebration').then(
      (mod) => mod.CourseEnrollmentCelebration
    ),
  {
    ssr: false,
    loading: () => null,
  }
);

export function PaymentCelebrationProvider({
  children,
}: PaymentCelebrationProviderProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseSlug, setCourseSlug] = useState('');
  const [showCelebrationUI, setShowCelebrationUI] = useState(false);
  const autoDismissTimerRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();

  const CELEBRATION_AUTO_DISMISS_MS = 15000;

  // Listen for payment success events
  useEffect(() => {
    const handlePaymentSuccess = (
      event: CustomEvent<PaymentSuccessEvent['detail']>
    ) => {
      if (event.detail?.courseTitle && event.detail?.courseSlug) {
        showCelebration(event.detail.courseTitle, event.detail.courseSlug);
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

  // Clean up auto-dismiss timer on unmount
  useEffect(() => {
    return () => {
      if (autoDismissTimerRef.current) {
        clearTimeout(autoDismissTimerRef.current);
      }
    };
  }, []);

  const showCelebration = useCallback((title: string, slug: string) => {
    setCourseTitle(title);
    setCourseSlug(slug);
    setIsVisible(true);
    setShowCelebrationUI(true);

    // Auto-dismiss after timeout
    autoDismissTimerRef.current = setTimeout(() => {
      hideCelebration();
    }, CELEBRATION_AUTO_DISMISS_MS);
  }, []);

  const hideCelebration = useCallback(() => {
    setIsVisible(false);

    if (autoDismissTimerRef.current) {
      clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = null;
    }

    // Delay removing the component to allow for exit animations
    setTimeout(() => {
      setShowCelebrationUI(false);
    }, 500); // Match with CSS transition duration
  }, []);

  const handleStartLearning = useCallback(() => {
    hideCelebration();
    if (courseSlug) {
      // Use router.push for client-side navigation
      router.push(`/course/${courseSlug}/lecture`);
    }
  }, [hideCelebration, courseSlug, router]);

  const handleExploreCourses = useCallback(() => {
    hideCelebration();
    // Use router.push for client-side navigation
    router.push('/courses');
  }, [hideCelebration, router]);

  return (
    <PaymentCelebrationContext.Provider
      value={{ showCelebration, hideCelebration }}
    >
      {children}
      {showCelebrationUI && (
        <CourseEnrollmentCelebration
          courseTitle={courseTitle}
          onClose={hideCelebration}
          onStartLearning={handleStartLearning}
          onSecondaryButtonClick={handleExploreCourses}
          show={isVisible}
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
