'use client';

import CourseCard from '@/components/global/course-card';
import { Loader } from '@/components/global/loader';
import { useCourses } from '@/hooks/courses';

const CourseList = () => {
  const { data, isLoading, error } = useCourses();

  if (isLoading) {
    return (
      <Loader loading={true}>
        <div />
      </Loader>
    );
  }

  if (error) {
    return <div>Error loading enrolled courses</div>;
  }

  const courses = data?.courses;
  if (!courses || courses.length === 0) {
    return <div>No enrolled courses found.</div>;
  }

  return (
    <div className="grid gap-5 py-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} />
      ))}
    </div>
  );
};

export default CourseList;
