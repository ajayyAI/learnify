'use client';

import {
  type CategoryParams,
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '@/app/(server)/actions/course/categories';
import { Pagination } from '@/components/pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@learnify/design-system/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@learnify/design-system/components/ui/dialog';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import { toast } from '@learnify/design-system/components/ui/sonner';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import type { CourseCategory } from '@learnify/types';
import { Loader2, Pencil, PlusIcon, Search, Trash2 } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import type * as React from 'react';

export default function CategoriesPage() {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get('page')) || 1;
  const limit = 10;

  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] =
    useState<CourseCategory | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch] = useDebounce(searchQuery, 300);
  const [isPending, startTransition] = useTransition();

  // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
  const fetchCategories = useCallback(
    async (params: CategoryParams = {}) => {
      try {
        const response = await getCategories({
          page,
          limit,
          ...params,
        });
        if (response.success && response.data) {
          setCategories(response.data.items);
          if (response.meta.pagination) {
            setTotalPages(response.meta.pagination.totalPages);
          }
        } else {
          throw new Error('Failed to fetch categories');
        }
      } catch (_error) {
        toast('Failed to fetch categories');
      } finally {
        setIsLoading(false);
      }
    },
    [page, limit, toast]
  );

  useEffect(() => {
    startTransition(() => {
      fetchCategories({ search: debouncedSearch });
    });
  }, [fetchCategories, debouncedSearch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Optimistic update
      const optimisticCategory: CourseCategory = {
        id: selectedCategory?.id || -1,
        name: formData.name,
        description: formData.description,
      };

      if (selectedCategory) {
        // Update optimistically
        setCategories((prev) =>
          prev.map((cat) =>
            cat.id === selectedCategory.id ? optimisticCategory : cat
          )
        );
        const response = await updateCategory(selectedCategory.id, formData);
        if (response.success) {
          toast('Category updated successfully');
        } else {
          throw new Error('Update failed');
        }
      } else {
        // Add optimistically
        setCategories((prev) => [...prev, optimisticCategory]);
        const response = await createCategory(formData);
        if (response.success) {
          toast('Category updated successfully');
        } else {
          throw new Error('Creation failed');
        }
      }
      setIsDialogOpen(false);
      fetchCategories(); // Refresh to get actual data
    } catch (_error) {
      toast('Failed to save category');
      fetchCategories(); // Revert optimistic update on error
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this category?')) return;
    try {
      // Optimistic delete
      setCategories((prev) => prev.filter((cat) => cat.id !== id));
      const response = await deleteCategory(id);
      if (response.success) {
        toast('Category deleted successfully');
      } else {
        throw new Error('Deletion failed');
      }
    } catch (_error) {
      toast('Failed to delete category');
      fetchCategories(); // Revert optimistic delete on error
    }
  };

  const openDialog = (category?: CourseCategory) => {
    setSelectedCategory(category || null);
    setFormData({
      name: category?.name || '',
      description: category?.description || '',
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-2xl">Categories</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-gray-500" />
            <Input
              placeholder="Search categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          <Button onClick={() => openDialog()}>
            <PlusIcon className="mr-2 h-4 w-4" />
            Add Category
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {isLoading || isPending ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
          </div>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-8">
            <p className="text-gray-500">No categories found</p>
            <Button
              variant="link"
              className="mt-2"
              onClick={() => openDialog()}
            >
              Create your first category
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:bg-accent/5"
              >
                <div>
                  <h3 className="font-medium">{category.name}</h3>
                  {category.description && (
                    <p className="text-muted-foreground text-sm">
                      {category.description}
                    </p>
                  )}
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openDialog(category)}
                    aria-label={`Edit ${category.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(category.id)}
                    aria-label={`Delete ${category.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedCategory ? 'Edit Category' : 'Add Category'}
            </DialogTitle>
            <DialogDescription>
              {selectedCategory
                ? 'Update the category details below'
                : 'Fill in the details to create a new category'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Enter category name"
                maxLength={50}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Enter category description"
                maxLength={255}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {selectedCategory ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {!isLoading && categories.length > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          hasNextPage={page < totalPages}
          hasPreviousPage={page > 1}
        />
      )}
    </div>
  );
}
