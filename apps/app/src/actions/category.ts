import { mockCategories } from './mock2';

export const addCategory = async (
  data: Omit<
    (typeof mockCategories)[0],
    'id' | 'courseCount' | 'createdAt' | 'updatedAt'
  >
) => {
  await new Promise((resolve) => setTimeout(resolve, 800));

  // Simulate API response
  const newCategory = {
    ...data,
    id: `cat-${Date.now()}`,
    courseCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return {
    success: true,
    data: newCategory,
    error: null,
    meta: {
      requestId: `req-${Date.now()}`,
      processingTime: 235,
    },
  };
};

export const editCategory = async (
  id: string,
  data: Partial<
    Omit<
      (typeof mockCategories)[0],
      'id' | 'courseCount' | 'createdAt' | 'updatedAt'
    >
  >
) => {
  await new Promise((resolve) => setTimeout(resolve, 800));

  // Simulate finding category by id
  const category = mockCategories.find((cat) => cat.id === id);
  if (!category) {
    return {
      success: false,
      data: null,
      error: {
        code: 'CATEGORY_NOT_FOUND',
        message: 'Category not found',
      },
      meta: {
        requestId: `req-${Date.now()}`,
        processingTime: 124,
      },
    };
  }

  // Simulate updating category
  const updatedCategory = {
    ...category,
    ...data,
    updatedAt: new Date().toISOString(),
  };

  return {
    success: true,
    data: updatedCategory,
    error: null,
    meta: {
      requestId: `req-${Date.now()}`,
      processingTime: 189,
    },
  };
};

export const getCategoriesData = async () => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return mockCategories;
};
