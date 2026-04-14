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

const defaultSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.tutorseekers.co.uk";
const defaultMediaBaseUrl = process.env.PUBLIC_MEDIA_BASE_URL?.trim() || defaultSiteUrl;

function absoluteUrl(baseUrl: string, path: string): string {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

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
  logoUrl: absoluteUrl(defaultMediaBaseUrl, "/logo.png"),
  heroImageUrl: absoluteUrl(defaultMediaBaseUrl, "/knowledge-center/welcome-email.png"),
  supportUrl: absoluteUrl(defaultSiteUrl, "/company/contact-us")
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
    <Html lang="en">
      <Head />
      <Preview>
        Press the button to verify your email and finish setting up your {appName} account.
      </Preview>
      <Body style={body}>
        <Container style={outerContainer}>
          <Section style={emailCard}>
            <div style={accentBar} />

            <Section style={headerSection}>
              <Img
                src={logoUrl}
                alt={`${appName} logo`}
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
              <Heading style={headline}>Verify your email to finish setting up your account</Heading>
              <Text style={paragraph}>{greeting}</Text>
              <Text style={paragraph}>
                Thanks for joining {appName}. Please press the button below to verify this email
                address so we know it belongs to you and can finish activating your account.
              </Text>

              <Section style={noticeCard}>
                <Text style={noticeTitle}>One quick step before you sign in</Text>
                <Text style={noticeText}>
                  Press <strong>Verify my email</strong> below. Once your email is confirmed, you
                  can sign in and continue using your TutorSeekers account.
                </Text>
              </Section>

              <Section style={ctaSection}>
                <Button href={verificationUrl} style={primaryButton}>
                  Verify my email
                </Button>
              </Section>

              <Section style={offerSection}>
                <Text style={sectionEyebrow}>Need a fallback?</Text>

                <Section style={featureCard}>
                  <Text style={featureTitle}>If the button does not open</Text>
                  <Text style={featureText}>
                    Copy and paste the link below into your browser to verify your email manually.
                  </Text>
                </Section>
              </Section>

              <Text style={meta}>Verification link</Text>
              <Text style={linkText}>{verificationUrl}</Text>

              <Text style={supportText}>
                If you were not expecting this email, you can safely ignore it. Need help?{" "}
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

const offerSection = {
  paddingTop: "8px"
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

const meta = {
  margin: "8px 0 6px",
  fontSize: "12px",
  lineHeight: "16px",
  fontWeight: "700",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
  color: "#5D728C"
};

const linkText = {
  margin: "0",
  fontSize: "13px",
  lineHeight: "22px",
  color: "#2F6FDB",
  wordBreak: "break-all" as const
};

const supportText = {
  margin: "16px 0 0",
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

export default VerifyEmail;
