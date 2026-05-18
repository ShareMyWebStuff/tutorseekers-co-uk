import * as React from "react";

import {
  absoluteUrl,
  defaultEmailAssets,
  defaultSiteUrl,
  EmailButton,
  EmailLayout,
  Heading,
  InfoBox,
  Section,
  styles,
  SupportText,
  Text
} from "@/emails/email-components";

type PasswordResetConfirmationEmailProps = {
  userName: string;
  appName?: string;
  logoUrl?: string;
  heroImageUrl?: string;
  supportUrl?: string;
  resetPasswordUrl?: string;
};

const defaultProps = {
  appName: "TutorSeekers",
  logoUrl: defaultEmailAssets.logoUrl,
  heroImageUrl: defaultEmailAssets.heroImageUrl,
  supportUrl: defaultEmailAssets.supportUrl,
  resetPasswordUrl: absoluteUrl(defaultSiteUrl, "/auth/forgot-password")
} as const;

export function PasswordResetConfirmationEmail({
  userName,
  appName = defaultProps.appName,
  logoUrl = defaultProps.logoUrl,
  heroImageUrl = defaultProps.heroImageUrl,
  supportUrl = defaultProps.supportUrl,
  resetPasswordUrl = defaultProps.resetPasswordUrl
}: PasswordResetConfirmationEmailProps) {
  const trimmedName = userName.trim();
  const greeting = trimmedName ? `Hi ${trimmedName},` : "Hi there,";

  return (
    <EmailLayout
      preview={`Your ${appName} password was changed successfully.`}
      appName={appName}
      logoUrl={logoUrl}
      heroImageUrl={heroImageUrl}
      footerText="This is an automated security message from TutorSeekers. Please do not reply directly to this email."
    >
      <Heading style={styles.headline}>Your password has been changed</Heading>
      <Text style={styles.paragraph}>{greeting}</Text>
      <Text style={styles.paragraph}>
        This is a confirmation that your {appName} password was updated successfully. If you made
        this change, there is nothing else you need to do.
      </Text>

      <InfoBox title="Did not make this change?" tone="security">
        If this was not you, please reset your password straight away and contact support so we can
        help you secure your account.
      </InfoBox>

      <EmailButton href={resetPasswordUrl}>Reset my password</EmailButton>

      <Section style={fallbackSection}>
        <Text style={styles.sectionEyebrow}>Need help?</Text>
        <Section style={styles.featureCard}>
          <Text style={styles.cardTitle}>Support is available</Text>
          <Text style={styles.cardText}>
            If anything about this password change looks unexpected, visit support and we will
            point you in the right direction.
          </Text>
        </Section>
      </Section>

      <SupportText supportUrl={supportUrl}>Need help now?</SupportText>
    </EmailLayout>
  );
}

const fallbackSection = {
  paddingTop: "8px"
};

export default PasswordResetConfirmationEmail;
