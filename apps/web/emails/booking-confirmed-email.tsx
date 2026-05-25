import * as React from "react";

import {
  defaultEmailAssets,
  EmailButton,
  EmailLayout,
  FallbackLink,
  Heading,
  InfoBox,
  Section,
  styles,
  SupportText,
  Text
} from "@/emails/email-components";

export type BookingConfirmedEmailProps = {
  recipientName: string;
  tutorName: string;
  requesterName: string;
  bookingUrl: string;
  dateRangeLabel: string;
  timeRangeLabel: string;
  frequencyLabel: string;
  locationLabel: string;
  durationLabel: string;
  message?: string | null;
  appName?: string;
  logoUrl?: string;
  heroImageUrl?: string;
  supportUrl?: string;
};

const defaultProps = {
  appName: "TutorSeekers",
  logoUrl: defaultEmailAssets.logoUrl,
  heroImageUrl: defaultEmailAssets.heroImageUrl,
  supportUrl: defaultEmailAssets.supportUrl
} as const;

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Section style={detailRow}>
      <Text style={detailLabel}>{label}</Text>
      <Text style={detailValue}>{value}</Text>
    </Section>
  );
}

export function BookingConfirmedEmail({
  recipientName,
  tutorName,
  requesterName,
  bookingUrl,
  dateRangeLabel,
  timeRangeLabel,
  frequencyLabel,
  locationLabel,
  durationLabel,
  message,
  appName = defaultProps.appName,
  logoUrl = defaultProps.logoUrl,
  heroImageUrl = defaultProps.heroImageUrl,
  supportUrl = defaultProps.supportUrl
}: BookingConfirmedEmailProps) {
  const trimmedName = recipientName.trim();
  const greeting = trimmedName ? `Hi ${trimmedName},` : "Hi there,";

  return (
    <EmailLayout
      preview={`Your lesson booking with ${tutorName} is now confirmed.`}
      appName={appName}
      logoUrl={logoUrl}
      heroImageUrl={heroImageUrl}
      showHero={false}
    >
      <Heading style={styles.headline}>Your lesson booking is confirmed</Heading>
      <Text style={styles.paragraph}>{greeting}</Text>
      <Text style={styles.paragraph}>
        The booking between {requesterName} and {tutorName} has been confirmed in {appName}. These
        are the lesson details that have been booked.
      </Text>

      <InfoBox title="Confirmed booking" tone="success">
        This lesson schedule is now in your TutorSeekers diary. You can view the booking, message
        the other person, or manage any changes from your account.
      </InfoBox>

      <Section style={detailsCard}>
        <DetailRow label="Tutor" value={tutorName} />
        <DetailRow label="Learner or family" value={requesterName} />
        <DetailRow label="Date" value={dateRangeLabel} />
        <DetailRow label="Time" value={timeRangeLabel} />
        <DetailRow label="Frequency" value={frequencyLabel} />
        <DetailRow label="Duration" value={durationLabel} />
        <DetailRow label="Location" value={locationLabel} />
      </Section>

      {message ? (
        <Section style={messageCard}>
          <Text style={styles.cardTitle}>Booking note</Text>
          <Text style={styles.cardText}>{message}</Text>
        </Section>
      ) : null}

      <EmailButton href={bookingUrl}>View booked lesson</EmailButton>

      <FallbackLink label="Booked lesson link" url={bookingUrl} />

      <SupportText supportUrl={supportUrl} linkLabel="contact support">
        If any of these details look wrong, please
      </SupportText>
    </EmailLayout>
  );
}

const detailsCard = {
  marginTop: "8px",
  marginBottom: "18px",
  padding: "8px 18px",
  borderRadius: "16px",
  backgroundColor: "#F8FBFF",
  border: "1px solid #D8E3F0"
};

const detailRow = {
  padding: "10px 0",
  borderBottom: "1px solid #D8E3F0"
};

const detailLabel = {
  margin: "0 0 4px",
  fontSize: "12px",
  lineHeight: "16px",
  fontWeight: "700",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
  color: "#5D728C"
};

const detailValue = {
  margin: "0",
  fontSize: "15px",
  lineHeight: "22px",
  fontWeight: "700",
  color: "#173A5E"
};

const messageCard = {
  ...styles.featureCard,
  backgroundColor: "#E7F7F5"
};

export default BookingConfirmedEmail;
