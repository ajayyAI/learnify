import type { SVGProps } from 'react';

interface AccessibleIconProps extends SVGProps<SVGSVGElement> {
  label: string;
}

export const AccessibleIcon = ({
  label,
  children,
  ...props
}: AccessibleIconProps) => (
  <svg
    role="img"
    aria-label={label}
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-6 w-6"
    {...props}
  >
    {children}
  </svg>
);
