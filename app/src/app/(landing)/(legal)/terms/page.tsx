export const metadata = {
  title: 'Terms and Conditions | Learnify',
  description: 'Learnify Terms and Conditions for use of our LMS platform',
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground dark:bg-background dark:text-foreground">
      <section className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="mb-6 font-bold text-4xl">Terms and Conditions</h1>

        {/* 1. Introduction */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">1. Introduction</h2>
        <p className="mb-4">
          Welcome to Learnify. These Terms (“Terms”) govern your access to and
          use of our learning management platform and services. By using
          Learnify, you agree to be bound by these Terms.
        </p>

        {/* 2. Definitions */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">2. Definitions</h2>
        <p className="mb-4">
          “Platform” refers to Learnify’s website, mobile apps, and related
          services. “Courses” mean all educational content delivered via the
          Platform. “User” or “You” means any individual accessing or using the
          Platform.
        </p>

        {/* 3. User Eligibility & Account Registration */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          3. User Eligibility & Account Registration
        </h2>
        <ul className="mb-4 list-inside list-disc space-y-2">
          <li>
            You must be at least 16 years old to register; features are
            optimized for users of all ages.
          </li>
          <li>
            You agree to provide accurate, current, and complete information
            during registration.
          </li>
          <li>
            You are responsible for maintaining the confidentiality of your
            account credentials.
          </li>
        </ul>

        {/* 4. License to Use Platform */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          4. License to Use Platform
        </h2>
        <p className="mb-4">
          Subject to these Terms, Learnify grants you a limited, non-exclusive,
          non-transferable, revocable license to access and use the Platform for
          personal, non-commercial learning.
        </p>

        {/* 5. User Content */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">5. User Content</h2>
        <p className="mb-4">
          You retain ownership of any content you submit (e.g., comments,
          assignments). By submitting, you grant Learnify a worldwide,
          royalty-free license to host, store, and display such content within
          the Platform.
        </p>

        {/* 6. Course Access & Completion */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          6. Course Access & Completion
        </h2>
        <p className="mb-4">
          Upon purchase, you gain access to course materials. Course progress is
          tracked, and you may resume where you left off at any time.
        </p>

        {/* 7. Payment & Refund Policy */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          7. Payment & Refund Policy
        </h2>
        <p className="mb-4">
          All fees are in Indian Rupees (INR) and processed via Razorpay. Refund
          requests are handled per-course: you may request a refund within 7
          days of purchase if you haven’t completed over 30% of the course.
        </p>

        {/* 8. Intellectual Property Rights */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          8. Intellectual Property Rights
        </h2>
        <p className="mb-4">
          All Platform content, trademarks, logos, and software are the
          exclusive property of Learnify or its licensors. Unauthorized
          reproduction or distribution is prohibited.
        </p>

        {/* 9. Prohibited Conduct */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          9. Prohibited Conduct
        </h2>
        <ul className="mb-4 list-inside list-disc space-y-2">
          <li>
            Sharing your account credentials or accessing another user’s
            account.
          </li>
          <li>Uploading malicious code or infringing content.</li>
          <li>Attempting to reverse-engineer or bypass security measures.</li>
        </ul>

        {/* 10. Modification of Terms */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          10. Modification of Terms
        </h2>
        <p className="mb-4">
          We may update these Terms at any time. We’ll notify you of changes by
          posting the revised Terms on this page.
        </p>

        {/* 11. Disclaimer & Limitation of Liability */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          11. Disclaimer & Limitation of Liability
        </h2>
        <p className="mb-4">
          THE PLATFORM IS PROVIDED “AS IS” WITHOUT WARRANTIES. LEARNIFY SHALL
          NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES.
        </p>

        {/* 12. Governing Law & Jurisdiction */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          12. Governing Law & Jurisdiction
        </h2>
        <p className="mb-4">
          These Terms are governed by the laws of India. Any dispute will be
          resolved in the courts of Bangalore, Karnataka.
        </p>

        {/* 13. Contact Information */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          13. Contact Information
        </h2>
        <p className="mb-4">
          Questions? Email us at{' '}
          <a
            href="mailto:support@learnify.io"
            className="underline hover:text-accent"
          >
            support@learnify.io
          </a>
          .
        </p>
      </section>
    </main>
  );
}
