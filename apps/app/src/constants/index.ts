import { type AuthFormProps, SIGN_IN_FORM, SIGN_UP_FORM } from './forms';
import {
  LANDING_PAGE_MENU,
  type MenuProps,
} from './menus';

type LearnifyConstantsProps = {
  landingPageMenu: MenuProps[];
  signUpForm: AuthFormProps[];
  signInForm: AuthFormProps[];
};

export const LEARNIFY_CONSTANTS: LearnifyConstantsProps = {
  landingPageMenu: LANDING_PAGE_MENU,
  signUpForm: SIGN_UP_FORM,
  signInForm: SIGN_IN_FORM,
};
