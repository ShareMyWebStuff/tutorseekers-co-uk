import "server-only";

import * as React from "react";

import { ChangeEmailConfirmationEmail } from "@/emails/change-email-confirmation-email";
import { PasswordResetConfirmationEmail } from "@/emails/password-reset-confirmation-email";
import { ResetPasswordEmail } from "@/emails/reset-password-email";
import { VerifyEmail } from "@/emails/verify-email";
import { WelcomeEmail } from "@/emails/welcome-email";
import { sendTemplateEmail } from "@/lib/email/send-template-email";

export async function sendWelcomeEmail(params: { to: string; userName: string }): Promise<void> {
  await sendTemplateEmail({
    to: params.to,
    subject: "Welcome to TutorSeekers",
    react: React.createElement(WelcomeEmail, { userName: params.userName })
  });
}

export async function sendVerifyEmail(params: {
  to: string;
  userName: string;
  verificationUrl: string;
}): Promise<void> {
  await sendTemplateEmail({
    to: params.to,
    subject: "Verify your TutorSeekers email",
    react: React.createElement(VerifyEmail, {
      userName: params.userName,
      verificationUrl: params.verificationUrl
    })
  });
}

export async function sendResetPasswordEmail(params: {
  to: string;
  userName: string;
  resetUrl: string;
}): Promise<void> {
  await sendTemplateEmail({
    to: params.to,
    subject: "Reset your TutorSeekers password",
    react: React.createElement(ResetPasswordEmail, {
      userName: params.userName,
      resetUrl: params.resetUrl
    })
  });
}

export async function sendPasswordResetConfirmationEmail(params: {
  to: string;
  userName: string;
}): Promise<void> {
  await sendTemplateEmail({
    to: params.to,
    subject: "Your TutorSeekers password was changed",
    react: React.createElement(PasswordResetConfirmationEmail, {
      userName: params.userName
    })
  });
}

export async function sendChangeEmailConfirmationEmail(params: {
  to: string;
  userName: string;
  newEmail: string;
  confirmUrl: string;
}): Promise<void> {
  await sendTemplateEmail({
    to: params.to,
    subject: "Confirm your TutorSeekers email change",
    react: React.createElement(ChangeEmailConfirmationEmail, {
      userName: params.userName,
      newEmail: params.newEmail,
      confirmUrl: params.confirmUrl
    })
  });
}
