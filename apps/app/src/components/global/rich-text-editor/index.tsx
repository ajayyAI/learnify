'use client';

import { Toggle } from '@learnify/design-system/components/ui/toggle';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Italic, List, ListOrdered } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';

const EDITOR_STYLES = {
  base: 'prose prose-gray dark:prose-invert prose-sm sm:prose-base max-w-none focus:outline-none min-h-[150px] px-3 py-2 leading-tight prose-p:my-1',
} as const;

interface RichTextEditorProps {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  error?: string;
}

interface ToolbarButtonProps {
  icon: ReactNode;
  isActive?: boolean;
  onClick: () => void;
  disabled?: boolean;
  label: string;
}

const ToolbarButton = ({
  icon,
  isActive,
  onClick,
  disabled,
  label,
}: ToolbarButtonProps) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <Toggle
        size="sm"
        pressed={isActive}
        onPressedChange={onClick}
        disabled={disabled}
        className={cn(isActive && 'bg-muted text-muted-foreground')}
      >
        {icon}
      </Toggle>
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

const createListExtension = () => ({
  keepMarks: true,
  keepAttributes: false,
});

export function RichTextEditor({
  id,
  value = '',
  onChange,
  error,
}: RichTextEditorProps) {
  const extensions = [
    StarterKit.configure({
      heading: false,
      blockquote: false,
      codeBlock: false,
      horizontalRule: false,
      code: false,
      strike: false,
      bulletList: createListExtension(),
      orderedList: createListExtension(),
    }),
  ];

  const editor = useEditor({
    extensions,
    content: value,
    editorProps: {
      attributes: {
        class: cn(EDITOR_STYLES.base),
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [editor, value]);

  if (!editor) return null;

  return (
    <div
      className={cn(
        'rounded-md border bg-background',
        error && 'border-destructive'
      )}
    >
      <TooltipProvider>
        <div className="flex items-center gap-2 border-b bg-muted/50 p-2">
          <ToolbarButton
            icon={<Bold className="h-4 w-4" />}
            isActive={editor.isActive('bold')}
            onClick={() => editor.chain().focus().toggleBold().run()}
            label="Bold"
          />
          <ToolbarButton
            icon={<Italic className="h-4 w-4" />}
            isActive={editor.isActive('italic')}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            label="Italic"
          />
          <ToolbarButton
            icon={<List className="h-4 w-4" />}
            isActive={editor.isActive('bulletList')}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            label="Bullet List"
          />
          <ToolbarButton
            icon={<ListOrdered className="h-4 w-4" />}
            isActive={editor.isActive('orderedList')}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            label="Ordered List"
          />
        </div>
      </TooltipProvider>

      <EditorContent editor={editor} id={id} className="p-2" />

      {error && (
        <p className="mt-2 font-medium text-destructive text-sm">{error}</p>
      )}
    </div>
  );
}
