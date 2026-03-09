import { Body, Button, Container, Head, Heading, Html, Preview, Text } from "@react-email/components";
import * as React from "react";

type ReferenceRequestEmailProps = {
  refereeName: string;
  tutorName: string;
  responseUrl: string;
  appName?: string;
};

export function ReferenceRequestEmail({
  refereeName,
  tutorName,
  responseUrl,
  appName = "TutorSeekers"
}: ReferenceRequestEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>{tutorName} has requested a reference through {appName}</Preview>
      <Body style={body}>
        <Container style={container}>
          <Heading style={heading}>Reference request</Heading>
          <Text style={text}>Hi {refereeName},</Text>
          <Text style={text}>
            {tutorName} has asked whether you could provide a reference through {appName}.
          </Text>
          <Text style={text}>
            If you are happy to help, please use the secure link below to complete the short reference form.
          </Text>
          <Button href={responseUrl} style={button}>
            Complete reference
          </Button>
          <Text style={meta}>If the button does not work, paste this URL into your browser:</Text>
          <Text style={linkText}>{responseUrl}</Text>
          <Text style={meta}>This link will expire automatically for security reasons.</Text>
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

export default ReferenceRequestEmail;
