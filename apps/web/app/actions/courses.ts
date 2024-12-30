'use server';

import { fetchClient } from '@/lib/http/fetch-client';

export async function createCourse(data: any) {
  return fetchClient('/api/v1/courses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateCourse(courseId: string, data: any) {
  return fetchClient(`/api/v1/courses/${courseId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function publishCourse(courseId: string) {
  return fetchClient(`/api/v1/courses/${courseId}/publish`, {
    method: 'PATCH',
  });
}

export async function unpublishCourse(courseId: string) {
  return fetchClient(`/api/v1/courses/${courseId}/unpublish`, {
    method: 'PATCH',
  });
}

export async function deleteCourse(courseId: string) {
  return fetchClient(`/api/v1/courses/${courseId}`, {
    method: 'DELETE',
  });
}

export async function getCategories() {
  return fetchClient('/api/v1/categories');
}

export async function getCourse(courseId: string) {
  return fetchClient(`/api/v1/courses/${courseId}`);
}
