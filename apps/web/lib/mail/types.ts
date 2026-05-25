export type MailRecipientKind = "user" | "group";

export type MailUserOption = {
  userId: number;
  label: string;
  subtitle: string | null;
};

export type MailGroupMember = {
  userId: number;
  label: string;
  active: boolean;
};

export type MailGroupSummary = {
  groupId: number;
  groupName: string;
  memberCount: number;
  isOwner: boolean;
  members: MailGroupMember[];
};

export type MailThreadSummary = {
  threadId: number;
  recipientId: number;
  recipientKind: MailRecipientKind;
  title: string;
  subtitle: string | null;
  latestMessage: string;
  latestAtLabel: string;
  unreadCount: number;
};

export type MailNotificationItem = {
  threadId: number;
  title: string;
  preview: string | null;
  latestAtLabel: string;
  unreadCount: number;
};

export type MailNotificationsData = {
  unreadCount: number;
  items: MailNotificationItem[];
};

export type MailMessageItem = {
  msgId: number;
  threadId: number;
  message: string;
  createdAtLabel: string;
  senderLabel: string;
  senderSubtitle: string | null;
  sentByCurrentUser: boolean;
  seenByRecipient: boolean;
};

export type MailThreadDetail = {
  threadId: number;
  recipientId: number;
  recipientKind: MailRecipientKind;
  title: string;
  subtitle: string | null;
  lastMessageId: number;
  messages: MailMessageItem[];
};

export type MailInboxPageData = {
  userId: number;
  threads: MailThreadSummary[];
  selectedThread: MailThreadDetail | null;
  groups: MailGroupSummary[];
  recentUsers: MailUserOption[];
};

export type MailActionResult =
  | { ok: true; message: string; threadId?: number; groupId?: number }
  | { ok: false; message: string };
