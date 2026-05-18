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
  Text
} from "@/emails/email-components";
import { getWelcomeEmailContent, type WelcomeEmailAccountType } from "@/emails/welcome-email-content";

export type WelcomeEmailSimpleProps = {
  firstName?: string;
  accountType?: WelcomeEmailAccountType;
  dashboardUrl?: string;
  logoUrl?: string;
  heroImageUrl?: string;
};

const defaultProps = {
  firstName: "",
  dashboardUrl: absoluteUrl(defaultSiteUrl, "/auth/sign-in?redirectTo=%2Fauth%2Fpost-login"),
  logoUrl: defaultEmailAssets.logoUrl,
  heroImageUrl: defaultEmailAssets.heroImageUrl
} as const;

export function WelcomeEmailSimple({
  firstName = defaultProps.firstName,
  accountType,
  dashboardUrl = defaultProps.dashboardUrl,
  logoUrl = defaultProps.logoUrl,
  heroImageUrl = defaultProps.heroImageUrl
}: WelcomeEmailSimpleProps) {
  const greeting = firstName?.trim() ? `Hi ${firstName.trim()},` : "Hi there,";
  const content = getWelcomeEmailContent(accountType);

  return (
    <EmailLayout
      preview={content.preview}
      logoUrl={logoUrl}
      heroImageUrl={heroImageUrl}
    >
      <Heading style={styles.headline}>Welcome to TutorSeekers</Heading>
      <Text style={styles.paragraph}>{greeting}</Text>
      <Text style={styles.paragraph}>{content.intro}</Text>

      {content.notice ? (
        <InfoBox title={content.notice.title} tone="notice">
          {content.notice.description}
        </InfoBox>
      ) : null}

      <Section style={styles.featureCard}>
        <Text style={styles.cardTitle}>What you can do next</Text>
        <Text style={styles.cardText}>
          Sign in to continue setting up your TutorSeekers account and access the tools relevant to
          your profile.
        </Text>
      </Section>

      <EmailButton href={dashboardUrl}>{content.ctaLabel}</EmailButton>
    </EmailLayout>
  );
}

export default WelcomeEmailSimple;
