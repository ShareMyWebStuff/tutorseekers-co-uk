import "server-only";

import * as React from "react";
import { render, toPlainText } from "@react-email/render";
import { Resend } from "resend";

import { getEmailEnv } from "@/lib/email/env";

type SendTemplateEmailOptions = {
  to: string;
  subject: string;
  react: React.ReactElement;
};

const { resendApiKey, resendFromEmail } = getEmailEnv();
const resend = new Resend(resendApiKey);

export async function sendTemplateEmail({ to, subject, react }: SendTemplateEmailOptions): Promise<void> {
  const html = await render(react);
  const text = toPlainText(html);

  const result = await resend.emails.send({
    from: resendFromEmail,
    to: [to],
    subject,
    html,
    text
  });

  if (result.error) {
    throw new Error(`[email] Resend send failed: ${result.error.message}`);
  }
}