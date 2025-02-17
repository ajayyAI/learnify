import { formatDuration } from "@/lib/utils";
import { Button } from "@learnify/design-system/components/ui/button";
import type { TCourse } from "@learnify/types";
import { PlayCircle, FileText, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { memo } from "react";

interface LectureItemProps {
  slug: string;
  content: TCourse['sections'][number]['contents'][number];
  active: boolean;
}

export const LectureItem = memo(({ slug, content, active }: LectureItemProps) => {
  const leftIcon =
    content.type === 'VIDEO' ? (
      <PlayCircle
        className={`h-4 w-4 ${active ? 'text-purple-400' : 'text-muted-foreground'}`}
      />
    ) : (
      <FileText
        className={`h-4 w-4 ${active ? 'text-purple-400' : 'text-muted-foreground'}`}
      />
    );

  const completedIcon = content?.isCompleted ? (
    <CheckCircle2 className="h-4 w-4 text-green-500" />
  ) : null;

  return (
    <Button
      variant={active ? 'secondary' : 'ghost'}
      className="w-full p-2"
      asChild
    >
      <Link href={`/courses/${slug}/lecture/${content.id}`}>
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-2">
            {leftIcon}
            <div className="flex flex-col items-start">
              <span className="text-sm">{content.title}</span>
              {content.duration && (
                <span className="text-muted-foreground text-xs">
                  {formatDuration(content.duration)}
                </span>
              )}
            </div>
          </div>
          {completedIcon}
        </div>
      </Link>
    </Button>
  );
});