import "server-only";

import * as React from "react";
import { render, toPlainText } from "@react-email/render";
import { sendEmail } from "@/src/lib/email/emailService";

type SendTemplateEmailOptions = {
  to: string;
  subject: string;
  react: React.ReactElement;
};

export async function sendTemplateEmail({ to, subject, react }: SendTemplateEmailOptions): Promise<void> {
  const html = await render(react);
  const text = toPlainText(html);
  await sendEmail({ to, subject, html, text });
}
