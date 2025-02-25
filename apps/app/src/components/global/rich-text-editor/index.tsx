'use client';

import { Button } from '@learnify/design-system/components/ui/button';
import { Separator } from '@learnify/design-system/components/ui/separator';
import { Toggle } from '@learnify/design-system/components/ui/toggle';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@learnify/design-system/components/ui/tooltip';
import { cn } from '@learnify/design-system/lib/utils';
import type { Level } from '@tiptap/extension-heading';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import UnderlineExtension from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Redo,
  Undo,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect } from 'react';

const EDITOR_STYLES = {
  base: 'prose prose-gray dark:prose-invert prose-sm sm:prose-base max-w-none focus:outline-none min-h-[150px] px-3 py-2 leading-tight prose-p:my-1',
} as const;

interface RichTextEditorProps {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  error?: string;
  variant?: 'profile' | 'admin';
}

interface ToolbarButtonProps {
  icon: ReactNode;
  isActive?: boolean;
  onClick: () => void;
  disabled?: boolean;
  label: string;
  variant?: 'ghost' | 'default';
}

const ToolbarButton = ({
  icon,
  isActive,
  onClick,
  disabled,
  label,
  variant = 'default',
}: ToolbarButtonProps) => (
  <Tooltip>
    <TooltipTrigger asChild>
      {variant === 'ghost' ? (
        <Button
          size="sm"
          variant="ghost"
          type="button"
          onClick={onClick}
          disabled={disabled}
          className={cn(isActive && 'bg-muted text-muted-foreground')}
        >
          {icon}
        </Button>
      ) : (
        <Toggle
          size="sm"
          pressed={isActive}
          onPressedChange={onClick}
          disabled={disabled}
          className={cn(isActive && 'bg-muted text-muted-foreground')}
        >
          {icon}
        </Toggle>
      )}
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

const createHeadingExtension = () => ({
  levels: [1, 2] as Level[],
});
const createListExtension = () => ({
  keepMarks: true,
  keepAttributes: false,
});

const UnderlineIcon = () => (
  <span
    style={{
      fontWeight: 'bold',
      textDecoration: 'underline',
      fontSize: '0.875rem',
    }}
  >
    U
  </span>
);

export function RichTextEditor({
  id,
  value = '',
  onChange,
  error,
  variant = 'admin',
}: RichTextEditorProps) {
  const isProfile = variant === 'profile';

  const extensions = isProfile
    ? [
        StarterKit.configure({
          heading: false,
          bulletList: false,
          orderedList: false,
          blockquote: false,
        }),
      ]
    : [
        StarterKit.configure({
          heading: createHeadingExtension(),
          bulletList: createListExtension(),
          orderedList: createListExtension(),
        }),
        UnderlineExtension,
        Link.configure({
          openOnClick: false,
          HTMLAttributes: { class: 'cursor-pointer' },
        }),
        TextAlign.configure({
          types: ['heading', 'paragraph'],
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

  const toggleHeading = useCallback(
    (level: Level) => {
      editor?.chain().focus().toggleHeading({ level }).run();
    },
    [editor]
  );

  const addLink = useCallback(() => {
    const url = window.prompt('Enter URL');
    if (url && editor) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  }, [editor]);

  if (!editor) return null;

  return (
    <div
      className={cn(
        'rounded-md border bg-background',
        error && 'border-destructive'
      )}
    >
      <TooltipProvider>
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/50 p-2">
          {isProfile ? (
            <div className="flex gap-2">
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
            </div>
          ) : (
            <>
              <div className="flex gap-2">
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
                  icon={<UnderlineIcon />}
                  isActive={editor.isActive('underline')}
                  onClick={() => editor.chain().focus().toggleUnderline().run()}
                  label="Underline"
                />
              </div>

              <Separator orientation="vertical" className="mx-2 h-6" />

              <div className="flex gap-2">
                <ToolbarButton
                  icon={<Heading1 className="h-4 w-4" />}
                  isActive={editor.isActive('heading', { level: 1 })}
                  onClick={() => toggleHeading(1)}
                  label="Heading 1"
                />
                <ToolbarButton
                  icon={<Heading2 className="h-4 w-4" />}
                  isActive={editor.isActive('heading', { level: 2 })}
                  onClick={() => toggleHeading(2)}
                  label="Heading 2"
                />
              </div>

              <Separator orientation="vertical" className="mx-2 h-6" />

              <div className="flex gap-2">
                <ToolbarButton
                  icon={<List className="h-4 w-4" />}
                  isActive={editor.isActive('bulletList')}
                  onClick={() =>
                    editor.chain().focus().toggleBulletList().run()
                  }
                  label="Bullet List"
                />
                <ToolbarButton
                  icon={<ListOrdered className="h-4 w-4" />}
                  isActive={editor.isActive('orderedList')}
                  onClick={() =>
                    editor.chain().focus().toggleOrderedList().run()
                  }
                  label="Ordered List"
                />
                <ToolbarButton
                  icon={<Quote className="h-4 w-4" />}
                  isActive={editor.isActive('blockquote')}
                  onClick={() =>
                    editor.chain().focus().toggleBlockquote().run()
                  }
                  label="Quote"
                />
              </div>

              <Separator orientation="vertical" className="mx-2 h-6" />

              <div className="flex gap-2">
                <ToolbarButton
                  icon={<LinkIcon className="h-4 w-4" />}
                  isActive={editor.isActive('link')}
                  onClick={addLink}
                  label="Add Link"
                />
              </div>

              <Separator orientation="vertical" className="mx-2 h-6" />

              <div className="flex gap-2">
                <ToolbarButton
                  icon={<Undo className="h-4 w-4" />}
                  onClick={() => editor.chain().focus().undo().run()}
                  disabled={!editor.can().undo()}
                  label="Undo"
                  variant="ghost"
                />
                <ToolbarButton
                  icon={<Redo className="h-4 w-4" />}
                  onClick={() => editor.chain().focus().redo().run()}
                  disabled={!editor.can().redo()}
                  label="Redo"
                  variant="ghost"
                />
              </div>

              <Separator orientation="vertical" className="mx-2 h-6" />

              <div className="flex gap-2">
                <ToolbarButton
                  icon={<AlignLeft className="h-4 w-4" />}
                  isActive={editor.isActive({ textAlign: 'left' })}
                  onClick={() =>
                    editor.chain().focus().setTextAlign('left').run()
                  }
                  label="Align Left"
                />
                <ToolbarButton
                  icon={<AlignCenter className="h-4 w-4" />}
                  isActive={editor.isActive({ textAlign: 'center' })}
                  onClick={() =>
                    editor.chain().focus().setTextAlign('center').run()
                  }
                  label="Align Center"
                />
                <ToolbarButton
                  icon={<AlignRight className="h-4 w-4" />}
                  isActive={editor.isActive({ textAlign: 'right' })}
                  onClick={() =>
                    editor.chain().focus().setTextAlign('right').run()
                  }
                  label="Align Right"
                />
              </div>
            </>
          )}
        </div>
      </TooltipProvider>

      <EditorContent editor={editor} id={id} className="p-2" />

      {error && (
        <p className="mt-2 font-medium text-destructive text-sm">{error}</p>
      )}
    </div>
  );
}
