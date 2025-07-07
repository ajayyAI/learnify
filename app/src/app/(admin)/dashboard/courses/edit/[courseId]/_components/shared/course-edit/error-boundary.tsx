import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCcw } from 'lucide-react';
import type React from 'react';
import { Component, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: string | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: Error, retry: () => void) => ReactNode;
  onError?: (error: Error, errorInfo: string) => void;
}

export class CourseEditErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // biome-ignore lint/suspicious/noConsole: <explanation>
    console.error('CourseEditErrorBoundary caught an error:', error, errorInfo);

    this.setState({
      errorInfo: errorInfo.componentStack || null,
    });

    // Call the onError callback if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo.componentStack || '');
    }
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.handleRetry);
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="container mx-auto max-w-2xl px-6">
            <Alert className="border-destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Course Editor Error</AlertTitle>
              <AlertDescription className="mt-2">
                <div className="space-y-4">
                  <p>
                    Something went wrong while loading the course editor. This
                    might be due to:
                  </p>
                  <ul className="list-inside list-disc space-y-1 text-sm">
                    <li>Network connectivity issues</li>
                    <li>Invalid course data format</li>
                    <li>Permission restrictions</li>
                    <li>Server-side errors</li>
                  </ul>

                  <div className="rounded bg-muted p-3 font-mono text-sm">
                    {this.state.error.message}
                  </div>

                  {process.env.NODE_ENV === 'development' &&
                    this.state.errorInfo && (
                      <details className="text-xs">
                        <summary className="cursor-pointer font-medium">
                          Technical Details (Development Only)
                        </summary>
                        <pre className="mt-2 overflow-auto rounded bg-muted p-2 text-xs">
                          {this.state.errorInfo}
                        </pre>
                      </details>
                    )}

                  <div className="flex gap-3">
                    <Button
                      onClick={this.handleRetry}
                      variant="outline"
                      size="sm"
                    >
                      <RefreshCcw className="mr-2 h-4 w-4" />
                      Try Again
                    </Button>
                    <Button
                      onClick={() => {
                        window.location.href = '/dashboard/courses';
                      }}
                      variant="outline"
                      size="sm"
                    >
                      Back to Courses
                    </Button>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Form step wrapper component for handling step-specific errors
interface FormStepWrapperProps {
  children: ReactNode;
  onError: (error: Error) => void;
}

export function FormStepWrapper({ children, onError }: FormStepWrapperProps) {
  return (
    <CourseEditErrorBoundary
      onError={(error, errorInfo) => {
        // biome-ignore lint/suspicious/noConsole: <explanation>
        console.error('Form step error:', error, errorInfo);
        onError(error);
      }}
      fallback={(error, retry) => (
        <Alert className="border-destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Form Step Error</AlertTitle>
          <AlertDescription>
            <div className="space-y-3">
              <p>There was an error rendering this form step:</p>
              <div className="rounded bg-muted p-2 font-mono text-sm">
                {error.message}
              </div>
              <Button onClick={retry} variant="outline" size="sm">
                <RefreshCcw className="mr-2 h-4 w-4" />
                Retry
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
    >
      {children}
    </CourseEditErrorBoundary>
  );
}
