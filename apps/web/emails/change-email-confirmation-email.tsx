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

type ChangeEmailConfirmationEmailProps = {
  userName: string;
  newEmail: string;
  confirmUrl: string;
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

export function ChangeEmailConfirmationEmail({
  userName,
  newEmail,
  confirmUrl,
  appName = defaultProps.appName,
  logoUrl = defaultProps.logoUrl,
  heroImageUrl = defaultProps.heroImageUrl,
  supportUrl = defaultProps.supportUrl
}: ChangeEmailConfirmationEmailProps) {
  const trimmedName = userName.trim();
  const greeting = trimmedName ? `Hi ${trimmedName},` : "Hi there,";

  return (
    <EmailLayout
      preview={`Confirm your ${appName} email address change.`}
      appName={appName}
      logoUrl={logoUrl}
      heroImageUrl={heroImageUrl}
      footerText="This is an automated security message from TutorSeekers. Please do not reply directly to this email."
    >
      <Heading style={styles.headline}>Confirm your email change</Heading>
      <Text style={styles.paragraph}>{greeting}</Text>
      <Text style={styles.paragraph}>
        We received a request to change your {appName} email address to {newEmail}. Please confirm
        the change below so we know this request came from you.
      </Text>

      <InfoBox title="What happens next?" tone="security">
        After you confirm this change, we will send a verification email to your new address. Your
        account email will not be updated until the new address has been verified.
      </InfoBox>

      <EmailButton href={confirmUrl}>Confirm email change</EmailButton>

      <Section style={fallbackSection}>
        <Text style={styles.sectionEyebrow}>Need a fallback?</Text>
        <Section style={styles.featureCard}>
          <Text style={styles.cardTitle}>If the button does not open</Text>
          <Text style={styles.cardText}>
            Copy and paste the link below into your browser to confirm the email change manually.
          </Text>
        </Section>
      </Section>

      <FallbackLink label="Email change confirmation link" url={confirmUrl} />

      <SupportText supportUrl={supportUrl}>
        If you did not request this, you can safely ignore this email. Need help?
      </SupportText>
    </EmailLayout>
  );
}

const fallbackSection = {
  paddingTop: "8px"
};

export default ChangeEmailConfirmationEmail;
