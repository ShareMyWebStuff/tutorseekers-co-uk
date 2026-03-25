import { Body, Button, Container, Head, Heading, Html, Preview, Text } from "@react-email/components";
import * as React from "react";

type ChangeEmailConfirmationEmailProps = {
  userName: string;
  newEmail: string;
  confirmUrl: string;
  appName?: string;
};

export function ChangeEmailConfirmationEmail({
  userName,
  newEmail,
  confirmUrl,
  appName = "TutorSeekers"
}: ChangeEmailConfirmationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Confirm your {appName} email change</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={heading}>Confirm your email change</Heading>
          <Text style={text}>Hi {userName},</Text>
          <Text style={text}>
            We received a request to change your TutorSeekers email address to {newEmail}.
          </Text>
          <Text style={text}>
            If this was you, confirm the change below and we will send a verification email to your new address.
          </Text>
          <Button href={confirmUrl} style={button}>
            Confirm email change
          </Button>
          <Text style={meta}>If you did not request this, you can safely ignore this email.</Text>
          <Text style={linkText}>{confirmUrl}</Text>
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

export default ChangeEmailConfirmationEmail;
