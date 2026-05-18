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

type ReferenceRequestEmailProps = {
  refereeName: string;
  tutorName: string;
  responseUrl: string;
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

export function ReferenceRequestEmail({
  refereeName,
  tutorName,
  responseUrl,
  appName = defaultProps.appName,
  logoUrl = defaultProps.logoUrl,
  heroImageUrl = defaultProps.heroImageUrl,
  supportUrl = defaultProps.supportUrl
}: ReferenceRequestEmailProps) {
  const trimmedRefereeName = refereeName.trim();
  const greeting = trimmedRefereeName ? `Hi ${trimmedRefereeName},` : "Hi there,";

  return (
    <EmailLayout
      preview={`${tutorName} has listed you as a referee as part of their ${appName} profile.`}
      appName={appName}
      logoUrl={logoUrl}
      heroImageUrl={heroImageUrl}
    >
      <Heading style={styles.headline}>Reference request for {tutorName}</Heading>
      <Text style={styles.paragraph}>{greeting}</Text>
      <Text style={styles.paragraph}>
        {tutorName} has listed you as a referee as part of their {appName} profile.
      </Text>
      <Text style={styles.paragraph}>
        We ask referees to help us understand a tutor&apos;s professionalism, reliability,
        suitability, and experience working with students.
      </Text>

      <InfoBox title="How your response is used" tone="success">
        Your response will be reviewed by TutorSeekers. Your contact details are used only to
        verify the reference if needed and will not be displayed publicly.
      </InfoBox>

      <Section style={styles.featureCard}>
        <Text style={styles.cardTitle}>What the form asks about</Text>
        <Text style={styles.cardText}>
          We will ask how you know {tutorName}, how long you have known them, and whether you can
          comment on their suitability, professionalism, reliability, and safeguarding confidence.
          The form should take around 3-5 minutes to complete.
        </Text>
      </Section>

      <EmailButton href={responseUrl}>Complete reference</EmailButton>

      <FallbackLink label="Secure reference link" url={responseUrl} />

      <SupportText supportUrl={supportUrl} linkLabel="contact support">
        If you do not know this tutor or believe this request was sent in error, you can ignore this
        email or
      </SupportText>
    </EmailLayout>
  );
}

export default ReferenceRequestEmail;
