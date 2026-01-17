export const metadata = {
  title: 'Cookie Policy | Learnify',
  description:
    'Learnify Cookie Policy explaining our use of cookies and how you can control them',
};

export default function CookiePolicyPage() {
  return (
    <main className="min-h-screen bg-background text-foreground dark:bg-background dark:text-foreground">
      <section className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="mb-6 font-bold text-4xl">Cookie Policy</h1>

        {/* Introduction */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">1. Introduction</h2>
        <p className="mb-4">
          At Learnify, we use cookies and similar technologies to enhance your
          experience, analyze usage, and provide personalized content.
        </p>

        {/* What Are Cookies */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          2. What Are Cookies?
        </h2>
        <p className="mb-4">
          Cookies are small text files placed on your device by your browser
          when you visit a website. They help remember your preferences and
          improve site functionality.
        </p>

        {/* How We Use Cookies */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          3. How We Use Cookies
        </h2>
        <ul className="mb-4 list-inside list-disc space-y-2">
          <li>
            Strictly Necessary: to enable core site features and security.
          </li>
          <li>Functional: to remember your settings and preferences.</li>
          <li>
            Performance & Analytics: to understand site usage and optimize
            performance.
          </li>
          <li>
            Marketing & Advertising: to deliver relevant ads (with your
            consent).
          </li>
        </ul>

        {/* Types of Cookies */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          4. Types of Cookies We Use
        </h2>
        <ul className="mb-4 list-inside list-disc space-y-2">
          <li>
            <strong>Session Cookies:</strong> expire when you close your
            browser.
          </li>
          <li>
            <strong>Persistent Cookies:</strong> remain until they expire or you
            delete them.
          </li>
          <li>
            <strong>First-Party Cookies:</strong> set by Learnify and used only
            by us.
          </li>
          <li>
            <strong>Third-Party Cookies:</strong> set by external services
            (e.g., analytics).
          </li>
        </ul>

        {/* Your Choices */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          5. Your Choices & Control
        </h2>
        <p className="mb-4">
          You can manage or disable cookies through your browser settings at any
          time. Note that blocking certain cookies may affect site
          functionality.
        </p>
        <p className="mb-4">
          For detailed guidance, see our{' '}
          <a href="/privacy" className="underline hover:text-accent">
            Privacy Policy
          </a>
          .
        </p>

        {/* Third-Party Cookies */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          6. Third-Party Cookies & Disclosure
        </h2>
        <p className="mb-4">
          We may embed content (e.g., videos, analytics) that sets third-party
          cookies. We’re not responsible for their policies—please review those
          providers’ notices.
        </p>

        {/* Data Retention */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">7. Data Retention</h2>
        <p className="mb-4">
          We retain cookie data only as long as necessary for each cookie’s
          purpose or as required by law.
        </p>

        {/* Changes */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          8. Changes to This Policy
        </h2>
        <p className="mb-4">
          We may update this Cookie Policy from time to time. Changes take
          effect when posted here.
        </p>

        {/* Contact */}
        <h2 className="mt-8 mb-4 font-semibold text-2xl">
          9. Contact Information
        </h2>
        <p className="mb-4">
          For questions about cookies, email us at{' '}
          <a
            href="mailto:support@example.com"
            className="underline hover:text-accent"
          >
            support@example.com
          </a>
          .
        </p>
      </section>
    </main>
  );
}
