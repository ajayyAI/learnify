import type { User } from '@learnify/types';
import { useQuery } from '@tanstack/react-query';

type AnalyticsData = {
  data: {
    activeUsers: { current: number };
    coursesCreated: { current: number };
    newEnrollments: { current: number };
    revenue: { current: number };
  };
  trends: {
    users: { value: number; positive: boolean };
    courses: { value: number; positive: boolean };
    enrollments: { value: number; positive: boolean };
    revenue: { value: number; positive: boolean };
  };
};

type EnrollmentData = Array<{
  name: string;
  value: number;
}>;

type UserTableData = User[];

type Enrollment = {
  id: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | undefined;
  };
  course: {
    id: string;
    title: string;
  };
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  enrolledAt: string;
};

export const useDashboardAnalytics = () => {
  return useQuery<AnalyticsData>({
    queryKey: ['dashboard-analytics'],
    queryFn: async () => ({
      data: {
        activeUsers: { current: 1245 },
        coursesCreated: { current: 42 },
        newEnrollments: { current: 187 },
        revenue: { current: 125000 },
      },
      trends: {
        users: { value: 12.5, positive: true },
        courses: { value: 8.2, positive: true },
        enrollments: { value: 15.3, positive: true },
        revenue: { value: 22.7, positive: true },
      },
    }),
  });
};

export const useEnrollmentChartData = () => {
  return useQuery<EnrollmentData>({
    queryKey: ['enrollment-chart'],
    queryFn: async () => [
      { name: 'Jan', value: 120 },
      { name: 'Feb', value: 210 },
      { name: 'Mar', value: 180 },
      { name: 'Apr', value: 250 },
      { name: 'May', value: 190 },
      { name: 'Jun', value: 220 },
      { name: 'Jul', value: 240 },
      { name: 'Aug', value: 260 },
      { name: 'Sep', value: 280 },
      { name: 'Oct', value: 300 },
      { name: 'Nov', value: 320 },
      { name: 'Dec', value: 350 },
    ],
  });
};

export const useUsersTable = () => {
  return useQuery<UserTableData>({
    queryKey: ['users-table'],
    queryFn: async () => [
      {
        id: '1',
        email: 'admin@example.com',
        name: 'Admin User',
        role: 'ADMIN',
        status: 'active',
        isActive: true,
        emailVerified: true,
        image: '/avatars/admin.png',
        updatedAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 30).toISOString(),
        enrollmentCount: 5,
        coursesCreated: 2,
      },
      {
        id: '2',
        email: 'instructor@example.com',
        name: 'Instructor Smith',
        role: 'INSTRUCTOR',
        status: 'active',
        isActive: true,
        emailVerified: true,
        image: '/avatars/instructor.png',
        updatedAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 15).toISOString(),
        enrollmentCount: 3,
        coursesCreated: 5,
      },
      {
        id: '3',
        email: 'student@example.com',
        name: 'Student Johnson',
        role: 'STUDENT',
        status: 'active',
        isActive: true,
        emailVerified: true,
        image: '/avatars/student.png',
        updatedAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 7).toISOString(),
        enrollmentCount: 2,
        coursesCreated: 0,
      },
      {
        id: '4',
        email: 'support@example.com',
        name: 'Support Team',
        role: 'SUPPORT',
        status: 'active',
        isActive: true,
        emailVerified: true,
        image: '/avatars/support.png',
        updatedAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 86400000 * 60).toISOString(),
        enrollmentCount: 0,
        coursesCreated: 0,
      },
    ],
  });
};

export const useRecentEnrollments = () => {
  return useQuery<{ data: Enrollment[] }>({
    queryKey: ['recent-enrollments'],
    queryFn: async () => ({
      data: [
        {
          id: '1',
          user: {
            id: '1',
            name: 'John Doe',
            email: 'john@example.com',
            image: '/avatars/john.png',
          },
          course: {
            id: '1',
            title: 'Introduction to React',
          },
          status: 'ACTIVE',
          enrolledAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        },
        {
          id: '2',
          user: {
            id: '2',
            name: 'Jane Smith',
            email: 'jane@example.com',
            image: '/avatars/jane.png',
          },
          course: {
            id: '2',
            title: 'Advanced TypeScript',
          },
          status: 'ACTIVE',
          enrolledAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        },
        {
          id: '3',
          user: {
            id: '3',
            name: 'Bob Johnson',
            email: 'bob@example.com',
            image: '/avatars/bob.png',
          },
          course: {
            id: '3',
            title: 'Node.js Fundamentals',
          },
          status: 'COMPLETED',
          enrolledAt: new Date(Date.now() - 86400000 * 15).toISOString(),
        },
      ],
    }),
  });
};
