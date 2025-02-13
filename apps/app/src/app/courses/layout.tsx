import type * as React from 'react';

const CoursesPageLayout = ({ children }: { children: React.ReactNode }) => {
  return <div className="container relative flex flex-col">{children}</div>;
};

export default CoursesPageLayout;
