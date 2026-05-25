export const lessonRealtimeEvents = [
  "lesson.joined",
  "lesson.left",
  "lesson.message",
  "lesson.typing",
  "lesson.whiteboard.updated",
  "lesson.presence.updated"
] as const;

export type LessonRealtimeEventName = (typeof lessonRealtimeEvents)[number];

export type LessonRealtimePayload = {
  lessonId: string | number;
  userId?: string | number;
  messageId?: string | number;
  text?: string;
  isTyping?: boolean;
  whiteboardVersion?: string | number;
  presence?: Array<{ userId: string | number; name?: string }>;
  sentAt?: string;
  [key: string]: unknown;
};

export type LessonRealtimeHandlers = Partial<
  Record<LessonRealtimeEventName, (payload: LessonRealtimePayload) => void>
>;

export function getLessonRealtimeChannelName(lessonId: string | number): string {
  return `lesson-${encodeURIComponent(String(lessonId))}`;
}

export const userNotificationRealtimeEvents = [
  "notification.message.received",
  "notification.booking.received"
] as const;

export const USER_NOTIFICATION_MESSAGE_RECEIVED_BROWSER_EVENT =
  "tutorseekers:message-received";

export type UserNotificationRealtimeEventName =
  (typeof userNotificationRealtimeEvents)[number];

export type MessageReceivedNotificationPayload = {
  type: "message";
  unreadMessageCount?: number;
  messageId?: string;
  conversationId?: string;
  senderId?: string;
  createdAt?: string;
};

export type BookingReceivedNotificationPayload = {
  type: "booking";
  pendingBookingRequestCount?: number;
  bookingRequestId?: string;
  studentId?: string;
  tutorId?: string;
  createdAt?: string;
};

export type UserNotificationRealtimePayload =
  | MessageReceivedNotificationPayload
  | BookingReceivedNotificationPayload;

export type UserNotificationRealtimeHandlers = {
  "notification.message.received"?: (
    payload: MessageReceivedNotificationPayload
  ) => void;
  "notification.booking.received"?: (
    payload: BookingReceivedNotificationPayload
  ) => void;
};

export function getUserNotificationsChannelName(userId: string | number): string {
  return `private-user-${encodeURIComponent(String(userId))}`;
}
