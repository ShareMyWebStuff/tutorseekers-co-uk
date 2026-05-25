"use client";

import { useEffect } from "react";

import {
  subscribeToUserNotificationsChannel,
  unsubscribeFromUserNotificationsChannel
} from "@/lib/realtime/client";
import {
  type BookingReceivedNotificationPayload,
  type MessageReceivedNotificationPayload,
  type UserNotificationRealtimeHandlers
} from "@/lib/realtime/types";

export function useUserNotificationsRealtime(
  userId: string | number | null | undefined,
  handlers: UserNotificationRealtimeHandlers
) {
  useEffect(() => {
    if (!userId) {
      return;
    }

    const channel = subscribeToUserNotificationsChannel(userId);
    if (!channel) {
      return;
    }

    const messageHandler = handlers["notification.message.received"];
    const bookingHandler = handlers["notification.booking.received"];

    if (messageHandler) {
      channel.bind(
        "notification.message.received",
        messageHandler as (payload: MessageReceivedNotificationPayload) => void
      );
    }

    if (bookingHandler) {
      channel.bind(
        "notification.booking.received",
        bookingHandler as (payload: BookingReceivedNotificationPayload) => void
      );
    }

    return () => {
      if (messageHandler) {
        channel.unbind(
          "notification.message.received",
          messageHandler as (payload: MessageReceivedNotificationPayload) => void
        );
      }

      if (bookingHandler) {
        channel.unbind(
          "notification.booking.received",
          bookingHandler as (payload: BookingReceivedNotificationPayload) => void
        );
      }

      unsubscribeFromUserNotificationsChannel(userId);
    };
  }, [userId, handlers]);
}
