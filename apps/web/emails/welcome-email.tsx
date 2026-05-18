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
import { getWelcomeEmailContent, type WelcomeEmailAccountType } from "@/emails/welcome-email-content";

export type WelcomeEmailProps = {
  firstName?: string;
  accountType?: WelcomeEmailAccountType;
  dashboardUrl?: string;
  logoUrl?: string;
  heroImageUrl?: string;
  supportUrl?: string;
};

const defaultProps = {
  firstName: "",
  dashboardUrl: absoluteUrl(defaultSiteUrl, "/auth/sign-in?redirectTo=%2Fauth%2Fpost-login"),
  logoUrl: defaultEmailAssets.logoUrl,
  heroImageUrl: defaultEmailAssets.heroImageUrl,
  supportUrl: defaultEmailAssets.supportUrl
} as const;

export function WelcomeEmail({
  firstName = defaultProps.firstName,
  accountType,
  dashboardUrl = defaultProps.dashboardUrl,
  logoUrl = defaultProps.logoUrl,
  heroImageUrl = defaultProps.heroImageUrl,
  supportUrl = defaultProps.supportUrl
}: WelcomeEmailProps) {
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

      <Section style={offerSection}>
        <Text style={styles.sectionEyebrow}>What you can do next</Text>

        {content.features.map((feature) => (
          <Section key={feature.title} style={styles.featureCard}>
            <Text style={styles.cardTitle}>{feature.title}</Text>
            <Text style={styles.cardText}>{feature.description}</Text>
          </Section>
        ))}
      </Section>

      <EmailButton href={dashboardUrl}>{content.ctaLabel}</EmailButton>

      <SupportText supportUrl={supportUrl}>
        {content.supportLead}
      </SupportText>
    </EmailLayout>
  );
}

const offerSection = {
  paddingTop: "8px"
};

export default WelcomeEmail;
