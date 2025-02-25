'use server';

import { courses, lectureMockData } from './mock';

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

export const onGetLectureDetails = async (lectureId: string) => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const lecture = lectureMockData.find((l) => l.id === lectureId);

    if (lecture) {
      return { status: 200, lecture };
    }

    return {
      status: 404,
      message: 'Lecture not found',
    };
  } catch (_error) {
    return {
      status: 400,
      message: 'Oops! Something went wrong',
    };
  }
};

export const onGetEnrolledCourses = async () => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const enrolledCourses = courses.slice(0, 2);
    if (enrolledCourses && enrolledCourses.length > 0) {
      return { status: 200, courses: enrolledCourses };
    }
    return {
      status: 404,
      message: 'No enrolled courses found',
    };
  } catch (_error) {
    return {
      status: 400,
      message: 'Oops! Something went wrong',
    };
  }
};
