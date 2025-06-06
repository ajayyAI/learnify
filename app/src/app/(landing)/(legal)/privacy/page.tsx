export const metadata = {
  title: 'Privacy Policy | Learnify',
  description: 'Learnify Privacy Policy for our LMS platform',
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background text-foreground dark:bg-background dark:text-foreground">
      <section className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="mb-6 font-bold text-4xl">Privacy Policy</h1>

        {/* 1. Introduction */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">1. Introduction</h2>
        <p className="mb-4">
          This Privacy Policy explains how Learnify (“we,” “us,” or “our”)
          collects, uses, and protects your personal information when you use
          our platform. By accessing Learnify, you consent to this Policy.
        </p>

        {/* 2. Information We Collect */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          2. Information We Collect
        </h2>
        <ul className="mb-4 list-inside list-disc space-y-2">
          <li>
            <strong>Personal Data:</strong> Name, email, payment details, and
            profile information.
          </li>
          <li>
            <strong>Usage Data:</strong> Course progress, device info, IP
            address, and interaction metrics.
          </li>
          <li>
            <strong>Technical Data:</strong> Cookies and analytics identifiers.
          </li>
        </ul>

        {/* 3. How We Use Your Information */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          3. How We Use Your Information
        </h2>
        <p className="mb-4">
          We use data to deliver, personalize, and improve our services; process
          payments; send updates and marketing; and conduct analytics for
          performance optimization.
        </p>

        {/* 4. Cookies & Tracking */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          4. Cookies & Tracking
        </h2>
        <p className="mb-4">
          We use cookies and similar technologies to remember your preferences,
          analyze site usage, and enable core functionality. You may disable
          cookies via your browser, but this may affect functionality.
        </p>

        {/* 5. Data Sharing & Disclosure */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          5. Data Sharing & Disclosure
        </h2>
        <p className="mb-4">
          We do not sell personal data. We share information only with service
          providers (e.g., payment processors) and when legally required.
        </p>

        {/* 6. Data Security */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">6. Data Security</h2>
        <p className="mb-4">
          We implement appropriate technical and organizational measures
          (encryption, access controls, audits) to safeguard your data against
          unauthorized access or loss.
        </p>

        {/* 7. Children’s Privacy */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          7. Children’s Privacy
        </h2>
        <p className="mb-4">
          We do not knowingly collect information from children under 16. If you
          believe we have, please contact us to request deletion.
        </p>

        {/* 8. Third-Party Services */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          8. Third-Party Services
        </h2>
        <p className="mb-4">
          We may link to external sites or services; this Policy does not cover
          their practices. Please review their privacy policies separately.
        </p>

        {/* 9. Data Retention */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">9. Data Retention</h2>
        <p className="mb-4">
          We retain data only as long as necessary for operational purposes or
          as required by law, typically up to 3 years from last activity.
        </p>

        {/* 10. Your Rights */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">10. Your Rights</h2>
        <p className="mb-4">
          You may access, correct, delete, or restrict processing of your data.
          To exercise these rights, contact us at support@learnify.io.
        </p>

        {/* 11. Changes to this Privacy Policy */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          11. Changes to this Privacy Policy
        </h2>
        <p className="mb-4">
          We may update this Policy; changes take effect when posted here.
          Continued use signifies acceptance.
        </p>

        {/* 12. Contact Information */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          12. Contact Information
        </h2>
        <p className="mb-4">
          For questions about this Policy, email us at{' '}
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
