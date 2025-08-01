import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Mail, MessageSquare } from 'lucide-react';
import Link from 'next/link';

/**
 * Admin Support Overview Page
 * Provides navigation to contact messages and feedback
 */
export default function SupportPage() {
  return (
    <div className="mx-auto w-full max-w-[100rem] space-y-6 p-4 md:p-6">
      <div className="space-y-2">
        <h1 className="font-bold text-2xl md:text-3xl">Support</h1>
        <p className="text-muted-foreground">
          Manage contact messages and feedback submissions from users.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="transition-colors hover:bg-muted/50">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-100 p-2 dark:bg-blue-900/20">
                <Mail className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-lg">Contact Messages</CardTitle>
                <CardDescription>
                  View and manage messages from the contact form
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Messages submitted through the contact form on your website.
                Mark messages as read to keep track of what you've reviewed.
              </p>
              <Button asChild className="w-full">
                <Link href="/dashboard/support/contact">
                  View Contact Messages
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="transition-colors hover:bg-muted/50">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-100 p-2 dark:bg-green-900/20">
                <MessageSquare className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <CardTitle className="text-lg">Feedback</CardTitle>
                <CardDescription>
                  Review user feedback and suggestions
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-muted-foreground text-sm">
                Feedback submissions from users including sentiment analysis and
                metadata. Use this to improve your platform.
              </p>
              <Button asChild className="w-full">
                <Link href="/dashboard/support/feedback">View Feedback</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
