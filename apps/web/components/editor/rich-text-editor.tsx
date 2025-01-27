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
import Color from '@tiptap/extension-color';
import type { Level } from '@tiptap/extension-heading';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Typography from '@tiptap/extension-typography';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Quote,
  Redo,
  Strikethrough,
  Undo,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect } from 'react';

const EDITOR_STYLES = {
  base: 'prose prose-gray dark:prose-invert prose-sm sm:prose-base lg:prose-lg max-w-none focus:outline-none min-h-[150px] px-3 py-2',
  headings: 'prose-headings:font-medium prose-headings:tracking-tight',
  h1: 'prose-h1:text-3xl prose-h1:font-semibold prose-h1:mt-6 prose-h1:mb-4',
  h2: 'prose-h2:text-2xl prose-h2:font-semibold prose-h2:mt-5 prose-h2:mb-3',
  paragraph:
    'prose-p:text-base prose-p:leading-relaxed [&_p:not(:first-child)]:mt-2',
  list: 'prose-ul:list-disc prose-ul:list-outside prose-ul:ml-5 prose-ol:list-decimal prose-ol:list-outside prose-ol:ml-5 [&_ul]:mt-2 [&_ol]:mt-2 [&_li]:mt-1',
  blockquote:
    'prose-blockquote:border-l-2 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:my-4 prose-blockquote:text-gray-700 dark:prose-blockquote:text-gray-300',
  link: 'prose-a:text-primary prose-a:underline prose-a:underline-offset-4 hover:prose-a:text-primary/80',
  code: 'prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:text-sm prose-code:font-mono before:content-none after:content-none',
  highlight: 'prose-mark:bg-yellow-200 dark:prose-mark:bg-yellow-800',
} as const;

interface RichTextEditorProps {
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

export function RichTextEditor({
  value = '',
  onChange,
  error,
}: RichTextEditorProps) {
  const extensions = [
    StarterKit.configure({
      heading: createHeadingExtension(),
      bulletList: createListExtension(),
      orderedList: createListExtension(),
    }),
    Link.configure({
      openOnClick: false,
      HTMLAttributes: {
        class: 'cursor-pointer',
      },
    }),
    TextStyle,
    Color,
    Highlight.configure({
      multicolor: true,
    }),
    Typography,
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),
  ];

  const editor = useEditor({
    extensions,
    content: value,
    editorProps: {
      attributes: {
        class: cn(
          EDITOR_STYLES.base,
          EDITOR_STYLES.headings,
          EDITOR_STYLES.h1,
          EDITOR_STYLES.h2,
          EDITOR_STYLES.paragraph,
          EDITOR_STYLES.list,
          EDITOR_STYLES.blockquote,
          EDITOR_STYLES.link,
          EDITOR_STYLES.code,
          EDITOR_STYLES.highlight
        ),
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    immediatelyRender: false,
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

  if (!editor) {
    return null;
  }

  return (
    <div
      className={cn(
        'rounded-md border bg-background',
        error && 'border-destructive'
      )}
    >
      <TooltipProvider>
        <div className="flex flex-wrap items-center gap-1.5 border-b bg-muted/50 p-1.5">
          <div className="flex flex-wrap gap-1">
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
              icon={<Strikethrough className="h-4 w-4" />}
              isActive={editor.isActive('strike')}
              onClick={() => editor.chain().focus().toggleStrike().run()}
              label="Strikethrough"
            />
            <ToolbarButton
              icon={<Code className="h-4 w-4" />}
              isActive={editor.isActive('code')}
              onClick={() => editor.chain().focus().toggleCode().run()}
              label="Code"
            />
            <ToolbarButton
              icon={<Highlighter className="h-4 w-4" />}
              isActive={editor.isActive('highlight')}
              onClick={() => editor.chain().focus().toggleHighlight().run()}
              label="Highlight"
            />
          </div>

          <Separator orientation="vertical" className="mx-1.5 h-6" />

          <div className="flex flex-wrap gap-1">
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

          <Separator orientation="vertical" className="mx-1.5 h-6" />

          <div className="flex flex-wrap gap-1">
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
            <ToolbarButton
              icon={<Quote className="h-4 w-4" />}
              isActive={editor.isActive('blockquote')}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              label="Quote"
            />
          </div>

          <Separator orientation="vertical" className="mx-1.5 h-6" />

          <div className="flex flex-wrap gap-1">
            <ToolbarButton
              icon={<AlignLeft className="h-4 w-4" />}
              isActive={editor.isActive({ textAlign: 'left' })}
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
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
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              label="Align Right"
            />
          </div>

          <Separator orientation="vertical" className="mx-1.5 h-6" />

          <div className="flex flex-wrap gap-1">
            <ToolbarButton
              icon={<LinkIcon className="h-4 w-4" />}
              isActive={editor.isActive('link')}
              onClick={addLink}
              label="Add Link"
            />
          </div>

          <Separator orientation="vertical" className="mx-1.5 h-6" />

          <div className="flex flex-wrap gap-1">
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
        </div>
      </TooltipProvider>

      <EditorContent editor={editor} />

      {error && (
        <p className="mt-2 font-medium text-destructive text-sm">{error}</p>
      )}
    </div>
  );
}
