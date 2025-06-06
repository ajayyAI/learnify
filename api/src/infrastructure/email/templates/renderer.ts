import { render } from '@react-email/render';
import React from 'react';
import { InstructorInviteEmail } from './instructor-invite.email';
import { MagicLink } from './magic-link.email';
import { ResetPassword } from './reset-password.email';
import { VerifyEmail } from './verify-email.email';

export async function renderVerificationEmail(props: {
  url: string;
  name?: string;
}): Promise<string> {
  return await render(React.createElement(VerifyEmail, props));
}

export async function renderPasswordResetEmail(props: {
  url: string;
  name?: string;
}): Promise<string> {
  return await render(React.createElement(ResetPassword, props));
}

export async function renderMagicLinkEmail(props: {
  url: string;
  name?: string;
}): Promise<string> {
  return await render(React.createElement(MagicLink, props));
}

export async function renderInstructorInviteEmail(props: {
  url: string;
  name?: string;
  courseTitle: string;
}): Promise<string> {
  return await render(React.createElement(InstructorInviteEmail, props));
}
