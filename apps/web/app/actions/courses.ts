'use server';

import { fetchClient } from '@/lib/http/fetch-client';

export async function getCategories() {
  return await fetchClient('/api/v1/categories');
}
