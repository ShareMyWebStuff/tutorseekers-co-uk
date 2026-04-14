import "server-only";

import * as React from "react";

import { ChangeEmailConfirmationEmail } from "@/emails/change-email-confirmation-email";
import { PasswordResetConfirmationEmail } from "@/emails/password-reset-confirmation-email";
import { ResetPasswordEmail } from "@/emails/reset-password-email";
import { getWelcomeEmailSubject, type WelcomeEmailAccountType } from "@/emails/welcome-email-content";
import { VerifyEmail } from "@/emails/verify-email";
import { WelcomeEmail } from "@/emails/welcome-email";
import { buildSignInRoute } from "@/lib/auth-routes";
import { sendTemplateEmail } from "@/lib/email/send-template-email";

const defaultSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.tutorseekers.co.uk";
const defaultMediaBaseUrl = process.env.PUBLIC_MEDIA_BASE_URL?.trim() || defaultSiteUrl;

function absoluteUrl(baseUrl: string, path: string): string {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

function getFirstName(userName: string): string | undefined {
  const trimmed = userName.trim();
  if (!trimmed) {
    return undefined;
  }

  return trimmed.split(/\s+/)[0] || undefined;
}

function getWelcomeEmailDashboardUrl(accountType: WelcomeEmailAccountType): string {
  const normalizedAccountType =
    typeof accountType === "string" ? accountType.trim().toUpperCase() : "";

  const redirectPath = normalizedAccountType === "T" ? "/member/verification" : "/auth/post-login";
  return absoluteUrl(defaultSiteUrl, buildSignInRoute(redirectPath));
}

export async function sendWelcomeEmail(params: {
  to: string;
  userName: string;
  accountType?: WelcomeEmailAccountType;
}): Promise<void> {
  await sendTemplateEmail({
    to: params.to,
    subject: getWelcomeEmailSubject(params.accountType),
    react: React.createElement(WelcomeEmail, {
      firstName: getFirstName(params.userName),
      accountType: params.accountType,
      dashboardUrl: getWelcomeEmailDashboardUrl(params.accountType),
      logoUrl: absoluteUrl(defaultMediaBaseUrl, "/logo.png"),
      heroImageUrl: absoluteUrl(defaultMediaBaseUrl, "/knowledge-center/welcome-email.png")
    })
  });
}

export async function sendVerifyEmail(params: {
  to: string;
  userName: string;
  verificationUrl: string;
}): Promise<void> {
  await sendTemplateEmail({
    to: params.to,
    subject: "Please verify your TutorSeekers email address",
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
    subject: "Your TutorSeekers password reset link",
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
