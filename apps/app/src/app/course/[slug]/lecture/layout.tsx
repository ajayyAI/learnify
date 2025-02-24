import type * as React from 'react';

const LecturePageLayout = ({ children }: { children: React.ReactNode }) => {
  return <div className="relative flex flex-col">{children}</div>;
};

export default LecturePageLayout;
