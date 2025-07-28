'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ArrowLeft, FileText, Video } from 'lucide-react';

interface EmptyStateProps {
  onGoToCurriculum?: () => void;
}

export function EmptyState({ onGoToCurriculum }: EmptyStateProps) {
  return (
    <div className="space-y-6">
      <Card className="border-2 border-dashed">
        <CardHeader className="pb-4 text-center">
          <CardTitle className="text-xl">Upload Course Content</CardTitle>
          <CardDescription>
            Select a lesson from the course structure to upload its content
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center space-x-3">
                  <div className="rounded-lg bg-blue-50 p-3">
                    <Video size={24} className="text-blue-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Video Lessons</CardTitle>
                    <CardDescription>
                      Upload videos with automatic processing
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center space-x-3">
                  <div className="rounded-lg bg-green-50 p-3">
                    <FileText size={24} className="text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Article Lessons</CardTitle>
                    <CardDescription>
                      Create rich text content with formatting
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          </div>

          {onGoToCurriculum && (
            <div className="mt-6 text-center">
              <p className="mb-4 text-muted-foreground text-sm">
                Need to add more lessons to your course?
              </p>
              <Button
                variant="outline"
                onClick={onGoToCurriculum}
                className="flex items-center gap-2"
              >
                <ArrowLeft size={16} />
                Go to Curriculum Step
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
