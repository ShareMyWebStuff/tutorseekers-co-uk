"use client";

import { useEffect } from "react";

import {
  subscribeToLessonChannel,
  unsubscribeFromLessonChannel
} from "@/lib/realtime/client";
import {
  lessonRealtimeEvents,
  type LessonRealtimeHandlers,
  type LessonRealtimePayload
} from "@/lib/realtime/types";

export function useLessonRealtime(
  lessonId: string | number | null | undefined,
  handlers: LessonRealtimeHandlers
) {
  useEffect(() => {
    if (!lessonId) {
      return;
    }

    const channel = subscribeToLessonChannel(lessonId);
    if (!channel) {
      return;
    }

    for (const eventName of lessonRealtimeEvents) {
      const handler = handlers[eventName];
      if (handler) {
        channel.bind(eventName, handler as (payload: LessonRealtimePayload) => void);
      }
    }

    return () => {
      for (const eventName of lessonRealtimeEvents) {
        const handler = handlers[eventName];
        if (handler) {
          channel.unbind(eventName, handler as (payload: LessonRealtimePayload) => void);
        }
      }

      unsubscribeFromLessonChannel(lessonId);
    };
  }, [lessonId, handlers]);
}
