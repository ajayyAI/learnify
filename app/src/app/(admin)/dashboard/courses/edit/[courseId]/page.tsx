import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function EditCoursePage() {
  return (
    <div className="container mx-auto p-6">
      <h1 className="mb-6 font-bold text-2xl">Edit Course</h1>

      <div className="max-w-2xl space-y-4">
        <div>
          <Label htmlFor="title">Course Title</Label>
          <Input id="title" defaultValue="Introduction to Next.js" />
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            defaultValue="Learn how to build modern web applications with Next.js"
            rows={4}
          />
        </div>

        <div>
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
            defaultValue="DRAFT"
          >
            <option value="DRAFT">Draft</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <div className="pt-4">
          <Button>Save Changes</Button>
        </div>
      </div>
    </div>
  );
}
