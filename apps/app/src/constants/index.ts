import {
  type AuthFormProps,
  CATEGORY_FORM,
  COURSE_FORM,
  COURSE_LESSON_FORM,
  COURSE_SECTION_FORM,
  SIGN_IN_FORM,
  SIGN_UP_FORM,
} from './forms';
import {
  ADMIN_MENU,
  LANDING_PAGE_MENU,
  type MenuProps,
  USER_WIDGET_MENU,
} from './menus';

type LearnifyConstantsProps = {
  landingPageMenu: MenuProps[];
  userWidgetMenu: MenuProps[];
  signUpForm: AuthFormProps[];
  signInForm: AuthFormProps[];
  categoryForm: AuthFormProps[];
  adminMenu: MenuProps[];
  courseLesson: AuthFormProps[];
  courseChapters: AuthFormProps[];
  courseForm: AuthFormProps[];
};

export const LEARNIFY_CONSTANTS: LearnifyConstantsProps = {
  landingPageMenu: LANDING_PAGE_MENU,
  userWidgetMenu: USER_WIDGET_MENU,
  signUpForm: SIGN_UP_FORM,
  signInForm: SIGN_IN_FORM,
  categoryForm: CATEGORY_FORM,
  adminMenu: ADMIN_MENU,
  courseForm: COURSE_FORM,
  courseChapters: COURSE_SECTION_FORM,
  courseLesson: COURSE_LESSON_FORM,
};
