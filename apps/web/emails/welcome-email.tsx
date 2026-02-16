import { Body, Container, Head, Heading, Hr, Html, Preview, Text } from "@react-email/components";
import * as React from "react";

type WelcomeEmailProps = {
  userName: string;
  appName?: string;
};

export function WelcomeEmail({ userName, appName = "TutorSeekers" }: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to {appName}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={heading}>Welcome to {appName}</Heading>
          <Text style={text}>Hi {userName},</Text>
          <Text style={text}>Your account is now active. We are glad to have you here.</Text>
          <Hr style={hr} />
          <Text style={footer}>This is an automated message from {appName}.</Text>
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
const hr = { borderColor: "#e5e7eb", margin: "20px 0" };
const footer = { fontSize: "12px", color: "#6b7280" };

export default WelcomeEmail;