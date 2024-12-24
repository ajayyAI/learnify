export const Stats = () => {
  const stats = [
    {
      value: '10K+',
      label: 'Active Students',
    },
    {
      value: '100+',
      label: 'Expert Instructors',
    },
    {
      value: '95%',
      label: 'Success Rate',
    },
    {
      value: '200+',
      label: 'Course Library',
    },
  ];

  return (
    <section className="w-full bg-background py-12 md:py-24 lg:py-32">
      <div className="container px-4 md:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center justify-center space-y-2 text-center"
            >
              <div className="text-3xl font-bold text-orange-500 sm:text-4xl">
                {stat.value}
              </div>
              <p className="text-sm font-medium text-gray-400 sm:text-base">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
