'use client';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/sonner';
import { Textarea } from '@/components/ui/textarea';
import { submitFeedback } from '@/services/support-service';
import { Check, MessageCircleMore } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FeedbackFormSchema, type FeedbackFormValues } from './feedback.schema';

type Sentiment = '😡' | '☹️' | '😐' | '😊' | '😍';

interface Metadata {
  url: string;
  timestamp: string;
}

interface FeedbackWidgetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideButton?: boolean;
}

type FeedbackProps = FeedbackWidgetProps & {
  title?: string;
  buttonTitle?: string;
  placeholder?: string;
  showNameField?: boolean;
  mode?: 'button' | 'inline';
};

type ValidationErrors = {
  [K in keyof FeedbackFormValues]?: string;
};

const collectMetadata = (): Metadata => {
  return {
    url: window.location.href,
    timestamp: new Date().toISOString(),
  };
};

const SENTIMENT_OPTIONS = [
  { emoji: '😡', label: 'Very Dissatisfied' },
  { emoji: '☹️', label: 'Dissatisfied' },
  { emoji: '😐', label: 'Neutral' },
  { emoji: '😊', label: 'Satisfied' },
  { emoji: '😍', label: 'Very Satisfied' },
] as const;

// Separate component for sentiment selection
function SentimentSelector({
  sentiment,
  onSentimentChange,
  error,
}: {
  sentiment: Sentiment | null;
  onSentimentChange: (sentiment: Sentiment) => void;
  error?: string;
}) {
  return (
    <div className="space-y-3">
      <Label className="font-medium text-sm">How was your experience?</Label>
      <div className="flex justify-between gap-2">
        {SENTIMENT_OPTIONS.map(({ emoji, label }) => (
          <Button
            key={emoji}
            type="button"
            variant={sentiment === emoji ? 'default' : 'outline'}
            size="sm"
            onClick={() => onSentimentChange(emoji)}
            className="h-auto flex-1 flex-col gap-1 py-3 text-xs"
            title={label}
          >
            <span className="text-lg">{emoji}</span>
            <span className="hidden sm:inline">{label.split(' ')[0]}</span>
          </Button>
        ))}
      </div>
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}

// Separate component for success state
function SuccessMessage({ email }: { email: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <div className="mb-4 rounded-full bg-green-100 p-3 dark:bg-green-900/20">
        <Check className="h-6 w-6 text-green-600 dark:text-green-400" />
      </div>
      <h3 className="mb-2 font-semibold text-lg">Thank you!</h3>
      <p className="text-muted-foreground text-sm">
        We'll get back to you soon at {email}
      </p>
    </div>
  );
}

// biome-ignore  lint/complexity/noExcessiveCognitiveComplexity: no
export function Feedback({
  open,
  onOpenChange,
  hideButton = false,
  title = 'Share your feedback',
  buttonTitle = 'Feedback',
  placeholder = 'Tell us what you think...',
  showNameField = false,
  mode = 'button',
}: FeedbackProps = {}) {
  // State management
  const [isOpen, setIsOpen] = useState(false);
  const [sentiment, setSentiment] = useState<Sentiment | null>(null);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {}
  );

  // Sync external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);

  // Reset form when modal closes
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    onOpenChange?.(open);

    if (!open) {
      setTimeout(() => {
        setSentiment(null);
        setMessage('');
        setEmail('');
        setName('');
        setIsSuccess(false);
        setValidationErrors({});
      }, 200);
    }
  };

  const handleSubmit = async () => {
    setValidationErrors({});

    try {
      const metadata = collectMetadata();
      const feedbackData = {
        sentiment: sentiment || undefined,
        message: message.trim(),
        email: email.trim(),
        name: name.trim() || undefined,
        metadata,
      };

      const result = FeedbackFormSchema.safeParse(feedbackData);

      if (!result.success) {
        const formattedErrors: ValidationErrors = {};
        result.error.errors.forEach((error) => {
          const path = error.path[0] as keyof FeedbackFormValues;
          formattedErrors[path] = error.message;
        });
        setValidationErrors(formattedErrors);
        return;
      }

      setIsSubmitting(true);
      const response = await submitFeedback(result.data);

      if (response.success) {
        setIsSuccess(true);
        setTimeout(() => handleOpenChange(false), 2000);
      } else {
        toast.error('Failed to submit feedback. Please try again.');
      }
    } catch {
      toast.error('Something went wrong. Please try again later.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = Boolean(
    sentiment && message.trim().length >= 3 && email.trim().length > 0
  );

  if (mode === 'inline') {
    return (
      <div className="w-full space-y-4">
        {isSuccess ? (
          <SuccessMessage email={email} />
        ) : (
          <>
            <div className="text-center">
              <h3 className="mb-3 font-medium text-base">{title}</h3>
              <SentimentSelector
                sentiment={sentiment}
                onSentimentChange={setSentiment}
                error={validationErrors.sentiment}
              />
            </div>

            {sentiment && (
              <div className="space-y-4">
                <Textarea
                  placeholder={placeholder}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className={`min-h-[100px] ${validationErrors.message ? 'border-destructive' : ''}`}
                />

                <Input
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={validationErrors.email ? 'border-destructive' : ''}
                  required
                />

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSentiment(null);
                      setMessage('');
                      setEmail('');
                      setName('');
                    }}
                  >
                    Reset
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!isFormValid || isSubmitting}
                  >
                    {isSubmitting ? 'Sending...' : 'Send'}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <>
      {!hideButton && (
        <Button
          onClick={() => {
            setIsOpen(true);
            onOpenChange?.(true);
          }}
          variant="outline"
          className="group inline-flex cursor-pointer items-center justify-center gap-2"
        >
          <MessageCircleMore className="group-hover:-rotate-12 group-hover:-translate-y-[2px] h-4 w-4 transition-transform duration-300" />
          <span>{buttonTitle}</span>
        </Button>
      )}

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90vh] w-[95vw] max-w-md overflow-hidden p-0 sm:w-full">
          <DialogHeader className="border-b bg-muted/30 px-6 py-4">
            <DialogTitle className="text-left font-semibold text-lg">
              {title}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {isSuccess ? (
              <SuccessMessage email={email} />
            ) : (
              <div className="space-y-6">
                <SentimentSelector
                  sentiment={sentiment}
                  onSentimentChange={setSentiment}
                  error={validationErrors.sentiment}
                />

                <div className="space-y-2">
                  <Label htmlFor="message" className="font-medium text-sm">
                    Tell us more
                  </Label>
                  <Textarea
                    id="message"
                    placeholder={placeholder}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className={`min-h-[100px] resize-none ${
                      validationErrors.message ? 'border-destructive' : ''
                    }`}
                    maxLength={2000}
                  />
                  <div className="flex justify-between text-muted-foreground text-xs">
                    <span>{validationErrors.message || ''}</span>
                    <span>{message.length}/2000</span>
                  </div>
                </div>

                <div className="space-y-4">
                  {showNameField && (
                    <div className="space-y-2">
                      <Label htmlFor="name" className="font-medium text-sm">
                        Name (optional)
                      </Label>
                      <Input
                        id="name"
                        type="text"
                        placeholder="Your name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={
                          validationErrors.name ? 'border-destructive' : ''
                        }
                      />
                      {validationErrors.name && (
                        <p className="text-destructive text-sm">
                          {validationErrors.name}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="email" className="font-medium text-sm">
                      Email address
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={
                        validationErrors.email ? 'border-destructive' : ''
                      }
                      required
                    />
                    {validationErrors.email && (
                      <p className="text-destructive text-sm">
                        {validationErrors.email}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {!isSuccess && (
            <div className="border-t bg-muted/30 px-6 py-4">
              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!isFormValid || isSubmitting}
                  className="min-w-[100px]"
                >
                  {isSubmitting ? 'Sending...' : 'Send Feedback'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export type { Sentiment };
