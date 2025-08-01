import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  className?: string;
}

export function PageHeader({ title, description, className }: PageHeaderProps) {
  return (
    <div className={cn('mb-8', className)}>
      <h1 className="font-bold text-3xl">{title}</h1>
      {description && (
        <p className="mt-2 text-muted-foreground text-sm">{description}</p>
      )}
    </div>
  );
}
