'use server';

const courses = [
  {
    id: '1',
    categoryId: 1,
    slug: 'aws-solutions-architect',
    title: 'Ultimate AWS Certified Solutions Architect Associate',
    subtitle: 'Complete guide for 2024!',
    description:
      'Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!',
    status: 'PUBLISHED',
    price: 3499,
    discountPrice: 449,
    language: 'en',
    level: 'ALL_LEVELS',
    learningGoals: [],
    requirements: [],
    thumbnailUrl:
      'https://img-c.udemycdn.com/course/480x270/362328_91f3_10.jpg',
    rating: 4.7,
    reviews: 248488,
    instructors: [{ id: 'u1', name: 'Stephane Maarek' }],
  },
  {
    id: '2',
    categoryId: 1,
    slug: 'aws-cloud-practitioner',
    title: 'Ultimate AWS Certified Cloud Practitioner CLF-C02',
    subtitle: 'Master AWS Cloud Practitioner certification!',
    description:
      'Master AWS Cloud Practitioner certification with hands-on practice!',
    status: 'PUBLISHED',
    price: 3499,
    discountPrice: 449,
    language: 'en',
    level: 'ALL_LEVELS',
    learningGoals: [],
    requirements: [],
    thumbnailUrl:
      'https://img-c.udemycdn.com/course/480x270/3142166_a637_3.jpg',
    rating: 4.7,
    reviews: 237052,
    instructors: [{ id: 'u2', name: 'Stephane Maarek' }],
  },
  {
    id: '3',
    categoryId: 2,
    slug: 'python-developer',
    title: 'Complete Python Developer in 2024: Zero to Mastery',
    subtitle: 'Learn Python from scratch',
    description:
      'Learn Python from scratch with real-world projects and examples',
    status: 'PUBLISHED',
    price: 3499,
    discountPrice: 449,
    language: 'en',
    level: 'ALL_LEVELS',
    learningGoals: [],
    requirements: [],
    thumbnailUrl:
      'https://img-c.udemycdn.com/course/480x270/2473048_8255_5.jpg',
    rating: 4.6,
    reviews: 156734,
    instructors: [{ id: 'u3', name: 'Andrei Neagoie' }],
  },
];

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
