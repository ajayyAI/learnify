import BackdropGradient from '@/components/global/backdrop-gradient';
import GradientText from '@/components/global/gradient-text';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card } from '@learnify/design-system/components/ui/card';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import { Separator } from '@learnify/design-system/components/ui/separator';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { createMetadata } from '@learnify/seo/metadata';
import type { Metadata } from 'next';

export const metadata: Metadata = createMetadata({
  title: 'Contact Us',
  description: 'Get in touch with the learnify team for support and inquiries',
  openGraph: {
    images: [
      {
        url: '/og-image-1.png',
        width: 1200,
        height: 630,
        alt: 'Contact learnify',
      },
    ],
  },
});

const ContactPage = () => {
  return (
    <>
      <BackdropGradient
        container="fixed inset-0 overflow-hidden -z-10"
        className="mt-10 ml-10 h-[420px] w-[420px] opacity-30"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-16 flex flex-col items-center">
          <GradientText
            className="mb-6 font-semibold text-5xl leading-none md:text-7xl lg:text-[90px]"
            element="H1"
          >
            Contact Us
          </GradientText>
          <p className="mt-4 max-w-3xl text-center text-lg text-muted-foreground">
            Have questions or feedback? We'd love to hear from you.
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
          <div className="space-y-8">
            <div>
              <h2 className="mb-4 font-semibold text-2xl md:text-3xl">
                Get In Touch
              </h2>
              <p className="mb-6 text-muted-foreground">
                We're here to help with any questions about our courses,
                platform, or services. Fill out the form and we'll get back to
                you as soon as possible.
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-primary"
                  >
                    <title>Phone</title>
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-lg">Phone</h3>
                  <p className="text-muted-foreground">+1 (555) 123-4567</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-primary"
                  >
                    <title>Email</title>
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-lg">Email</h3>
                  <p className="text-muted-foreground">support@learnify.io</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-primary"
                  >
                    <title>Location</title>
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-lg">Location</h3>
                  <p className="text-muted-foreground">
                    123 Learning Lane, Education City, CA 94103
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <h3 className="mb-4 font-medium text-xl">Connect With Us</h3>
              <div className="flex gap-4">
                {['twitter', 'facebook', 'instagram', 'linkedin'].map(
                  (social) => (
                    <a
                      key={social}
                      href={`https://${social}.com/learnify`}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/50 transition-colors hover:bg-primary/5"
                      aria-label={`Learnify on ${social}`}
                    >
                      <SocialIcon type={social} />
                    </a>
                  )
                )}
              </div>
            </div>
          </div>

          <Card className="border-muted bg-card/50 p-6 backdrop-blur-sm md:p-8">
            <form className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="first-name">First name</Label>
                  <Input id="first-name" placeholder="John" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last-name">Last name</Label>
                  <Input id="last-name" placeholder="Doe" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  placeholder="john.doe@example.com"
                  type="email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input id="subject" placeholder="How can we help you?" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  className="min-h-[150px] resize-none"
                  id="message"
                  placeholder="Please provide as much detail as possible..."
                />
              </div>

              <Button className="w-full" type="submit">
                Send Message
              </Button>
            </form>
          </Card>
        </div>

        <Separator className="my-16" />

        <div className="mx-auto max-w-4xl">
          <h2 className="mb-8 text-center font-semibold text-2xl md:text-3xl">
            Frequently Asked Questions
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {[
              {
                question: 'How do I enroll in a course?',
                answer:
                  "Browse our course catalog, select a course, and click the 'Enroll' button. Follow the prompts to complete your registration and payment.",
              },
              {
                question: 'Are there any prerequisites for courses?',
                answer:
                  'Prerequisites vary by course. Check the course description for specific requirements before enrolling.',
              },
              {
                question: 'What payment methods do you accept?',
                answer:
                  'We accept all major credit cards, PayPal, and bank transfers for course payments.',
              },
              {
                question: "Can I get a refund if I'm not satisfied?",
                answer:
                  "Yes, we offer a 30-day money-back guarantee if you're not completely satisfied with your course.",
              },
            ].map((faq, index) => (
              <div key={index} className="rounded-lg border border-border p-6">
                <h3 className="mb-2 font-medium text-lg">{faq.question}</h3>
                <p className="text-muted-foreground">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
};

// Helper component for social icons
const SocialIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'twitter':
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <title>Twitter</title>
          <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <title>Facebook</title>
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <title>Instagram</title>
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <title>LinkedIn</title>
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect width="4" height="12" x="2" y="9" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    default:
      return null;
  }
};

export default ContactPage;
