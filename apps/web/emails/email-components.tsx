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

export const defaultSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.tutorseekers.co.uk";
export const defaultMediaBaseUrl = process.env.PUBLIC_MEDIA_BASE_URL?.trim() || defaultSiteUrl;

export function absoluteUrl(baseUrl: string, path: string): string {
  return new URL(path, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`).toString();
}

export const defaultEmailAssets = {
  logoUrl: absoluteUrl(defaultMediaBaseUrl, "/logo.png"),
  heroImageUrl: absoluteUrl(defaultMediaBaseUrl, "/knowledge-center/welcome-email.png"),
  supportUrl: absoluteUrl(defaultSiteUrl, "/company/contact-us")
} as const;

export const emailColors = {
  navy: "#173A5E",
  deepNavy: "#10243E",
  muted: "#5D728C",
  teal: "#1FA7A0",
  orange: "#F05A28",
  paleBlue: "#F1F6FD",
  paleTeal: "#E7F7F5",
  paleOrange: "#FFF2EC",
  border: "#D8E3F0",
  background: "#F7FAFE",
  white: "#FFFFFF",
  link: "#2F6FDB"
} as const;

type EmailLayoutProps = {
  preview: string;
  children: React.ReactNode;
  appName?: string;
  logoUrl?: string;
  heroImageUrl?: string;
  showHero?: boolean;
  footerText?: string;
};

export function EmailLayout({
  preview,
  children,
  appName = "TutorSeekers",
  logoUrl = defaultEmailAssets.logoUrl,
  heroImageUrl = defaultEmailAssets.heroImageUrl,
  showHero = true,
  footerText = "This is an automated message from TutorSeekers. Please do not reply directly to this email."
}: EmailLayoutProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={body}>
        <Container style={outerContainer}>
          <Section style={emailCard}>
            <div style={accentBar} />

            <Section style={headerSection}>
              <Img src={logoUrl} alt={appName} width="220" height="58" style={logo} />
            </Section>

            {showHero ? (
              <Section style={heroSection}>
                <Img
                  src={heroImageUrl}
                  alt="Study desk with a laptop, notes, books and a calculator"
                  width="536"
                  height="292"
                  style={heroImage}
                />
              </Section>
            ) : null}

            <Section style={contentSection}>{children}</Section>

            <Hr style={divider} />

            <Section style={footerSection}>
              <Text style={footerTextStyle}>{footerText}</Text>
            </Section>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

type EmailButtonProps = {
  href: string;
  children: React.ReactNode;
};

export function EmailButton({ href, children }: EmailButtonProps) {
  return (
    <Section style={styles.ctaSection}>
      <Button href={href} style={styles.primaryButton}>
        {children}
      </Button>
    </Section>
  );
}

type InfoBoxProps = {
  title: string;
  children: React.ReactNode;
  tone?: "info" | "success" | "notice" | "security";
};

export function InfoBox({ title, children, tone = "info" }: InfoBoxProps) {
  const styleByTone = {
    info: infoBox,
    success: successBox,
    notice: noticeBox,
    security: securityBox
  };

  return (
    <Section style={styleByTone[tone]}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardText}>{children}</Text>
    </Section>
  );
}

type FallbackLinkProps = {
  label: string;
  url: string;
};

export function FallbackLink({ label, url }: FallbackLinkProps) {
  return (
    <>
      <Text style={styles.meta}>{label}</Text>
      <Text style={styles.linkText}>{url}</Text>
    </>
  );
}

type SupportTextProps = {
  children: React.ReactNode;
  supportUrl?: string;
  linkLabel?: string;
};

export function SupportText({
  children,
  supportUrl = defaultEmailAssets.supportUrl,
  linkLabel = "Visit support"
}: SupportTextProps) {
  return (
    <Text style={styles.supportText}>
      {children}{" "}
      <Link href={supportUrl} style={styles.supportLink}>
        {linkLabel}
      </Link>
      {" "}and we will point you in the right direction.
    </Text>
  );
}

export const styles = {
  headline: {
    margin: "0 0 20px",
    fontSize: "30px",
    lineHeight: "36px",
    fontWeight: "700",
    color: emailColors.navy
  },
  paragraph: {
    margin: "0 0 16px",
    fontSize: "16px",
    lineHeight: "26px",
    color: emailColors.deepNavy
  },
  sectionEyebrow: {
    margin: "0 0 16px",
    fontSize: "12px",
    lineHeight: "16px",
    fontWeight: "700",
    letterSpacing: "0.12em",
    textTransform: "uppercase" as const,
    color: emailColors.muted
  },
  featureCard: {
    marginBottom: "12px",
    padding: "16px 18px",
    borderRadius: "16px",
    backgroundColor: emailColors.paleBlue,
    border: `1px solid ${emailColors.border}`
  },
  cardTitle: {
    margin: "0 0 8px",
    fontSize: "16px",
    lineHeight: "22px",
    fontWeight: "700",
    color: emailColors.navy
  },
  cardText: {
    margin: "0",
    fontSize: "14px",
    lineHeight: "22px",
    color: emailColors.muted
  },
  ctaSection: {
    paddingTop: "12px",
    paddingBottom: "8px"
  },
  primaryButton: {
    display: "inline-block",
    borderRadius: "999px",
    backgroundColor: emailColors.orange,
    color: emailColors.white,
    fontSize: "15px",
    fontWeight: "700",
    lineHeight: "15px",
    textDecoration: "none",
    padding: "15px 24px"
  },
  meta: {
    margin: "8px 0 6px",
    fontSize: "12px",
    lineHeight: "16px",
    fontWeight: "700",
    letterSpacing: "0.08em",
    textTransform: "uppercase" as const,
    color: emailColors.muted
  },
  linkText: {
    margin: "0",
    fontSize: "13px",
    lineHeight: "22px",
    color: emailColors.link,
    wordBreak: "break-all" as const
  },
  supportText: {
    margin: "16px 0 0",
    fontSize: "13px",
    lineHeight: "22px",
    color: emailColors.muted
  },
  supportLink: {
    color: emailColors.link,
    textDecoration: "underline"
  }
} as const;

const body = {
  margin: "0",
  padding: "24px 12px",
  backgroundColor: emailColors.background,
  color: emailColors.deepNavy,
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
};

const outerContainer = {
  width: "100%",
  maxWidth: "600px",
  margin: "0 auto"
};

const emailCard = {
  backgroundColor: emailColors.white,
  border: `1px solid ${emailColors.border}`,
  borderRadius: "24px",
  overflow: "hidden"
};

const accentBar = {
  height: "6px",
  width: "100%",
  backgroundColor: emailColors.teal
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
  border: `1px solid ${emailColors.border}`
};

const contentSection = {
  padding: "28px 32px 12px"
};

const divider = {
  borderColor: emailColors.border,
  margin: "0"
};

const footerSection = {
  padding: "18px 32px 28px"
};

const footerTextStyle = {
  margin: "0",
  fontSize: "12px",
  lineHeight: "18px",
  color: emailColors.muted
};

const infoBox = {
  marginTop: "8px",
  marginBottom: "20px",
  padding: "16px 18px",
  borderRadius: "16px",
  backgroundColor: emailColors.paleBlue,
  border: `1px solid ${emailColors.border}`
};

const successBox = {
  ...infoBox,
  backgroundColor: emailColors.paleTeal,
  border: `1px solid ${emailColors.teal}`
};

const noticeBox = {
  ...infoBox,
  backgroundColor: "#FFF6E2",
  border: "1px solid #E6B25C"
};

const securityBox = {
  ...infoBox,
  backgroundColor: emailColors.paleOrange,
  border: `1px solid ${emailColors.orange}`
};

export { Heading, Link, Section, Text };
