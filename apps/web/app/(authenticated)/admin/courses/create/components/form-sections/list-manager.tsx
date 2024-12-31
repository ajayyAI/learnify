'use client';

import { useState } from 'react';
import { Button } from '@learnify/design-system/components/ui/button';
import { Card, CardContent } from '@learnify/design-system/components/ui/card';
import {
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@learnify/design-system/components/ui/form';
import { Input } from '@learnify/design-system/components/ui/input';
import { PlusCircle, X } from 'lucide-react';
import { type Control, type UseFormSetValue, type UseFormWatch } from 'react-hook-form';
import { type CourseFormValues } from '../types';

interface ListManagerProps {
  control: Control<CourseFormValues>;
  watch: UseFormWatch<CourseFormValues>;
  setValue: UseFormSetValue<CourseFormValues>;
  fieldName: 'requirements' | 'whatYouLearn';
  label: string;
  placeholder: string;
}

export function ListManager({
  control,
  watch,
  setValue,
  fieldName,
  label,
  placeholder,
}: ListManagerProps) {
  const [newItem, setNewItem] = useState('');

  const addItem = () => {
    if (!newItem.trim()) return;
    const currentItems = watch(fieldName) || [];
    setValue(fieldName, [...currentItems, newItem.trim()], {
      shouldValidate: true,
    });
    setNewItem('');
  };

  const removeItem = (index: number) => {
    const currentItems = watch(fieldName) || [];
    setValue(
      fieldName,
      currentItems.filter((_, i) => i !== index),
      { shouldValidate: true }
    );
  };

  return (
    <div className="space-y-6">
      <FormField
        control={control}
        name={fieldName}
        render={() => (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder={placeholder}
                      value={newItem}
                      onChange={(e) => setNewItem(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addItem();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addItem}
                    >
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {watch(fieldName)?.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between rounded-md border p-2"
                      >
                        <span>{item}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
