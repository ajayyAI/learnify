import { getAllCourses } from '@/services';
import type { CourseQueryParams } from '@/types';
import { courses, lectureMockData } from './mock';

export const onGetCourses1 = async () => {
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

// TODO: need to use this in prod and remove the above after complete refactoring
export const onGetCourses = async (params?: CourseQueryParams) => {
  try {
    const response = await getAllCourses(params);
    if (response.error) {
      return {
        success: false,
        status: response.status,
        message: response.error,
      };
    }
    return {
      success: true,
      status: 200,
      data: response.data?.items || [],
      pagination: response.data?.pagination,
    };
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Failed to fetch categories';
    return {
      success: false,
      status: 500,
      message: errorMessage,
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
