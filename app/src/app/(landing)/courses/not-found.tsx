import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Home, Search } from 'lucide-react';
import Link from 'next/link';

export default function CoursesNotFound() {
  return (
    <div className="container mx-auto flex min-h-[calc(100vh-200px)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
            <Search className="h-8 w-8 text-red-600 dark:text-red-400" />
          </div>
          <CardTitle className="font-bold text-2xl">No Courses Found</CardTitle>
          <CardDescription>
            We couldn't find any published courses at the moment. Please check
            back later or contact support.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col space-y-3">
          <Button asChild className="w-full">
            <Link href="/">
              <Home className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
          </Button>
          <Button variant="outline" asChild className="w-full">
            <Link href="/contact">
              <Search className="mr-2 h-4 w-4" />
              Contact Support
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
