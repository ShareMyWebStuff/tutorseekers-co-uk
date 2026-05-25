"use client";

import Pusher from "pusher-js";

import {
  getLessonRealtimeChannelName,
  getUserNotificationsChannelName
} from "@/lib/realtime/types";

let pusherClient: Pusher | null = null;
const userNotificationSubscriptionCounts = new Map<string, number>();

function readPublicRealtimeEnv() {
  return {
    key: process.env.NEXT_PUBLIC_PUSHER_APP_KEY ?? "",
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER ?? "mt1",
    host: process.env.NEXT_PUBLIC_PUSHER_HOST ?? "127.0.0.1",
    port: Number.parseInt(process.env.NEXT_PUBLIC_PUSHER_PORT ?? "6001", 10),
    scheme: process.env.NEXT_PUBLIC_PUSHER_SCHEME ?? "http"
  };
}

export function getRealtimeClient(): Pusher | null {
  const config = readPublicRealtimeEnv();
  if (!config.key) {
    return null;
  }

  if (!pusherClient) {
    pusherClient = new Pusher(config.key, {
      cluster: config.cluster,
      authEndpoint: "/api/pusher/auth",
      wsHost: config.host,
      wsPort: config.port,
      wssPort: config.port,
      forceTLS: config.scheme === "https",
      enabledTransports: ["ws", "wss"]
    });
  }

  return pusherClient;
}

export function subscribeToLessonChannel(lessonId: string | number) {
  const client = getRealtimeClient();
  if (!client) {
    return null;
  }

  return client.subscribe(getLessonRealtimeChannelName(lessonId));
}

export function unsubscribeFromLessonChannel(lessonId: string | number) {
  pusherClient?.unsubscribe(getLessonRealtimeChannelName(lessonId));
}

export function subscribeToUserNotificationsChannel(userId: string | number) {
  const client = getRealtimeClient();
  if (!client) {
    return null;
  }

  const channelName = getUserNotificationsChannelName(userId);
  userNotificationSubscriptionCounts.set(
    channelName,
    (userNotificationSubscriptionCounts.get(channelName) ?? 0) + 1
  );

  return client.subscribe(channelName);
}

export function unsubscribeFromUserNotificationsChannel(userId: string | number) {
  const channelName = getUserNotificationsChannelName(userId);
  const nextCount = (userNotificationSubscriptionCounts.get(channelName) ?? 1) - 1;

  if (nextCount > 0) {
    userNotificationSubscriptionCounts.set(channelName, nextCount);
    return;
  }

  userNotificationSubscriptionCounts.delete(channelName);
  pusherClient?.unsubscribe(channelName);
}
