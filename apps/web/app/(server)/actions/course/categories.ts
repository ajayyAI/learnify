'use server';

import { http } from '@/lib/http/fetch-client';

export const getCategories = async () => {
  return await http.get('/api/v1/categories');
};
