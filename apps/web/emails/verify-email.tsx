import * as React from "react";

import {
  defaultEmailAssets,
  EmailButton,
  EmailLayout,
  FallbackLink,
  Heading,
  InfoBox,
  Section,
  styles,
  SupportText,
  Text
} from "@/emails/email-components";

type VerifyEmailProps = {
  userName: string;
  verificationUrl: string;
  appName?: string;
  logoUrl?: string;
  heroImageUrl?: string;
  supportUrl?: string;
};

const defaultProps = {
  appName: "TutorSeekers",
  logoUrl: defaultEmailAssets.logoUrl,
  heroImageUrl: defaultEmailAssets.heroImageUrl,
  supportUrl: defaultEmailAssets.supportUrl
} as const;

export function VerifyEmail({
  userName,
  verificationUrl,
  appName = defaultProps.appName,
  logoUrl = defaultProps.logoUrl,
  heroImageUrl = defaultProps.heroImageUrl,
  supportUrl = defaultProps.supportUrl
}: VerifyEmailProps) {
  const trimmedName = userName.trim();
  const greeting = trimmedName ? `Hi ${trimmedName},` : "Hi there,";

  return (
    <EmailLayout
      preview={`Press the button to verify your email and finish setting up your ${appName} account.`}
      appName={appName}
      logoUrl={logoUrl}
      heroImageUrl={heroImageUrl}
    >
      <Heading style={styles.headline}>Verify your email to finish setting up your account</Heading>
      <Text style={styles.paragraph}>{greeting}</Text>
      <Text style={styles.paragraph}>
        Thanks for joining {appName}. Please press the button below to verify this email address
        so we know it belongs to you and can finish activating your account.
      </Text>

      <InfoBox title="One quick step before you sign in" tone="success">
        Press Verify my email below. Once your email is confirmed, you can sign in and continue
        using your TutorSeekers account.
      </InfoBox>

      <EmailButton href={verificationUrl}>Verify my email</EmailButton>

      <Section style={fallbackSection}>
        <Text style={styles.sectionEyebrow}>Need a fallback?</Text>
        <Section style={styles.featureCard}>
          <Text style={styles.cardTitle}>If the button does not open</Text>
          <Text style={styles.cardText}>
            Copy and paste the link below into your browser to verify your email manually.
          </Text>
        </Section>
      </Section>

      <FallbackLink label="Verification link" url={verificationUrl} />

      <SupportText supportUrl={supportUrl}>
        If you were not expecting this email, you can safely ignore it. Need help?
      </SupportText>
    </EmailLayout>
  );
}

const fallbackSection = {
  paddingTop: "8px"
};

export default VerifyEmail;
