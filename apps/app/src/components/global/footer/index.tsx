import Link from 'next/link';
import type * as React from 'react';

import { LearnifyLogo } from '@/icons';
import { Separator } from '@learnify/design-system/components/ui/separator';
import { cn } from '@learnify/design-system/lib/utils';
import { Instagram, Linkedin } from 'lucide-react';

const siteConfig = {
  name: 'Learnify',
  description:
    'Empowering lifelong learners through adaptive AI-driven education',
  links: {
    linkedin: 'https://www.linkedin.com/company/learnifylearning/',
    ins: 'https://www.instagram.com/learnify.io/',
  },
};

export function Footer({ className }: React.HTMLAttributes<HTMLElement>) {
  return (
    <footer className={cn(className)}>
      <Separator className="my-10" />
      <div className="mx-auto max-w-7xl px-6 py-6 md:flex md:items-start md:gap-8 md:px-8 md:py-10">
        <div className="mb-8 md:mb-0 md:w-1/3">
          <div className="flex items-center gap-2">
            <LearnifyLogo className="size-8" />
            <span className="font-bold text-xl">Learnify</span>
          </div>
          <div className="flex flex-col md:flex-row md:px-0">
            <p className="text-left text-sm leading-loose">
              Copyright 2024 Learnify Inc.
            </p>
          </div>
          <p className="mt-4 text-muted-foreground text-sm">
            {siteConfig.description}
          </p>

          <div className="mt-4 flex gap-4">
            <a
              href={siteConfig.links.ins}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Instagram className="size-6" />
            </a>
            <a
              href={siteConfig.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Linkedin className="size-6" />
            </a>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="space-y-4">
            <h3 className="font-medium text-sm">Learning</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="/courses"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Courses
                </Link>
              </li>
              <li>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Learning Paths
                </Link>
              </li>
              <li>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Certifications
                </Link>
              </li>
              <li>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  For Instructors
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-medium text-sm">Resources</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Blog
                </Link>
              </li>
              <li>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Help Center
                </Link>
              </li>
              <li>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Webinars
                </Link>
              </li>
              <li>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Community
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-medium text-sm">Company</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="/about"
                  className="text-muted-foreground hover:text-foreground"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="#"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Careers
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-medium text-sm">Legal</h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="/privacy"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/cookie"
                  className="text-muted-foreground hover:text-foreground"
                >
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
