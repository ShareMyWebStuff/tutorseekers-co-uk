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

type ResetPasswordEmailProps = {
  userName: string;
  resetUrl: string;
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

export function ResetPasswordEmail({
  userName,
  resetUrl,
  appName = defaultProps.appName,
  logoUrl = defaultProps.logoUrl,
  heroImageUrl = defaultProps.heroImageUrl,
  supportUrl = defaultProps.supportUrl
}: ResetPasswordEmailProps) {
  const trimmedName = userName.trim();
  const greeting = trimmedName ? `Hi ${trimmedName},` : "Hi there,";

  return (
    <EmailLayout
      preview={`Use the button below to reset your ${appName} password.`}
      appName={appName}
      logoUrl={logoUrl}
      heroImageUrl={heroImageUrl}
      footerText="This is an automated security message from TutorSeekers. Please do not reply directly to this email."
    >
      <Heading style={styles.headline}>Reset your password</Heading>
      <Text style={styles.paragraph}>{greeting}</Text>
      <Text style={styles.paragraph}>
        We received a request to reset your {appName} password. If that was you, press the button
        below and choose a new password.
      </Text>

      <InfoBox title="Your secure reset link" tone="security">
        Press Reset my password below to continue. If you did not ask to reset your password, you
        can safely ignore this email and no changes will be made.
      </InfoBox>

      <EmailButton href={resetUrl}>Reset my password</EmailButton>

      <Section style={fallbackSection}>
        <Text style={styles.sectionEyebrow}>Need a fallback?</Text>
        <Section style={styles.featureCard}>
          <Text style={styles.cardTitle}>If the button does not open</Text>
          <Text style={styles.cardText}>
            Copy and paste the link below into your browser to open the password reset screen
            manually.
          </Text>
        </Section>
      </Section>

      <FallbackLink label="Password reset link" url={resetUrl} />

      <SupportText supportUrl={supportUrl} linkLabel="visit support">
        If you need a hand, please
      </SupportText>
    </EmailLayout>
  );
}

const fallbackSection = {
  paddingTop: "8px"
};

export default ResetPasswordEmail;
