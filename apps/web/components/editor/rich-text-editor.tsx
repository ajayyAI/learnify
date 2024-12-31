'use client';

import { Separator } from '@learnify/design-system/components/ui/separator';
import { Toggle } from '@learnify/design-system/components/ui/toggle';
import { cn } from '@learnify/design-system/lib/utils';
import type { Level } from '@tiptap/extension-heading';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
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
import { useCallback, useEffect } from 'react';

const EDITOR_STYLES = {
  base: 'prose prose-gray dark:prose-invert max-w-none focus:outline-none min-h-[150px] px-3 py-2',
  headings: 'prose-headings:font-medium prose-headings:tracking-tight',
  h1: 'prose-h1:text-2xl prose-h1:font-semibold prose-h1:mt-6 prose-h1:mb-3',
  h2: 'prose-h2:text-xl prose-h2:font-semibold prose-h2:mt-4 prose-h2:mb-2',
  paragraph:
    'prose-p:text-base prose-p:leading-normal [&_p:not(:first-child)]:mt-1',
  list: 'prose-ul:list-disc prose-ul:list-outside prose-ul:ml-4 prose-ol:list-decimal prose-ol:list-outside prose-ol:ml-4 [&_ul]:mt-1 [&_ol]:mt-1 [&_li]:mt-0.5',
  blockquote:
    'prose-blockquote:border-l-2 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:my-3',
  link: 'prose-a:text-primary prose-a:underline prose-a:underline-offset-4 hover:prose-a:text-primary/80',
} as const;

interface RichTextEditorProps {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
}

interface ToolbarButtonProps {
  icon: React.ReactNode;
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
  <Toggle
    size="sm"
    pressed={isActive}
    onPressedChange={onClick}
    disabled={disabled}
    aria-label={label}
  >
    {icon}
  </Toggle>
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
  placeholder = 'Start writing...',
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
    }),
    Placeholder.configure({
      placeholder,
      includeChildren: true,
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
          EDITOR_STYLES.link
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
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/50 p-1">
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

        <Separator orientation="vertical" className="mx-1 h-6" />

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

        <Separator orientation="vertical" className="mx-1 h-6" />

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
        <ToolbarButton
          icon={<LinkIcon className="h-4 w-4" />}
          isActive={editor.isActive('link')}
          onClick={addLink}
          label="Link"
        />

        <div className="flex-1" />

        <ToolbarButton
          icon={<Undo className="h-4 w-4" />}
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
          label="Undo"
        />
        <ToolbarButton
          icon={<Redo className="h-4 w-4" />}
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
          label="Redo"
        />
      </div>

      <EditorContent editor={editor} />

      {error && (
        <p className="mt-2 font-medium text-destructive text-sm">{error}</p>
      )}
    </div>
  );
}
