import "server-only";

import Pusher from "pusher";

import { env } from "@/src/config/env";
import {
  getLessonRealtimeChannelName,
  getUserNotificationsChannelName,
  type LessonRealtimeEventName,
  type LessonRealtimePayload,
  type UserNotificationRealtimeEventName,
  type UserNotificationRealtimePayload
} from "@/lib/realtime/types";

let pusherClient: Pusher | null = null;

function getRealtimePublisher(): Pusher | null {
  const config = env.integrations.pusher;

  if (!config.appId || !config.key || !config.secret) {
    return null;
  }

  if (!pusherClient) {
    pusherClient = new Pusher({
      appId: config.appId,
      key: config.key,
      secret: config.secret,
      cluster: config.cluster,
      ...(config.host
        ? {
            host: config.host,
            port: String(config.port)
          }
        : {}),
      useTLS: config.scheme === "https"
    });
  }

  return pusherClient;
}

export function authorizeRealtimeChannel(
  socketId: string,
  channelName: string
): Record<string, unknown> | null {
  const publisher = getRealtimePublisher();
  if (!publisher) {
    return null;
  }

  return publisher.authorizeChannel(socketId, channelName) as unknown as Record<string, unknown>;
}

export async function publishLessonEvent(
  lessonId: string | number,
  eventName: LessonRealtimeEventName,
  payload: Omit<LessonRealtimePayload, "lessonId">
): Promise<boolean> {
  const publisher = getRealtimePublisher();
  if (!publisher) {
    return false;
  }

  await publisher.trigger(getLessonRealtimeChannelName(lessonId), eventName, {
    lessonId,
    sentAt: new Date().toISOString(),
    ...payload
  });

  return true;
}

export async function publishUserNotification(
  userId: string | number,
  eventName: UserNotificationRealtimeEventName,
  payload: UserNotificationRealtimePayload
): Promise<boolean> {
  const publisher = getRealtimePublisher();
  if (!publisher) {
    return false;
  }

  await publisher.trigger(getUserNotificationsChannelName(userId), eventName, {
    createdAt: new Date().toISOString(),
    ...payload
  });

  return true;
}
