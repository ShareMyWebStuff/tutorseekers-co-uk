import { Body, Button, Container, Head, Heading, Html, Preview, Text } from "@react-email/components";
import * as React from "react";

type VerifyEmailProps = {
  userName: string;
  verificationUrl: string;
  appName?: string;
};

export function VerifyEmail({ userName, verificationUrl, appName = "TutorSeekers" }: VerifyEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Verify your {appName} email address</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={heading}>Verify your email</Heading>
          <Text style={text}>Hi {userName},</Text>
          <Text style={text}>Please confirm your email address to continue using {appName}.</Text>
          <Button href={verificationUrl} style={button}>
            Verify email
          </Button>
          <Text style={meta}>If the button does not work, paste this URL into your browser:</Text>
          <Text style={linkText}>{verificationUrl}</Text>
        </Container>
      </Body>
    </Html>
  );
}

const body = { backgroundColor: "#f6f9fc", fontFamily: "Arial, sans-serif" };
const container = {
  backgroundColor: "#ffffff",
  margin: "24px auto",
  padding: "24px",
  borderRadius: "8px",
  maxWidth: "560px"
};
const heading = { fontSize: "24px", margin: "0 0 16px", color: "#1c4966" };
const text = { fontSize: "14px", lineHeight: "22px", color: "#1f2937" };
const button = {
  backgroundColor: "#1c4966",
  color: "#e7e9ec",
  padding: "12px 18px",
  borderRadius: "6px",
  textDecoration: "none",
  display: "inline-block",
  margin: "14px 0"
};
const meta = { fontSize: "12px", color: "#6b7280", marginTop: "8px" };
const linkText = { fontSize: "12px", color: "#1d4ed8", wordBreak: "break-all" as const };

export default VerifyEmail;