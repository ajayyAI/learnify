import { env } from '@learnify/env';
import { Status } from '@learnify/observability/status';
import Image from 'next/image';
import Link from 'next/link';

type NavigationSubItem = {
  title: string;
  href: string;
};

type NavigationItem = {
  title: string;
  href?: string;
  description?: string;
  items?: NavigationSubItem[];
};

export const Footer = () => {
  const navigationItems: NavigationItem[] = [
    {
      title: 'Home',
      href: '/',
      description: '',
    },
    {
      title: 'Pages',
      description: 'Managing a small business today is already tough.',
      items: [
        {
          title: 'Blog',
          href: '/blog',
        },
        {
          title: 'Docs',
          href: env.NEXT_PUBLIC_DOCS_URL || '#',
        },
      ],
    },
    {
      title: 'Legal',
      description: 'We stay on top of the latest legal requirements.',
      items: [
        {
          title: 'Terms of Service',
          href: '/legal/terms',
        },
        {
          title: 'Privacy Policy',
          href: '/legal/privacy',
        },
        {
          title: 'Acceptable Use',
          href: '/legal/acceptable-use',
        },
      ],
    },
  ];

  const isExternalLink = (href: string) => href.startsWith('http');

  return (
    <section className="dark border-foreground/10 border-t">
      <div className="w-full bg-background py-20 text-foreground lg:py-40">
        <div className="container mx-auto">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="flex flex-col items-start gap-8">
              <div className="flex flex-col gap-2">
                <Image
                  src="/logo.svg"
                  alt="Logo"
                  width={70}
                  height={70}
                  style={{ width: '70px', height: '70px' }}
                />
                <p className="max-w-lg text-left text-foreground/75 text-lg leading-relaxed tracking-tight">
                  This is the start of something new.
                </p>
              </div>
              <Status />
            </div>
            <div className="grid items-start gap-10 lg:grid-cols-3">
              {navigationItems.map((item) => (
                <div
                  key={item.title}
                  className="flex flex-col items-start gap-1 text-base"
                >
                  <div className="flex flex-col gap-2">
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="flex items-center justify-between"
                        target={
                          isExternalLink(item.href) ? '_blank' : undefined
                        }
                        rel={
                          isExternalLink(item.href)
                            ? 'noopener noreferrer'
                            : undefined
                        }
                      >
                        <span className="text-xl">{item.title}</span>
                      </Link>
                    ) : (
                      <p className="text-xl">{item.title}</p>
                    )}
                    {item.items?.map((subItem) => (
                      <Link
                        key={subItem.title}
                        href={subItem.href || '#'} // Ensure we always have a valid href
                        className="flex items-center justify-between"
                        target={
                          isExternalLink(subItem.href) ? '_blank' : undefined
                        }
                        rel={
                          isExternalLink(subItem.href)
                            ? 'noopener noreferrer'
                            : undefined
                        }
                      >
                        <span className="text-foreground/75">
                          {subItem.title}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
