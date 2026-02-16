import { Body, Container, Head, Heading, Html, Preview, Text } from "@react-email/components";
import * as React from "react";

type PasswordResetConfirmationEmailProps = {
  userName: string;
  appName?: string;
};

export function PasswordResetConfirmationEmail({
  userName,
  appName = "TutorSeekers"
}: PasswordResetConfirmationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Your {appName} password was changed</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={heading}>Password changed</Heading>
          <Text style={text}>Hi {userName},</Text>
          <Text style={text}>
            This confirms your password was successfully updated. If this was not you, reset your password immediately.
          </Text>
          <Text style={meta}>Security notice from {appName}.</Text>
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
const meta = { fontSize: "12px", color: "#6b7280", marginTop: "14px" };

export default PasswordResetConfirmationEmail;