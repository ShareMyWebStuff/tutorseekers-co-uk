import "server-only";

import * as React from "react";

import { ReferenceRequestEmail } from "@/emails/reference-request-email";
import { sendTemplateEmail } from "@/lib/email/send-template-email";

export async function sendReferenceRequestEmail(params: {
  to: string;
  refereeName: string;
  tutorName: string;
  responseUrl: string;
}): Promise<void> {
  await sendTemplateEmail({
    to: params.to,
    subject: `${params.tutorName} has requested a TutorSeekers reference`,
    react: React.createElement(ReferenceRequestEmail, {
      refereeName: params.refereeName,
      tutorName: params.tutorName,
      responseUrl: params.responseUrl
    })
  });
}
