import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text
} from "@react-email/components";
import * as React from "react";

import { getWelcomeEmailContent, type WelcomeEmailAccountType } from "@/emails/welcome-email-content";

const defaultSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.tutorseekers.co.uk";
const defaultMediaBaseUrl = process.env.PUBLIC_MEDIA_BASE_URL?.trim() || defaultSiteUrl;

function absoluteUrl(baseUrl: string, path: string): string {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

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
  logoUrl: absoluteUrl(defaultMediaBaseUrl, "/logo.png"),
  heroImageUrl: absoluteUrl(defaultMediaBaseUrl, "/knowledge-center/welcome-email.png"),
  supportUrl: absoluteUrl(defaultSiteUrl, "/company/contact-us")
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
    <Html lang="en">
      <Head />
      <Preview>{content.preview}</Preview>
      <Body style={body}>
        <Container style={outerContainer}>
          <Section style={emailCard}>
            <div style={accentBar} />

            <Section style={headerSection}>
              <Img
                src={logoUrl}
                alt="TutorSeekers logo"
                width="220"
                height="58"
                style={logo}
              />
            </Section>

            <Section style={heroSection}>
              <Img
                src={heroImageUrl}
                alt="Study desk with a laptop, notes, books and a calculator"
                width="536"
                height="292"
                style={heroImage}
              />
            </Section>

            <Section style={contentSection}>
              <Heading style={headline}>Welcome to TutorSeekers</Heading>
              <Text style={paragraph}>{greeting}</Text>
              <Text style={paragraph}>{content.intro}</Text>

              {content.notice ? (
                <Section style={noticeCard}>
                  <Text style={noticeTitle}>{content.notice.title}</Text>
                  <Text style={noticeText}>{content.notice.description}</Text>
                </Section>
              ) : null}

              <Section style={offerSection}>
                <Text style={sectionEyebrow}>What you can do next</Text>

                {content.features.map((feature) => (
                  <Section key={feature.title} style={featureCard}>
                    <Text style={featureTitle}>{feature.title}</Text>
                    <Text style={featureText}>{feature.description}</Text>
                  </Section>
                ))}
              </Section>

              <Section style={ctaSection}>
                <Button href={dashboardUrl} style={primaryButton}>
                  {content.ctaLabel}
                </Button>
              </Section>

              <Text style={supportText}>
                {content.supportLead}{" "}
                <Link href={supportUrl} style={supportLink}>
                  Visit support
                </Link>
                {" "}and we will point you in the right direction.
              </Text>
            </Section>

            <Hr style={divider} />

            <Section style={footerSection}>
              <Text style={footerText}>
                This is an automated message from TutorSeekers. Please do not reply directly to
                this email.
              </Text>
            </Section>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  margin: "0",
  padding: "24px 12px",
  backgroundColor: "#F7FAFE",
  color: "#10243E",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
};

const outerContainer = {
  width: "100%",
  maxWidth: "600px",
  margin: "0 auto"
};

const emailCard = {
  backgroundColor: "#FFFFFF",
  border: "1px solid #D8E3F0",
  borderRadius: "24px",
  overflow: "hidden"
};

const accentBar = {
  height: "6px",
  width: "100%",
  backgroundColor: "#F3C46B"
};

const headerSection = {
  padding: "28px 32px 8px"
};

const logo = {
  display: "block" as const,
  height: "auto",
  margin: "0 auto 0 0"
};

const heroSection = {
  padding: "8px 32px 0"
};

const heroImage = {
  display: "block",
  width: "100%",
  height: "auto",
  borderRadius: "18px",
  border: "1px solid #D8E3F0"
};

const contentSection = {
  padding: "28px 32px 12px"
};

const headline = {
  margin: "0 0 20px",
  fontSize: "30px",
  lineHeight: "36px",
  fontWeight: "700",
  color: "#173A5E"
};

const paragraph = {
  margin: "0 0 16px",
  fontSize: "16px",
  lineHeight: "26px",
  color: "#10243E"
};

const sectionEyebrow = {
  margin: "0 0 16px",
  fontSize: "12px",
  lineHeight: "16px",
  fontWeight: "700",
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
  color: "#5D728C"
};

const offerSection = {
  paddingTop: "8px"
};

const noticeCard = {
  marginTop: "8px",
  marginBottom: "20px",
  padding: "16px 18px",
  borderRadius: "16px",
  backgroundColor: "#FFF6E2",
  border: "1px solid #E6B25C"
};

const noticeTitle = {
  margin: "0 0 8px",
  fontSize: "16px",
  lineHeight: "22px",
  fontWeight: "700",
  color: "#173A5E"
};

const noticeText = {
  margin: "0",
  fontSize: "14px",
  lineHeight: "22px",
  color: "#5D728C"
};

const featureCard = {
  marginBottom: "12px",
  padding: "16px 18px",
  borderRadius: "16px",
  backgroundColor: "#F1F6FD",
  border: "1px solid #D8E3F0"
};

const featureTitle = {
  margin: "0 0 8px",
  fontSize: "16px",
  lineHeight: "22px",
  fontWeight: "700",
  color: "#173A5E"
};

const featureText = {
  margin: "0",
  fontSize: "14px",
  lineHeight: "22px",
  color: "#5D728C"
};

const ctaSection = {
  paddingTop: "12px",
  paddingBottom: "8px"
};

const primaryButton = {
  display: "inline-block",
  borderRadius: "999px",
  backgroundColor: "#173A5E",
  color: "#FFFFFF",
  fontSize: "15px",
  fontWeight: "700",
  lineHeight: "15px",
  textDecoration: "none",
  padding: "15px 24px"
};

const supportText = {
  margin: "12px 0 0",
  fontSize: "13px",
  lineHeight: "22px",
  color: "#5D728C"
};

const supportLink = {
  color: "#2F6FDB",
  textDecoration: "underline"
};

const divider = {
  borderColor: "#D8E3F0",
  margin: "0"
};

const footerSection = {
  padding: "18px 32px 28px"
};

const footerText = {
  margin: "0",
  fontSize: "12px",
  lineHeight: "18px",
  color: "#5D728C"
};

export default WelcomeEmail;
