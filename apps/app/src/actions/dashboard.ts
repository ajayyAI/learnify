'use server';

import {
  dashboardAnalytics,
  mockCategories,
  mockCourses,
  mockUsers,
  recentEnrollments,
  recentUsers,
} from './mock2';

// API action to get dashboard analytics
export const getDashboardAnalytics = async () => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 500));

    return {
      status: 200,
      data: dashboardAnalytics,
    };
  } catch (_error) {
    return {
      status: 500,
      message: 'Failed to fetch dashboard analytics',
    };
  }
};

// API action to get recent users
export const getRecentUsers = async () => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 600));

    return {
      status: 200,
      data: recentUsers,
    };
  } catch (_error) {
    return {
      status: 500,
      message: 'Failed to fetch recent users',
    };
  }
};

// API action to get recent enrollments
export const getRecentEnrollments = async () => {
  try {
    await new Promise((resolve) => setTimeout(resolve, 700));

    return {
      status: 200,
      data: recentEnrollments,
    };
  } catch (_error) {
    return {
      status: 500,
      message: 'Failed to fetch recent enrollments',
    };
  }
};

export const getUsersData = async () => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return mockUsers;
};

export const getCategoriesData = async () => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return mockCategories;
};

export const getCoursesData = async () => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return mockCourses;
};
