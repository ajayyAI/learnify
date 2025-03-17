import type {
  ContentState,
  ContentType,
  CourseLevel,
  TCourse,
} from '@learnify/types';

export const courses: TCourse[] = [
  {
    id: '1',
    categoryId: 1,
    category: {
      id: 1,
      name: 'AWS',
      slug: 'aws',
    },
    slug: 'aws-solutions-architect',
    title: 'Ultimate AWS Certified Solutions Architect Associate',
    subtitle: 'Complete guide for 2024!',
    description:
      'Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>',
    status: 'PUBLISHED' as ContentState,
    price: 3499,
    discountPrice: 449,
    language: 'en',
    level: 'ALL_LEVELS' as CourseLevel,
    learningGoals: [
      'Design and deploy scalable, secure, and efficient cloud architecture',
      'Choose the right AWS services for the right use cases',
      'Implement best practices for security, monitoring, and cost optimization',
    ],
    requirements: [
      'Basic knowledge of AWS services',
      'Understanding of cloud computing concepts',
      'No prior experience with AWS is required',
    ],
    thumbnail: {
      id: 'thumb-1',
      url: 'https://img-c.udemycdn.com/course/480x270/362328_91f3_10.jpg',
    },
    previewVideo: {
      id: 'pv-1',
      url: 'https://example.com/path/to/aws-solutions-architect-preview.mp4',
    },
    enrollmentCount: 2373,
    rating: 4.7,
    instructors: [
      {
        courseId: '1',
        instructorId: 'u1',
        featured: false,
        order: 0,
        instructor: {
          id: 'u1',
          name: 'Stephane Maarek',
          email: 'stephane@example.com',
          image: 'https://example.com/images/stephane.jpg',
          bio: 'Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>Pass the AWS Solutions Architect Associate Certification. Complete guide for 2024!<p>Learn how to design and deploy scalable, secure, and efficient cloud architecture. Master the fundamentals of AWS services, including compute, storage, networking, and database services. Explore various deployment models, including on-premises, multi-cloud, and hybrid. Understand security best practices, including access control, encryption, and compliance. Learn how to monitor and manage your cloud environment. And, gain hands-on experience by working through real-world scenarios and projects.</p>',
          headline: 'AWS Expert & Cloud Architect',
          social: {
            twitter: 'https://twitter.com/stephane',
            linkedin: 'https://linkedin.com/in/stephane',
          },
          website: 'https://stephane.example.com',
        },
      },
      {
        courseId: '1',
        instructorId: 'u2',
        featured: false,
        order: 1,
        instructor: {
          id: 'u2',
          name: 'Van Goriak',
          email: 'vangoriak@example.com',
          image: 'https://example.com/images/vangoriak.jpg',
          bio: '<p>DevOps specialist with expertise in Kubernetes and Terraform.</p>',
          headline: 'DevOps Specialist',
          social: {
            github: 'https://github.com/vangoriak',
          },
          website: 'https://vangoriak.example.com',
        },
      },
    ],
    sections: [
      {
        id: 's1',
        courseId: '1',
        title: 'Introduction & AWS Basics',
        description: undefined,
        position: '1',
        isPublished: true,
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-01-01T00:00:00.000Z'),
        contents: [
          {
            id: 'l1',
            title: 'Course Introduction',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: true,
            sectionId: 's1',
            position: '1',
            isPublished: true,
            isFree: true,
            duration: 86,
            videoId: null,
            isCompleted: true,
            resources: [
              {
                title: 'Slide Deck',
                url: 'https://example.com/downloads/slide-deck.pdf',
              },
              {
                title: 'Code Samples',
                url: 'https://example.com/downloads/code.zip',
              },
            ],
          },
          {
            id: 'l2',
            title: 'AWS Fundamentals',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: true,
            sectionId: 's1',
            position: '2',
            isPublished: true,
            isFree: true,
            duration: 802,
            videoId: null,
            isCompleted: true,
          },
          {
            id: 'l3',
            title: 'Course Syllabus',
            description: undefined,
            type: 'DOCUMENT' as ContentType,
            content: { text: '<p>Detailed course syllabus and resources.</p>' },
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: false,
            sectionId: 's1',
            position: '3',
            isPublished: true,
            isFree: true,
            duration: 230,
            videoId: null,
            isCompleted: false,
            resources: [
              {
                title: 'Code Samples',
                url: 'https://example.com/downloads/code.zip',
              },
            ],
          },
        ],
      },
      {
        id: 's2',
        courseId: '1',
        title: 'IAM & AWS CLI',
        description: undefined,
        position: '2',
        isPublished: true,
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-01-01T00:00:00.000Z'),
        contents: [
          {
            id: 'l9',
            title: 'IAM Introduction',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: false,
            sectionId: 's2',
            position: '1',
            isPublished: true,
            isFree: false,
            duration: 1078,
            videoId: null,
            isCompleted: false,
          },
          {
            id: 'l10',
            title: 'IAM Users & Groups',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: false,
            sectionId: 's2',
            position: '2',
            isPublished: true,
            isFree: false,
            duration: 1125,
            videoId: null,
            isCompleted: true,
          },
        ],
      },
    ],
    totalLectures: 85,
    totalDuration: 28740,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
    publishedAt: null,
    deletedAt: null,
    reviews: 1234,
  },
  {
    id: '2',
    categoryId: 1,
    category: {
      id: 1,
      name: 'AWS',
      slug: 'aws',
    },
    slug: 'aws-cloud-practitioner',
    title: 'Ultimate AWS Certified Cloud Practitioner CLF-C02',
    subtitle: 'Master AWS Cloud Practitioner certification!',
    description:
      'Master AWS Cloud Practitioner certification with hands-on practice!',
    status: 'PUBLISHED' as ContentState,
    price: 3499,
    discountPrice: 449,
    language: 'en',
    level: 'ALL_LEVELS' as CourseLevel,
    learningGoals: [
      'Understand the benefits of cloud computing',
      'Describe the different AWS services',
      'Identify the main security and architecture best practices',
    ],
    requirements: [
      'Basic knowledge of IT concepts',
      'No prior experience with AWS is required',
    ],
    thumbnail: {
      id: 'thumb-2',
      url: 'https://img-c.udemycdn.com/course/480x270/3142166_a637_3.jpg',
    },
    previewVideo: undefined,
    enrollmentCount: 0,
    rating: 4.7,
    instructors: [
      {
        courseId: '2',
        instructorId: 'u1',
        featured: false,
        order: 0,
        instructor: {
          id: 'u1',
          name: 'Stephane Maarek',
          email: 'stephane@example.com',
          image: 'https://example.com/images/stephane.jpg',
          bio: '<p>10+ years experience in cloud architecture. AWS Certified Solutions Architect Professional.</p>',
          headline: 'AWS Expert & Cloud Architect',
          social: {
            twitter: 'https://twitter.com/stephane',
            linkedin: 'https://linkedin.com/in/stephane',
          },
          website: 'https://stephane.example.com',
        },
      },
      {
        courseId: '2',
        instructorId: 'u2',
        featured: false,
        order: 1,
        instructor: {
          id: 'u2',
          name: 'Van Goriak',
          email: 'vangoriak@example.com',
          image: 'https://example.com/images/vangoriak.jpg',
          bio: '<p>DevOps specialist with expertise in Kubernetes and Terraform.</p>',
          headline: 'DevOps Specialist',
          social: {
            github: 'https://github.com/vangoriak',
          },
          website: 'https://vangoriak.example.com',
        },
      },
    ],
    sections: [
      {
        id: 's1',
        courseId: '2',
        title: 'Introduction & Cloud Computing Basics',
        description: undefined,
        position: '1',
        isPublished: true,
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-01-01T00:00:00.000Z'),
        contents: [
          {
            id: 'l1',
            title: 'Course Introduction',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: true,
            sectionId: 's1',
            position: '1',
            isPublished: true,
            isFree: true,
            duration: 86,
            videoId: null,
          },
          {
            id: 'l2',
            title: 'Cloud Computing Fundamentals',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: true,
            sectionId: 's1',
            position: '2',
            isPublished: true,
            isFree: true,
            duration: 802,
            videoId: null,
          },
        ],
      },
      {
        id: 's2',
        courseId: '2',
        title: 'IAM & AWS CLI',
        description: undefined,
        position: '2',
        isPublished: true,
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-01-01T00:00:00.000Z'),
        contents: [
          {
            id: 'l3',
            title: 'IAM Introduction',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: false,
            sectionId: 's2',
            position: '1',
            isPublished: true,
            isFree: false,
            duration: 1078,
            videoId: null,
          },
          {
            id: 'l4',
            title: 'IAM Users & Groups',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: false,
            sectionId: 's2',
            position: '2',
            isPublished: true,
            isFree: false,
            duration: 1125,
            videoId: null,
          },
        ],
      },
    ],
    totalLectures: 85,
    totalDuration: 28740,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
    publishedAt: null,
    deletedAt: null,
    reviews: 1234,
  },
  {
    id: '3',
    categoryId: 2,
    category: {
      id: 2,
      name: 'Programming',
      slug: 'programming',
    },
    slug: 'python-developer',
    title: 'Complete Python Developer in 2024: Zero to Mastery',
    subtitle: 'Learn Python from scratch',
    description:
      'Learn Python from scratch with real-world projects and examples',
    status: 'PUBLISHED' as ContentState,
    price: 3499,
    discountPrice: 449,
    language: 'en',
    level: 'ALL_LEVELS' as CourseLevel,
    learningGoals: [
      'Learn the basics of Python programming',
      'Understand object-oriented programming',
      'Build real-world projects with Python',
    ],
    requirements: ['No prior programming experience is required'],
    thumbnail: {
      id: 'thumb-3',
      url: 'https://img-c.udemycdn.com/course/480x270/2473048_8255_5.jpg',
    },
    previewVideo: undefined,
    enrollmentCount: 0,
    rating: 4.6,
    instructors: [
      {
        courseId: '3',
        instructorId: 'u3',
        featured: false,
        order: 0,
        instructor: {
          id: 'u3',
          name: 'Andrei Neagoie',
          email: 'andrei@example.com',
          image: 'https://example.com/images/andrei.jpg',
          bio: '<p>Full-stack developer with expertise in Python, JavaScript, and React.</p>',
          headline: 'Full-stack Developer & Educator',
          social: {
            twitter: 'https://twitter.com/andrei',
            linkedin: 'https://linkedin.com/in/andrei',
          },
          website: 'https://andrei.example.com',
        },
      },
      {
        courseId: '3',
        instructorId: 'u2',
        featured: false,
        order: 1,
        instructor: {
          id: 'u2',
          name: 'Van Goriak',
          email: 'vangoriak@example.com',
          image: 'https://example.com/images/vangoriak.jpg',
          bio: '<p>DevOps specialist with expertise in Kubernetes and Terraform.</p>',
          headline: 'DevOps Specialist',
          social: {
            github: 'https://github.com/vangoriak',
          },
          website: 'https://vangoriak.example.com',
        },
      },
    ],
    sections: [
      {
        id: 's1',
        courseId: '3',
        title: 'Introduction & Python Basics',
        description: undefined,
        position: '1',
        isPublished: true,
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-01-01T00:00:00.000Z'),
        contents: [
          {
            id: 'l1',
            title: 'Course Introduction',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: true,
            sectionId: 's1',
            position: '1',
            isPublished: true,
            isFree: true,
            duration: 86,
            videoId: null,
          },
          {
            id: 'l2',
            title: 'Python Fundamentals',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: true,
            sectionId: 's1',
            position: '2',
            isPublished: true,
            isFree: true,
            duration: 802,
            videoId: null,
          },
        ],
      },
      {
        id: 's2',
        courseId: '3',
        title: 'Python Data Structures & Algorithms',
        description: undefined,
        position: '2',
        isPublished: true,
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-01-01T00:00:00.000Z'),
        contents: [
          {
            id: 'l3',
            title: 'Lists & Tuples',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: false,
            sectionId: 's2',
            position: '1',
            isPublished: true,
            isFree: false,
            duration: 1078,
            videoId: null,
          },
          {
            id: 'l4',
            title: 'Dictionaries & Sets',
            description: undefined,
            type: 'VIDEO' as ContentType,
            content: undefined,
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T00:00:00.000Z'),
            isPreview: false,
            sectionId: 's2',
            position: '2',
            isPublished: true,
            isFree: false,
            duration: 1125,
            videoId: null,
          },
        ],
      },
    ],
    totalLectures: 85,
    totalDuration: 28740,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
    publishedAt: null,
    deletedAt: null,
    reviews: 1234,
  },
  {
    id: '4',
    categoryId: 1,
    category: {
      id: 1,
      name: 'AWS',
      slug: 'aws',
    },
    slug: 'aws-security-specialty',
    title: 'AWS Certified Security - Specialty (SCS-C01)',
    subtitle: 'Master AWS Security Specialty certification!',
    description:
      'Master AWS Security Specialty certification with hands-on practice!',
    status: 'PUBLISHED' as ContentState,
    price: 3499,
    discountPrice: 449,
    language: 'en',
    level: 'ALL_LEVELS' as CourseLevel,
    learningGoals: [
      'Design and implement secure architectures on AWS',
      'Implement security controls and compliance frameworks',
      'Develop security-focused applications',
    ],
    requirements: [
      'Basic knowledge of AWS services',
      'Understanding of security concepts',
      'No prior experience with AWS is required',
    ],
    thumbnail: {
      id: 'thumb-4',
      url: 'https://img-c.udemycdn.com/course/480x270/3142166_a637_3.jpg',
    },
    previewVideo: undefined,
    enrollmentCount: 0,
    rating: 4.7,
    instructors: [
      {
        courseId: '4',
        instructorId: 'u2',
        featured: false,
        order: 0,
        instructor: {
          id: 'u2',
          name: 'Van Goriak',
          email: 'vangoriak@example.com',
          image: 'https://example.com/images/vangoriak.jpg',
          bio: '<p>DevOps specialist with expertise in Kubernetes and Terraform.</p>',
          headline: 'DevOps Specialist',
          social: {
            github: 'https://github.com/vangoriak',
          },
          website: 'https://vangoriak.example.com',
        },
      },
    ],
    sections: [],
    totalLectures: 0,
    totalDuration: 0,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
    publishedAt: null,
    deletedAt: null,
    reviews: 1234,
  },
  {
    id: '5',
    categoryId: 2,
    category: {
      id: 2,
      name: 'Programming',
      slug: 'programming',
    },
    slug: 'javascript-developer',
    title: 'The Complete JavaScript Developer: 2024 Edition',
    subtitle: 'Master JavaScript from scratch',
    description:
      'Master JavaScript from scratch with real-world projects and examples',
    status: 'PUBLISHED' as ContentState,
    price: 3499,
    discountPrice: 449,
    language: 'en',
    level: 'ALL_LEVELS' as CourseLevel,
    learningGoals: [
      'Master the fundamentals of JavaScript',
      'Learn how to use JavaScript for web development',
      'Build real-world projects with JavaScript',
    ],
    requirements: [
      'Basic knowledge of HTML and CSS',
      'No prior experience with JavaScript is required',
    ],
    thumbnail: {
      id: 'thumb-5',
      url: 'https://img-c.udemycdn.com/course/480x270/3142166_a637_3.jpg',
    },
    previewVideo: undefined,
    enrollmentCount: 0,
    rating: 4.8,
    instructors: [
      {
        courseId: '5',
        instructorId: 'u3',
        featured: false,
        order: 0,
        instructor: {
          id: 'u3',
          name: 'Traversy Media',
          email: 'traversy@example.com',
          image: 'https://example.com/images/traversy.jpg',
          bio: '<p>Full-stack developer with expertise in JavaScript, React, and Node.js.</p>',
          headline: 'Web Developer & YouTube Educator',
          social: {
            twitter: 'https://twitter.com/traversymedia',
            github: 'https://github.com/traversymedia',
          },
          website: 'https://traversymedia.example.com',
        },
      },
    ],
    sections: [],
    totalLectures: 0,
    totalDuration: 0,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
    publishedAt: null,
    deletedAt: null,
    reviews: 0,
  },
];

