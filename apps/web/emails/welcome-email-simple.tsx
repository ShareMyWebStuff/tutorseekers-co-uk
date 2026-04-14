import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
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
  logoUrl: absoluteUrl(defaultMediaBaseUrl, "/logo.png"),
  heroImageUrl: absoluteUrl(defaultMediaBaseUrl, "/knowledge-center/welcome-email.png")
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
    <Html lang="en">
      <Head />
      <Preview>{content.preview}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Section style={headerSection}>
            <Img src={logoUrl} alt="TutorSeekers logo" width="200" height="52" style={logo} />
          </Section>

          <Section style={imageWrap}>
            <Img
              src={heroImageUrl}
              alt="Study desk with a laptop, notes, books and a calculator"
              width="536"
              height="260"
              style={heroImage}
            />
          </Section>

          <Section style={contentSection}>
            <Heading style={heading}>Welcome to TutorSeekers</Heading>
            <Text style={text}>{greeting}</Text>
            <Text style={text}>{content.intro}</Text>
            {content.notice ? (
              <Section style={noticeCard}>
                <Text style={noticeTitle}>{content.notice.title}</Text>
                <Text style={noticeText}>{content.notice.description}</Text>
              </Section>
            ) : null}
            <Button href={dashboardUrl} style={button}>
              {content.ctaLabel}
            </Button>
            <Text style={footerText}>
              This is an automated message from TutorSeekers.
            </Text>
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

const container = {
  width: "100%",
  maxWidth: "600px",
  margin: "0 auto",
  backgroundColor: "#FFFFFF",
  border: "1px solid #D8E3F0",
  borderRadius: "20px",
  overflow: "hidden"
};

const headerSection = {
  padding: "28px 28px 8px"
};

const logo = {
  display: "block" as const,
  height: "auto"
};

const imageWrap = {
  padding: "8px 28px 0"
};

const heroImage = {
  display: "block",
  width: "100%",
  height: "auto",
  borderRadius: "16px",
  border: "1px solid #D8E3F0"
};

const contentSection = {
  padding: "24px 28px 28px"
};

const heading = {
  margin: "0 0 16px",
  fontSize: "28px",
  lineHeight: "34px",
  fontWeight: "700",
  color: "#173A5E"
};

const text = {
  margin: "0 0 14px",
  fontSize: "15px",
  lineHeight: "24px",
  color: "#10243E"
};

const noticeCard = {
  margin: "2px 0 16px",
  padding: "14px 16px",
  borderRadius: "14px",
  backgroundColor: "#FFF6E2",
  border: "1px solid #E6B25C"
};

const noticeTitle = {
  margin: "0 0 6px",
  fontSize: "15px",
  lineHeight: "21px",
  fontWeight: "700",
  color: "#173A5E"
};

const noticeText = {
  margin: "0",
  fontSize: "13px",
  lineHeight: "20px",
  color: "#5D728C"
};

const button = {
  display: "inline-block",
  marginTop: "6px",
  borderRadius: "999px",
  backgroundColor: "#173A5E",
  color: "#FFFFFF",
  fontSize: "15px",
  fontWeight: "700",
  lineHeight: "15px",
  textDecoration: "none",
  padding: "14px 22px"
};

const footerText = {
  margin: "18px 0 0",
  fontSize: "12px",
  lineHeight: "18px",
  color: "#5D728C"
};

export default WelcomeEmailSimple;
