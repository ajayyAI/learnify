'use server';

import { courses } from './mock';

export const onGetCourses = async () => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    if (courses && courses.length > 0) {
      return { status: 200, courses };
    }

    return {
      status: 404,
      message: 'No courses found',
    };
  } catch (_error) {
    return {
      status: 400,
      message: 'Oops! Something went wrong',
    };
  }
};

export const onGetCourse = async (slug: string) => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const course = courses.find((c) => c.slug === slug);

    if (course) {
      return { status: 200, course };
    }

    return {
      status: 404,
      message: 'Course not found',
    };
  } catch (_error) {
    return {
      status: 400,
      message: 'Oops! Something went wrong',
    };
  }
};
