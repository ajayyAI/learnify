import BackdropGradient from '@/components/global/backdrop-gradient';
import { FeedbackCard } from '@/components/global/feedback/feedback-card';
import GradientText from '@/components/global/gradient-text';
import ProgressiveImage from '@/components/global/progressive-image';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Separator } from '@/components/ui/separator';
import { MailIcon, MapPinIcon } from '@/icons/contact-icons';
import { createMetadata } from '@/lib/seo/metadata';
import type { Metadata } from 'next';
import type { FC, ReactNode } from 'react';
import ContactForm from './contact-form';
import { faqData } from './faq-data';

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
        <div className="group relative mb-20 overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm md:p-12">
          <div className="relative z-10">
            <h1 className="mb-6 font-semibold text-4xl tracking-tight md:text-5xl lg:text-6xl">
              <GradientText>Get in Touch</GradientText>
            </h1>
            <p className="max-w-3xl text-lg text-muted-foreground leading-relaxed md:text-xl">
              Have questions or feedback? We'd love to hear from you. Our team
              is here to help and answer any questions you might have.
            </p>
          </div>
          <div className="-right-20 -top-20 absolute h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
          <div className="-bottom-20 -left-20 absolute h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
        </div>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-12">
          <div className="w-full space-y-8">
            <div className="flex w-full flex-col gap-6">
              <div className="grid w-full gap-6 md:grid-cols-2">
                <ContactCard
                  icon={<MailIcon className="h-5 w-5" />}
                  title="Email"
                  description="support@example.com"
                  className="w-full bg-gradient-to-br from-primary/5 to-muted/30"
                />
                <ContactCard
                  icon={<MapPinIcon className="h-5 w-5" />}
                  title="Location"
                  description="1st Floor, F2, SRRA45 Building Mother Teresa Lane, Shenoy Rd, Kaloor, Kochi, Kerala 682017"
                  className="w-full bg-gradient-to-br from-primary/5 to-muted/30"
                />
              </div>
              {/* Full width image card */}
              <div className="group relative mt-8 w-full overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-0.5 backdrop-blur-sm transition-all hover:from-primary/10 hover:to-muted/40">
                <div className="relative h-64 w-full overflow-hidden rounded-2xl bg-background/50 md:h-80">
                  <ProgressiveImage
                    src="/images/blue-gradient.webp"
                    alt="Our Office Space"
                    fillContainer
                    priority
                    quality={90}
                    sizes="100vw"
                    className="object-cover transition-all duration-500 group-hover:scale-105"
                    containerClassName="h-full w-full"
                  />
                  {/* <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/30 to-transparent" /> */}
                  <div className="relative z-10 flex h-full flex-col justify-end p-6 text-background-foreground">
                    <h3 className="font-semibold text-2xl md:text-3xl">
                      Visit Our Office
                    </h3>
                    <p className="mt-2 max-w-2xl text-background-foreground/90">
                      We'd love to welcome you to our office. Schedule a visit
                      to see where the magic happens!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <ContactForm />
        </div>

        <Separator className="my-16" />

        <div className="mx-auto max-w-7xl py-4">
          <div className="group relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 to-muted/30 p-8 backdrop-blur-sm">
            <div className="relative z-10">
              <h2 className="mb-8 text-center font-semibold text-2xl md:text-3xl">
                Frequently Asked Questions
              </h2>
              <Accordion
                type="single"
                collapsible
                className="w-full space-y-4"
                defaultValue="enroll"
              >
                {faqData.map((faq) => (
                  <AccordionItem
                    key={faq.value}
                    value={faq.value}
                    className="rounded-lg border border-border/50 bg-background/30 p-4 transition-all duration-300 hover:border-primary/30 hover:bg-background/50 hover:shadow-sm"
                  >
                    <AccordionTrigger className="flex w-full items-center justify-between py-4 text-left font-medium text-sm transition-all duration-300 hover:text-primary [&[data-state=open]>svg]:rotate-180">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="overflow-hidden pt-2 text-muted-foreground leading-relaxed">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
            <div className="-right-16 -top-16 absolute h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
            <div className="-bottom-12 -left-12 absolute h-36 w-36 rounded-full bg-primary/5 blur-3xl transition-all duration-500 group-hover:scale-110" />
          </div>
        </div>

        {/* Feedback Section */}
        <div className="mx-auto mt-16 max-w-7xl py-4">
          <FeedbackCard />
        </div>
      </div>
    </>
  );
};

// Contact Card Component
interface ContactCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  className?: string;
}

const ContactCard: FC<ContactCardProps> = ({
  icon,
  title,
  description,
  className = '',
}) => {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl p-6 transition-all hover:bg-muted/30 ${className}`}
    >
      <div className="relative z-10">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          {icon}
        </div>
        <h3 className="mb-1 font-medium text-lg">{title}</h3>
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="-right-16 -top-16 absolute h-48 w-48 rounded-full bg-primary/10 blur-3xl transition-all duration-500 group-hover:scale-110" />
    </div>
  );
};

export default ContactPage;
