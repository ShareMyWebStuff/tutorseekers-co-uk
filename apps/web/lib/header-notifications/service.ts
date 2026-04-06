import "server-only";

import { getMailNotificationsData } from "@/lib/mail/service";
import { getBookingRequestNotificationsData } from "@/lib/member/booking-request-service";
import type { HeaderNotificationsData } from "@/lib/header-notifications/types";

export async function getHeaderNotificationsData(userId: number): Promise<HeaderNotificationsData> {
  const [mail, bookingRequests] = await Promise.all([
    getMailNotificationsData(userId),
    getBookingRequestNotificationsData(userId)
  ]);

  return {
    mail,
    bookingRequests
  };
}
