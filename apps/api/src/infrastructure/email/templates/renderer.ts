import { render } from "@react-email/render";
import React from "react";
import { MagicLink } from "./magic-link";
import { ResetPassword } from "./reset-password";
import { VerifyEmail } from "./verify-email";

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