export const lectureMockData = [
  {
    id: 'l1',
    title: 'Course Introduction',
    type: 'VIDEO' as ContentType,
    playbackId: 'abc123',
    playbackToken: 'token_xyz',
    thumbnailToken: 'thumb_token_123',
    poster: 'https://example.com/path/to/poster.jpg',
    duration: 300,
  },
  {
    id: 'l2',
    title: 'JavaScript Fundamentals',
    type: 'VIDEO' as ContentType,
    playbackId: 'def456',
    playbackToken: 'token_abc',
    thumbnailToken: 'thumb_token_456',
    poster: 'https://example.com/path/to/poster2.jpg',
    duration: 400,
  },
  {
    id: 'l3',
    title: 'Object-Oriented Programming',
    type: 'DOCUMENT' as ContentType,
    content: {
      text: `
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
        <h1>Object-Oriented Programming</h1>
        <p>
          Object-oriented programming (OOP) is a programming paradigm that uses objects and classes to organize and structure code.
          OOP allows developers to create reusable code and model real-world objects and systems.
        </p>
        <ul>
          <li>Classes and objects</li>
          <li>Inheritance</li>
          <li>Polymorphism</li>
          <li>Encapsulation</li>
        </ul>
        <p>
          In this lecture, we will cover the basics of object-oriented programming and how to use it to write more efficient and maintainable code.
        </p>
      `,
    },
    duration: 500,
    resources: [
      {
        title: 'Slide Deck',
        url: 'https://example.com/downloads/slide-deck.pdf',
      },
      { title: 'Code Samples', url: 'https://example.com/downloads/code.zip' },
    ],
  },
  {
    id: 'l4',
    title: 'Async Programming',
    type: 'VIDEO' as ContentType,
    playbackId: 'jkl012',
    playbackToken: 'token_ghi',
    thumbnailToken: 'thumb_token_012',
    poster: 'https://example.com/path/to/poster4.jpg',
    duration: 600,
  },
  {
    id: 'l5',
    title: 'Real-World Project',
    type: 'VIDEO' as ContentType,
    playbackId: 'mno345',
    playbackToken: 'token_jkl',
    thumbnailToken: 'thumb_token_345',
    poster: 'https://example.com/path/to/poster5.jpg',
    duration: 700,
  },
  {
    id: 'l8',
    title: 'Project Review',
    type: 'VIDEO' as ContentType,
    playbackId: 'mno34325',
    playbackToken: 'token_jk23l',
    thumbnailToken: 'thumb_token_3423',
    poster: 'https://example.com/path/to/poster5.jpg',
    duration: 790,
    resources: [
      { title: 'Code Samples', url: 'https://example.com/downloads/code.zip' },
    ],
  },
];
