'use client';
import { useMobileViewport } from '@/components/global/feedback/use-mobile-viewport';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/components/ui/sonner';
import { Textarea } from '@/components/ui/textarea';
import { submitFeedback } from '@/services/support-service';
import { Check, MessageCircleMore } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';
import { FeedbackFormSchema, type FeedbackFormValues } from './feedback.schema';

type Sentiment = '😡' | '☹️' | '😐' | '😊' | '😍';
type Step = 1 | 2 | 'success';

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
  showEmojis?: boolean;
  collectEmail?: boolean;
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

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: <explanation>
export function Feedback({
  open,
  onOpenChange,
  hideButton = false,
  title = "What's your feedback?",
  buttonTitle = 'Feedback',
  placeholder = 'Ideas to improve the product...',
  collectEmail = true,
  showNameField = false,
  mode = 'button',
}: FeedbackProps = {}) {
  // -----------------------------
  // State management
  // -----------------------------
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [sentiment, setSentiment] = useState<Sentiment | null>(null);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {}
  );

  // Mobile viewport handling
  const { isKeyboardOpen } = useMobileViewport();

  // Scroll to active input when keyboard opens on mobile
  useEffect(() => {
    if (isKeyboardOpen && typeof window !== 'undefined') {
      const activeElement = document.activeElement;
      if (
        activeElement &&
        (activeElement.tagName === 'INPUT' ||
          activeElement.tagName === 'TEXTAREA')
      ) {
        setTimeout(() => {
          activeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
      }
    }
  }, [isKeyboardOpen]);

  // Sync external open state
  useEffect(() => {
    if (open !== undefined) {
      setIsOpen(open);
    }
  }, [open]);
  const handleSubmit = () => {
    // Reset previous validation errors
    setValidationErrors({});

    try {
      const metadata = collectMetadata();

      // Prepare feedback data
      const feedbackData = {
        sentiment: sentiment || undefined,
        message,
        email,
        name: name || undefined,
        metadata,
      };

      // Validate the data
      const result = FeedbackFormSchema.safeParse(feedbackData);

      if (!result.success) {
        // Extract and set validation errors
        const formattedErrors: ValidationErrors = {};
        result.error.errors.forEach((error) => {
          const path = error.path[0] as keyof FeedbackFormValues;
          formattedErrors[path] = error.message;
        });

        setValidationErrors(formattedErrors);
        return;
      }

      setIsSubmitting(true);

      submitFeedback(result.data)
        .then((response) => {
          if (response.success) {
            setStep('success');
          } else {
            toast.error('Failed to submit feedback. Please try again.');
          }
        })
        .catch((error) => {
          toast.error('Something went wrong. Please try again later.');
          // biome-ignore lint/suspicious/noConsole: off
          console.error('Feedback submission error:', error);
        })
        .finally(() => {
          setIsSubmitting(false);
        });
    } catch (error) {
      toast.error('Something went wrong. Please try again later.');
      // biome-ignore lint/suspicious/noConsole: off
      console.error('Feedback validation error:', error);
      setIsSubmitting(false);
    }
  };

  // -----------------------------
  // Utility: Can proceed to next step
  // -----------------------------
  const canProceed = sentiment && message.trim().length >= 10;

  // -----------------------------
  // Render UI
  // -----------------------------
  return (
    <>
      {mode === 'button' ? (
        <>
          {!hideButton && (
            <Button
              onClick={() => {
                setStep(1);
                setSentiment(null);
                setMessage('');
                setEmail('');
                setIsOpen(true);
                onOpenChange?.(true);
              }}
              variant="outline"
              className="group inline-flex cursor-pointer items-center justify-center"
              data-aria-hidden="false"
            >
              <MessageCircleMore className="group-hover:-rotate-12 group-hover:-translate-y-[2px] h-4 w-4 origin-bottom-left transition-all duration-300" />
              <span>{buttonTitle}</span>
            </Button>
          )}

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTitle className="sr-only">{title}</DialogTitle>
            <DialogContent
              className={`overflow-y-auto p-4 pb-1 sm:max-w-[425px] sm:p-5 ${isKeyboardOpen ? 'max-h-[60vh]' : 'max-h-[90vh]'}`}
            >
              {step !== 'success' ? (
                <>
                  <div className="flex flex-col space-y-1.5 text-center sm:text-left">
                    <h2 className="font-semibold text-lg leading-none tracking-tight">
                      {step === 1 && title}
                    </h2>
                    <p className="sr-only">
                      Share your feedback about this product
                    </p>
                  </div>
                  <div className="py-2 sm:py-4">
                    {step === 1 && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Textarea
                            id="message"
                            placeholder={placeholder}
                            value={message}
                            onChange={(
                              e: React.ChangeEvent<HTMLTextAreaElement>
                            ) => setMessage(e.target.value)}
                            className={`flex min-h-[80px] w-full resize-none rounded-md border ${validationErrors.message ? 'border-destructive' : 'border-input'} bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[100px]`}
                          />
                          {validationErrors.message && (
                            <p className="mt-1 text-destructive text-sm">
                              {validationErrors.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <div className="mb-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                            {(['😡', '☹️', '😐', '😊', '😍'] as const).map(
                              (emoji) => (
                                <Button
                                  key={emoji}
                                  onClick={() => setSentiment(emoji)}
                                  className={`inline-flex items-center justify-center rounded-md font-medium text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
                                    sentiment === emoji
                                      ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                      : 'bg-transparent hover:bg-accent hover:text-accent-foreground'
                                  } h-10 w-10 p-0 sm:h-8 sm:w-8`}
                                >
                                  <span className="text-lg sm:text-base">
                                    {emoji}
                                  </span>
                                </Button>
                              )
                            )}
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <Button
                            onClick={() => setStep(2)}
                            disabled={!canProceed}
                            className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-6 py-2 font-medium text-primary-foreground text-sm ring-offset-background transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 sm:h-10 sm:px-4"
                          >
                            Next
                          </Button>
                        </div>
                      </div>
                    )}
                    {step === 2 && (
                      <div className="space-y-4">
                        <div className="space-y-3">
                          {showNameField && (
                            <div className="space-y-2">
                              <Label
                                htmlFor="name"
                                className="font-medium text-muted-foreground text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                              >
                                Your name (optional)
                              </Label>
                              <Input
                                id="name"
                                type="text"
                                placeholder="Your name"
                                value={name}
                                onChange={(
                                  e: React.ChangeEvent<HTMLInputElement>
                                ) => setName(e.target.value)}
                                className={`flex h-11 w-full rounded-md border ${validationErrors.name ? 'border-destructive' : 'border-input'} bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:font-medium file:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10`}
                              />
                              {validationErrors.name && (
                                <p className="mt-1 text-destructive text-sm">
                                  {validationErrors.name}
                                </p>
                              )}
                            </div>
                          )}
                          <div className="space-y-2">
                            <Label
                              htmlFor="email"
                              className="font-medium text-muted-foreground text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                            >
                              Your email address
                            </Label>
                            <Input
                              id="email"
                              type="email"
                              placeholder="your@email.com"
                              value={email}
                              onChange={(
                                e: React.ChangeEvent<HTMLInputElement>
                              ) => setEmail(e.target.value)}
                              className={`flex h-11 w-full rounded-md border ${validationErrors.email ? 'border-destructive' : 'border-input'} bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:font-medium file:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10`}
                              required
                            />
                            {validationErrors.email && (
                              <p className="mt-1 text-destructive text-sm">
                                {validationErrors.email}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
                          <Button
                            onClick={() => setStep(1)}
                            variant="outline"
                            className="inline-flex h-11 w-full items-center justify-center rounded-md border border-input bg-background px-4 py-2 font-medium text-sm ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 sm:h-10 sm:w-auto"
                          >
                            Back
                          </Button>
                          <Button
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                            className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground text-sm ring-offset-background transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 sm:h-10 sm:w-auto"
                          >
                            {isSubmitting ? 'Sending...' : 'Send Feedback'}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex flex-col space-y-1.5 text-center sm:text-left">
                    <p className="sr-only">Feedback submission confirmation</p>
                  </div>
                  <div className="flex flex-col items-center justify-center py-8 pb-10 text-center sm:py-10 sm:pb-14">
                    <div className="mb-4 rounded-full bg-primary/10 p-3">
                      <Check className="zoom-in h-6 w-6 animate-in text-primary duration-300" />
                    </div>
                    <h3 className="mb-1 font-medium text-base sm:text-lg">
                      Thanks for your feedback!
                    </h3>
                    <p className="text-muted-foreground text-sm">
                      {email ? "We'll get back to you soon." : ''}
                    </p>
                  </div>
                </>
              )}
            </DialogContent>
          </Dialog>
        </>
      ) : (
        // Inline mode
        <div className="flex w-full flex-col items-center">
          <div className="flex flex-col items-center space-y-2 px-6 py-4">
            {step !== 'success' && (
              <>
                <span className="mb-1 font-medium text-base text-muted-foreground">
                  {title}
                </span>
                <div className="flex items-center gap-2">
                  {(['😡', '☹️', '😐', '😊', '😍'] as const).map((emoji) => (
                    <Button
                      key={emoji}
                      onClick={() => setSentiment(emoji)}
                      className={`inline-flex items-center justify-center rounded-md font-medium text-sm ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${
                        sentiment === emoji
                          ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                          : 'bg-transparent hover:bg-accent hover:text-accent-foreground'
                      } h-8 w-8 p-0`}
                    >
                      {emoji}
                    </Button>
                  ))}
                </div>
              </>
            )}
          </div>
          {
            // Show input and submit after emoji selection, or thank you after submit}
            step !== 'success' && sentiment && (
              <div className="mt-4 flex w-full max-w-md flex-col items-center gap-4">
                <div className="flex w-full max-w-md flex-col gap-2">
                  <Textarea
                    id="message"
                    placeholder={placeholder}
                    value={message}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setMessage(e.target.value)
                    }
                    className={`flex min-h-[100px] w-full resize-none rounded-md border ${validationErrors.message ? 'border-destructive' : 'border-input'} bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50`}
                  />
                  {validationErrors.message && (
                    <p className="mt-1 text-destructive text-sm">
                      {validationErrors.message}
                    </p>
                  )}
                  {showNameField && (
                    <>
                      <Input
                        id="name"
                        type="text"
                        placeholder="Your name (optional)"
                        value={name}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setName(e.target.value)
                        }
                        className={`flex h-10 w-full rounded-md border ${validationErrors.name ? 'border-destructive' : 'border-input'} bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:font-medium file:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50`}
                      />
                      {validationErrors.name && (
                        <p className="mt-1 text-destructive text-sm">
                          {validationErrors.name}
                        </p>
                      )}
                    </>
                  )}
                  {collectEmail && (
                    <>
                      <Input
                        id="email"
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                          setEmail(e.target.value)
                        }
                        className={`flex h-10 w-full rounded-md border ${validationErrors.email ? 'border-destructive' : 'border-input'} bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:font-medium file:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50`}
                        required
                      />
                      {validationErrors.email && (
                        <p className="mt-1 text-destructive text-sm">
                          {validationErrors.email}
                        </p>
                      )}
                    </>
                  )}
                </div>
                <div className="flex w-full justify-end gap-2 ">
                  <Button
                    onClick={() => {
                      setSentiment(null);
                      setMessage('');
                      setEmail('');
                      setStep(1);
                    }}
                    className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 font-medium text-sm ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    type="button"
                    variant="outline"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                    className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground text-sm ring-offset-background transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {isSubmitting ? 'Sending...' : 'Send Feedback'}
                  </Button>
                </div>
              </div>
            )
          }
          {step === 'success' && (
            <div className="mt-4 flex w-full max-w-md flex-col items-center">
              <div className="mb-4 rounded-full bg-primary/10 p-3">
                <Check className="zoom-in h-6 w-6 animate-in text-primary duration-300" />
              </div>
              <h3 className="mb-1 font-medium">Thanks for your feedback!</h3>
              <p className="text-muted-foreground text-sm">
                {email ? "We'll get back to you soon." : ''}
              </p>
            </div>
          )}
        </div>
      )}
    </>
  );
}

export type { Sentiment };
