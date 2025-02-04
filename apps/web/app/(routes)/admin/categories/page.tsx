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
  DialogClose,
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
import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  useTransition,
} from 'react';
import type * as React from 'react';

function CategoriesContent() {
  const searchParams = useSearchParams();
  const page = Number(searchParams.get('page')) || 1;
  const limit = 10;

  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] =
    useState<CourseCategory | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch] = useDebounce(searchQuery, 300);
  const [isPending, startTransition] = useTransition();
  const [isDeleting, setIsDeleting] = useState(false);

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
        toast.error('Failed to fetch categories');
      } finally {
        setIsLoading(false);
      }
    },
    [page]
  );

  useEffect(() => {
    startTransition(() => {
      fetchCategories({ search: debouncedSearch });
    });
  }, [fetchCategories, debouncedSearch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const optimisticCategory: CourseCategory = {
        id: selectedCategory?.id || -1,
        name: formData.name,
        description: formData.description,
      };

      if (selectedCategory) {
        setCategories((prev) =>
          prev.map((cat) =>
            cat.id === selectedCategory.id ? optimisticCategory : cat
          )
        );
        const response = await updateCategory(selectedCategory.id, formData);
        if (!response.success) throw new Error('Update failed');
        toast.success('Category updated successfully');
      } else {
        setCategories((prev) => [...prev, optimisticCategory]);
        const response = await createCategory(formData);
        if (!response.success) throw new Error('Creation failed');
        toast.success('Category created successfully');
      }
      setIsDialogOpen(false);
      fetchCategories();
    } catch (_error) {
      toast.error('Failed to save category');
      fetchCategories();
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedCategory) return;
    setIsDeleting(true);
    try {
      setCategories((prev) =>
        prev.filter((cat) => cat.id !== selectedCategory.id)
      );
      const response = await deleteCategory(selectedCategory.id);
      if (!response.success) throw new Error('Deletion failed');
      toast.success('Category deleted successfully');
      setIsDeleteDialogOpen(false);
    } catch (_error) {
      toast.error('Failed to delete category');
      fetchCategories();
    } finally {
      setIsDeleting(false);
      setSelectedCategory(null);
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

  const openDeleteDialog = (category: CourseCategory) => {
    setSelectedCategory(category);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="font-bold text-2xl">Categories</h1>
        <div className="flex items-center gap-4">
          <div className="relative w-72">
            <Search className="absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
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
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-8">
            <p className="text-muted-foreground">No categories found</p>
            <Button
              variant="link"
              className="mt-2"
              onClick={() => openDialog()}
            >
              Create your first category
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-border rounded-lg border">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex items-center justify-between p-4 transition-colors hover:bg-accent/5"
              >
                <div className="space-y-1">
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
                    onClick={() => openDeleteDialog(category)}
                    aria-label={`Delete ${category.name}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedCategory ? 'Edit Category' : 'New Category'}
            </DialogTitle>
            <DialogDescription>
              {selectedCategory
                ? 'Update the category details below'
                : 'Fill in the details to create a new category'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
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
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Enter category description"
                maxLength={255}
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {selectedCategory ? 'Save Changes' : 'Create Category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the category "
              {selectedCategory?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Delete
            </Button>
          </DialogFooter>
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

export default function CategoriesPage() {
  return (
    <Suspense>
      <CategoriesContent />
    </Suspense>
  );
}
