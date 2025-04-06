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
import type { BlockquoteOptions } from '@tiptap/extension-blockquote';
import type { HeadingOptions, Level } from '@tiptap/extension-heading';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import UnderlineExtension from '@tiptap/extension-underline';
import { type AnyExtension, EditorContent, useEditor } from '@tiptap/react';
import StarterKit, { type StarterKitOptions } from '@tiptap/starter-kit';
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
  Unlink,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useId } from 'react';

const EDITOR_STYLES = {
  base: 'prose prose-gray dark:prose-invert prose-sm max-w-none focus:outline-none min-h-[150px] px-3 py-2 leading-normal prose-p:my-1',
} as const;

const URL_REGEX = /^https?:\/\//i;

interface RichTextEditorProps {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  error?: string;
  mode?: 'simple' | 'full';
  placeholder?: string;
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
          className={cn(
            'h-8 w-8 p-0 data-[state=on]:bg-muted data-[state=on]:text-muted-foreground',
            isActive && 'bg-muted text-muted-foreground'
          )}
          aria-label={label}
        >
          {icon}
        </Button>
      ) : (
        <Toggle
          size="sm"
          pressed={isActive}
          onPressedChange={onClick}
          disabled={disabled}
          className={cn(
            'h-8 w-8 p-0 data-[state=on]:bg-muted data-[state=on]:text-muted-foreground',
            isActive && 'bg-muted text-muted-foreground'
          )}
          aria-label={label}
        >
          {icon}
        </Toggle>
      )}
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

const UnderlineIcon = () => <span className="font-bold underline">U</span>;

export function RichTextEditor({
  id: propId,
  value = '',
  onChange,
  error,
  mode = 'simple',
  placeholder,
}: RichTextEditorProps) {
  const generatedId = useId();
  const id = propId || generatedId;
  const isFullMode = mode === 'full';

  const starterKitConfig: Partial<StarterKitOptions> = {
    code: false,
    strike: false,
    horizontalRule: false,
    codeBlock: false,
    heading: isFullMode
      ? ({ levels: [1, 2] } satisfies Partial<HeadingOptions>)
      : false,
    bulletList: {
      keepMarks: true,
      keepAttributes: false,
      HTMLAttributes: { class: 'list-disc pl-4' },
    },
    orderedList: {
      keepMarks: true,
      keepAttributes: false,
      HTMLAttributes: { class: 'list-decimal pl-4' },
    },
    blockquote: isFullMode
      ? ({
          HTMLAttributes: { class: 'border-l-4 border-muted pl-4 italic' },
        } satisfies Partial<BlockquoteOptions>)
      : false,
  };

  const extensions: AnyExtension[] = [
    StarterKit.configure(starterKitConfig),
    Placeholder.configure({
      placeholder: placeholder ?? 'Start writing...',
      emptyEditorClass: 'is-editor-empty',
    }),
  ];

  if (isFullMode) {
    extensions.push(
      UnderlineExtension,
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: {
          class: 'underline text-primary hover:text-primary/80 cursor-pointer',
          target: '_blank',
          rel: 'noopener noreferrer nofollow',
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
        defaultAlignment: 'left',
      })
    );
  }

  const editor = useEditor({
    extensions,
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: cn(EDITOR_STYLES.base),
        id: id,
        'aria-labelledby': `${id}-label`,
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const editorHtml = editor.getHTML();
    const isValueEmpty = !value || value === '<p></p>';
    const isEditorEmpty = editor.isEmpty || editorHtml === '<p></p>';

    if (isValueEmpty && isEditorEmpty) {
      return;
    }

    if (value !== editorHtml) {
      editor.commands.setContent(value, false);
    }
  }, [value, editor]);

  const toggleHeading = useCallback(
    (level: Level) => {
      editor?.chain().focus().toggleHeading({ level }).run();
    },
    [editor]
  );

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('Enter URL', previousUrl || 'https://');

    if (url === null) return;

    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    let validatedUrl = url;
    if (!URL_REGEX.test(validatedUrl)) {
      validatedUrl = `https://${validatedUrl}`;
    }

    try {
      new URL(validatedUrl);
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: validatedUrl, target: '_blank' })
        .run();
    } catch (_) {
      window.alert('Please enter a valid URL (e.g., https://example.com)');
    }
  }, [editor]);

  if (!editor) {
    return null;
  }

  return (
    <div
      className={cn(
        'relative rounded-md border bg-background focus-within:border-primary focus-within:ring-1 focus-within:ring-primary',
        error &&
          'border-destructive focus-within:border-destructive focus-within:ring-destructive'
      )}
    >
      <TooltipProvider delayDuration={100}>
        <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b bg-muted/50 px-2 py-1.5">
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

          {isFullMode && (
            <>
              <Separator orientation="vertical" className="mx-1 h-6" />
              <ToolbarButton
                icon={<UnderlineIcon />}
                isActive={editor.isActive('underline')}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
                label="Underline"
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
              <ToolbarButton
                icon={<Quote className="h-4 w-4" />}
                isActive={editor.isActive('blockquote')}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                label="Quote"
              />

              <Separator orientation="vertical" className="mx-1 h-6" />
              <ToolbarButton
                icon={<LinkIcon className="h-4 w-4" />}
                isActive={editor.isActive('link')}
                onClick={setLink}
                label="Add/Edit Link"
              />
              <ToolbarButton
                icon={<Unlink className="h-4 w-4" />}
                onClick={() => editor.chain().focus().unsetLink().run()}
                disabled={!editor.isActive('link')}
                label="Remove Link"
                variant="ghost"
              />

              <Separator orientation="vertical" className="mx-1 h-6" />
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

              <Separator orientation="vertical" className="mx-1 h-6" />
              <ToolbarButton
                icon={<Undo className="h-4 w-4" />}
                onClick={() => editor.chain().focus().undo().run()}
                disabled={!editor.can().chain().focus().undo().run()}
                label="Undo"
                variant="ghost"
              />
              <ToolbarButton
                icon={<Redo className="h-4 w-4" />}
                onClick={() => editor.chain().focus().redo().run()}
                disabled={!editor.can().chain().focus().redo().run()}
                label="Redo"
                variant="ghost"
              />
            </>
          )}
        </div>
      </TooltipProvider>

      <div className="rich-text-editor-content-wrapper">
        <EditorContent editor={editor} className="rich-text-editor-content" />
      </div>

      {error && (
        <p className="px-3 pt-1 pb-2 text-destructive text-sm" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
