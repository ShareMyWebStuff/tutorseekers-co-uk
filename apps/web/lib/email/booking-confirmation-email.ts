import "server-only";

import * as React from "react";

import { BookingConfirmedEmail } from "@/emails/booking-confirmed-email";
import {
  absoluteUrl,
  defaultEmailAssets,
  defaultMediaBaseUrl,
  defaultSiteUrl
} from "@/emails/email-components";
import { sendTemplateEmail } from "@/lib/email/send-template-email";

export type BookingConfirmationEmailDetails = {
  tutorEmail: string;
  tutorName: string;
  requesterEmail: string;
  requesterName: string;
  bookingId: number;
  dateRangeLabel: string;
  timeRangeLabel: string;
  frequencyLabel: string;
  locationLabel: string;
  durationLabel: string;
  message?: string | null;
};

function getBookingUrl(bookingId: number): string {
  return absoluteUrl(defaultSiteUrl, `/member/bookings/${encodeURIComponent(String(bookingId))}`);
}

export async function sendBookingConfirmationEmails(
  details: BookingConfirmationEmailDetails
): Promise<void> {
  const bookingUrl = getBookingUrl(details.bookingId);
  const logoUrl = absoluteUrl(defaultMediaBaseUrl, "/logo.png");
  const heroImageUrl = defaultEmailAssets.heroImageUrl;

  await Promise.all([
    sendTemplateEmail({
      to: details.tutorEmail,
      subject: `Booking confirmed with ${details.requesterName}`,
      react: React.createElement(BookingConfirmedEmail, {
        recipientName: details.tutorName,
        tutorName: details.tutorName,
        requesterName: details.requesterName,
        bookingUrl,
        dateRangeLabel: details.dateRangeLabel,
        timeRangeLabel: details.timeRangeLabel,
        frequencyLabel: details.frequencyLabel,
        locationLabel: details.locationLabel,
        durationLabel: details.durationLabel,
        message: details.message,
        logoUrl,
        heroImageUrl
      })
    }),
    sendTemplateEmail({
      to: details.requesterEmail,
      subject: `Booking confirmed with ${details.tutorName}`,
      react: React.createElement(BookingConfirmedEmail, {
        recipientName: details.requesterName,
        tutorName: details.tutorName,
        requesterName: details.requesterName,
        bookingUrl,
        dateRangeLabel: details.dateRangeLabel,
        timeRangeLabel: details.timeRangeLabel,
        frequencyLabel: details.frequencyLabel,
        locationLabel: details.locationLabel,
        durationLabel: details.durationLabel,
        message: details.message,
        logoUrl,
        heroImageUrl
      })
    })
  ]);
}
