export type AuthFormProps = {
  id: string;
  type: 'email' | 'text' | 'password';
  inputType: 'select' | 'input' | 'textarea' | 'rich-text' | 'array-input';
  options?: { value: string; label: string; id: string }[];
  label?: string;
  placeholder: string;
  name: string;
  description?: string;
  buttonText?: string;
  minLength?: number;
  maxLength?: number;
  noItemsText?: string;
  requiredMessage?: string;
};

export const SIGN_UP_FORM: AuthFormProps[] = [
  {
    id: '1',
    inputType: 'input',
    placeholder: 'Name',
    name: 'name',
    type: 'text',
  },
  {
    id: '2',
    inputType: 'input',
    placeholder: 'Email',
    name: 'email',
    type: 'email',
  },
  {
    id: '3',
    inputType: 'input',
    placeholder: 'Password',
    name: 'password',
    type: 'password',
  },
];

export const SIGN_IN_FORM: AuthFormProps[] = [
  {
    id: '1',
    inputType: 'input',
    placeholder: 'Email',
    name: 'email',
    type: 'email',
  },
  {
    id: '4',
    inputType: 'input',
    placeholder: 'Password',
    name: 'password',
    type: 'password',
  },
];

export const CATEGORY_FORM: AuthFormProps[] = [
  {
    id: '1',
    inputType: 'input',
    placeholder: 'Category Name',
    name: 'name',
    type: 'text',
    label: 'Name',
  },
  {
    id: '2',
    inputType: 'input',
    placeholder: 'category-slug',
    name: 'slug',
    type: 'text',
    label: 'Slug',
  },
  {
    id: '3',
    inputType: 'textarea',
    placeholder: 'A brief description of this category',
    name: 'description',
    type: 'text',
    label: 'Description',
  },
];

export const COURSE_ADD_FORM: AuthFormProps[] = [
  {
    id: '1',
    inputType: 'input',
    placeholder: 'Course Title',
    name: 'title',
    type: 'text',
    label: 'Title',
  },
  {
    id: '2',
    inputType: 'input',
    placeholder: 'A brief subtitle for your course',
    name: 'subtitle',
    type: 'text',
    label: 'Subtitle',
  },
  {
    id: '3',
    inputType: 'select',
    placeholder: 'Select course level',
    name: 'level',
    type: 'text',
    label: 'Level',
    options: [
      { id: '1', value: 'BEGINNER', label: 'Beginner' },
      { id: '2', value: 'INTERMEDIATE', label: 'Intermediate' },
      { id: '3', value: 'ADVANCED', label: 'Advanced' },
      { id: '4', value: 'ALL_LEVELS', label: 'All Levels' },
    ],
  },
  {
    id: '4',
    inputType: 'select',
    placeholder: 'Select a category',
    name: 'categoryId',
    type: 'text',
    label: 'Category',
    options: [],
  },
];

export const COURSE_EDIT_FORM: AuthFormProps[] = [
  {
    id: '1',
    inputType: 'input',
    placeholder: 'Course Title',
    name: 'title',
    type: 'text',
    label: 'Title',
  },
  {
    id: '2',
    inputType: 'input',
    placeholder: 'A brief subtitle for your course',
    name: 'subtitle',
    type: 'text',
    label: 'Subtitle',
  },
  {
    id: '3',
    inputType: 'select',
    placeholder: 'Select course level',
    name: 'level',
    type: 'text',
    label: 'Level',
    options: [
      { id: '1', value: 'BEGINNER', label: 'Beginner' },
      { id: '2', value: 'INTERMEDIATE', label: 'Intermediate' },
      { id: '3', value: 'ADVANCED', label: 'Advanced' },
      { id: '4', value: 'ALL_LEVELS', label: 'All Levels' },
    ],
  },
  {
    id: '4',
    inputType: 'select',
    placeholder: 'Select a category',
    name: 'categoryId',
    type: 'text',
    label: 'Category',
    options: [],
  },
  {
    id: '5',
    inputType: 'rich-text',
    placeholder: 'Detailed course description',
    name: 'description',
    type: 'text',
    label: 'Description',
  },
  {
    id: '6',
    inputType: 'input',
    placeholder: 'Course price (e.g., 29.99)',
    name: 'price',
    type: 'text',
    label: 'Price',
  },
  {
    id: '7',
    inputType: 'input',
    placeholder: 'Sale price (e.g., 19.99)',
    name: 'salePrice',
    type: 'text',
    label: 'Sale Price',
  },
  {
    id: '8',
    inputType: 'array-input',
    placeholder: 'Add a learning objective',
    name: 'learningObjectives',
    type: 'text',
    label: 'Learning Objectives',
    description: 'What will students learn in your course?',
    buttonText: 'Add Objective',
    minLength: 5,
    maxLength: 100,
    noItemsText: 'No learning objectives added yet. Add at least one.',
    requiredMessage: 'At least one learning objective is required',
  },
  {
    id: '9',
    inputType: 'array-input',
    placeholder: 'Add a prerequisite',
    name: 'prerequisites',
    type: 'text',
    label: 'Prerequisites',
    description: 'What should students know before taking your course?',
    buttonText: 'Add Prerequisite',
    minLength: 5,
    maxLength: 100,
    noItemsText: 'No prerequisites added yet.',
  },
];

export const COURSE_SECTION_FORM: AuthFormProps[] = [
  {
    id: '1',
    inputType: 'input',
    placeholder: 'Chapter Title',
    name: 'title',
    type: 'text',
    label: 'Chapter Title',
  },
  {
    id: '2',
    inputType: 'textarea',
    placeholder: 'Chapter description',
    name: 'description',
    type: 'text',
    label: 'Description',
  },
  {
    id: '3',
    inputType: 'input',
    placeholder: 'Chapter order (lower numbers appear first)',
    name: 'displayOrder',
    type: 'text',
    label: 'Order',
  },
];

export const COURSE_LESSON_FORM: AuthFormProps[] = [
  {
    id: '1',
    inputType: 'input',
    placeholder: 'Lesson Title',
    name: 'title',
    type: 'text',
    label: 'Lesson Title',
  },
  {
    id: '2',
    inputType: 'select',
    placeholder: 'Select lesson type',
    name: 'contentType',
    type: 'text',
    label: 'Lesson Type',
    options: [
      { id: '1', value: 'DOCUMENT', label: 'Text Document' },
      { id: '2', value: 'VIDEO', label: 'Video' },
      { id: '3', value: 'QUIZ', label: 'Quiz' },
      { id: '4', value: 'ASSIGNMENT', label: 'Assignment' },
    ],
  },
  {
    id: '3',
    inputType: 'textarea',
    placeholder: 'Lesson description',
    name: 'description',
    type: 'text',
    label: 'Description',
  },
  {
    id: '4',
    inputType: 'textarea',
    placeholder: 'Lesson content',
    name: 'content',
    type: 'text',
    label: 'Content',
  },
  {
    id: '5',
    inputType: 'input',
    placeholder: 'Estimated completion time in seconds',
    name: 'durationSeconds',
    type: 'text',
    label: 'Duration (seconds)',
  },
  {
    id: '6',
    inputType: 'input',
    placeholder: 'Lesson order (lower numbers appear first)',
    name: 'displayOrder',
    type: 'text',
    label: 'Order',
  },
  {
    id: '7',
    inputType: 'input',
    placeholder:
      'Make this lesson available as a preview for non-enrolled users',
    name: 'isFreePreview',
    type: 'text',
    label: 'Available as Preview',
  },
];

export type SocialProvider = 'google' | 'github' | 'facebook' | 'twitter';
