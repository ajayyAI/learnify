export type AuthFormProps = {
  id: string;
  type: 'email' | 'text' | 'password';
  inputType: 'select' | 'input' | 'textarea';
  options?: { value: string; label: string; id: string }[];
  label?: string;
  placeholder: string;
  name: string;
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

export type SocialProvider = 'google' | 'github' | 'facebook' | 'twitter';
