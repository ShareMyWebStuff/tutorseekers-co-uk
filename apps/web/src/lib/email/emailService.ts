import "server-only";

import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { Resend } from "resend";

import { env } from "@/src/config/env";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

let resendClient: Resend | null = null;
let sesClient: SESClient | null = null;

function getResendClient(): Resend {
  if (!env.email.resendApiKey) {
    throw new Error("[email] RESEND_API_KEY is required when EMAIL_PROVIDER=resend.");
  }

  if (!resendClient) {
    resendClient = new Resend(env.email.resendApiKey);
  }
  return resendClient;
}

function getSesClient(): SESClient {
  if (!sesClient) {
    sesClient = new SESClient({
      region: env.aws.region
    });
  }
  return sesClient;
}

async function sendWithResend(input: SendEmailInput): Promise<void> {
  const result = await getResendClient().emails.send({
    from: env.email.from,
    to: [input.to],
    subject: input.subject,
    html: input.html,
    text: input.text
  });

  if (result.error) {
    throw new Error(`[email] Resend send failed: ${result.error.message}`);
  }
}

async function sendWithSes(input: SendEmailInput): Promise<void> {
  await getSesClient().send(
    new SendEmailCommand({
      Source: env.email.from,
      Destination: {
        ToAddresses: [input.to]
      },
      Message: {
        Subject: {
          Charset: "UTF-8",
          Data: input.subject
        },
        Body: {
          Html: {
            Charset: "UTF-8",
            Data: input.html
          },
          Text: {
            Charset: "UTF-8",
            Data: input.text || ""
          }
        }
      }
    })
  );
}

export async function sendEmail(input: SendEmailInput): Promise<void> {
  if (env.email.provider === "resend") {
    await sendWithResend(input);
    return;
  }

  await sendWithSes(input);
}
