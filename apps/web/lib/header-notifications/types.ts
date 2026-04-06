import type { MailNotificationsData } from "@/lib/mail/types";
import type { BookingRequestNotificationsData } from "@/lib/member/booking-request-service";

export type HeaderNotificationsData = {
  mail: MailNotificationsData;
  bookingRequests: BookingRequestNotificationsData;
};
