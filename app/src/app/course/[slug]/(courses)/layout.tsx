import BackdropGradient from '@/components/global/backdrop-gradient';
import { Footer } from '@/components/global/footer';
import Navbar from '@/components/global/navbar';
import { PaymentCelebrationProvider } from '@/providers/payment-celebration-provider';
import type React from 'react';

export default function CourseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <BackdropGradient
        container="-z-10 fixed inset-0 overflow-hidden pointer-events-none"
        className="top-10 left-10 h-[420px] w-[420px] opacity-30"
      />
      <Navbar showMenu={false} />
      <PaymentCelebrationProvider>
        <main className="flex-1">
          <div className="min-h-[calc(100vh-4rem)]">{children}</div>
        </main>
      </PaymentCelebrationProvider>
      <Footer />
    </div>
  );
}
