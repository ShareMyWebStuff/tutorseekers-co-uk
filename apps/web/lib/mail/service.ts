import "server-only";

import { getPool, query, type DbRow } from "@acme/db";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";

import type {
  MailGroupMember,
  MailGroupSummary,
  MailInboxPageData,
  MailMessageItem,
  MailNotificationItem,
  MailNotificationsData,
  MailRecipientKind,
  MailThreadDetail,
  MailThreadSummary,
  MailUserOption
} from "@/lib/mail/types";
import { publishUserNotification } from "@/lib/realtime/server";

type ThreadStatusRow = DbRow & {
  msgId?: unknown;
  ultId?: unknown;
  userId?: unknown;
  message?: unknown;
  createdAt?: unknown;
  msgRead?: unknown;
  sentReceived?: unknown;
};

type RootRecipientRow = DbRow & {
  ultId?: unknown;
  userGrpId?: unknown;
  userAcc?: unknown;
  rootSenderUserId?: unknown;
};

type GroupRow = DbRow & {
  groupId?: unknown;
  groupName?: unknown;
  numberOfMembers?: unknown;
  groupOwnerUserId?: unknown;
};

type GroupMemberRow = DbRow & {
  groupId?: unknown;
  userId?: unknown;
  active?: unknown;
  preferredName?: unknown;
  firstname?: unknown;
  lastname?: unknown;
  email?: unknown;
  name?: unknown;
};

type ThreadMessageRow = DbRow & {
  msgId?: unknown;
  ultId?: unknown;
  userId?: unknown;
  message?: unknown;
  createdAt?: unknown;
  senderGrpId?: unknown;
  senderUserAcc?: unknown;
  recipientStatusCount?: unknown;
  recipientReadCount?: unknown;
};

type UserRow = DbRow & {
  userId?: unknown;
  preferredName?: unknown;
  firstname?: unknown;
  lastname?: unknown;
  town?: unknown;
  email?: unknown;
  name?: unknown;
};

type ProcedureStatusRow = RowDataPacket & {
  success?: unknown;
  msg?: unknown;
  groupId?: unknown;
  msgId?: unknown;
  ultId?: unknown;
};

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    return value !== 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "1" || normalized === "true";
  }

  return false;
}

function toStringValue(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function formatMailDate(value: unknown): string {
  if (!(value instanceof Date)) {
    return "";
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(value);
}

function getUserDisplayName(row: {
  preferredName?: unknown;
  firstname?: unknown;
  lastname?: unknown;
  name?: unknown;
  userId?: unknown;
}): string {
  const preferredName = toStringValue(row.preferredName);
  if (preferredName) {
    return preferredName;
  }

  const firstname = toStringValue(row.firstname);
  const lastname = toStringValue(row.lastname);
  const fullName = [firstname, lastname].filter((value) => value && value.length > 0).join(" ").trim();
  if (fullName.length > 0) {
    return fullName;
  }

  const name = toStringValue(row.name);
  if (name) {
    return name;
  }

  const userId = toPositiveInteger(row.userId);
  return userId ? `User #${userId}` : "User";
}

function buildUserSubtitle(row: { email?: unknown; town?: unknown }): string | null {
  const town = toStringValue(row.town);
  const email = toStringValue(row.email);
  if (town && email) {
    return `${town} · ${email}`;
  }

  return town ?? email ?? null;
}

function buildInClause(ids: number[]): { sql: string; params: number[] } {
  return {
    sql: ids.map(() => "?").join(", "),
    params: ids
  };
}

function flattenProcedureRows(value: unknown): ProcedureStatusRow[] {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => flattenProcedureRows(entry));
  }

  if (value && typeof value === "object" && "constructor" in value) {
    const row = value as ProcedureStatusRow;
    if ("success" in row || "msg" in row || "groupId" in row || "msgId" in row || "ultId" in row) {
      return [row];
    }
  }

  return [];
}

type RootThreadParticipant = {
  recipientId: number;
  recipientKind: MailRecipientKind;
  senderUserId: number | null;
};

function resolveThreadCounterpart(
  currentUserId: number,
  rootThread: RootThreadParticipant
): { id: number; kind: MailRecipientKind } | null {
  if (rootThread.recipientKind === "group") {
    return {
      id: rootThread.recipientId,
      kind: "group"
    };
  }

  if (rootThread.recipientId !== currentUserId) {
    return {
      id: rootThread.recipientId,
      kind: "user"
    };
  }

  if (!rootThread.senderUserId || rootThread.senderUserId === currentUserId) {
    return null;
  }

  return {
    id: rootThread.senderUserId,
    kind: "user"
  };
}

async function loadUserMap(userIds: number[]): Promise<Map<number, MailUserOption>> {
  const uniqueIds = Array.from(new Set(userIds.filter((value) => value > 0)));
  if (uniqueIds.length === 0) {
    return new Map();
  }

  const inClause = buildInClause(uniqueIds);
  const rows = await query<UserRow>(
    `
      SELECT u.userId, u.name, u.email, d.preferredName, d.firstname, d.lastname, d.town
      FROM user u
      LEFT JOIN user_details d ON d.userId = u.userId
      WHERE u.userId IN (${inClause.sql})
    `,
    inClause.params
  );

  const map = new Map<number, MailUserOption>();
  for (const row of rows) {
    const userId = toPositiveInteger(row.userId);
    if (!userId) {
      continue;
    }

    map.set(userId, {
      userId,
      label: getUserDisplayName(row),
      subtitle: buildUserSubtitle(row)
    });
  }

  return map;
}

async function loadGroupMap(groupIds: number[]): Promise<Map<number, { label: string; memberCount: number }>> {
  const uniqueIds = Array.from(new Set(groupIds.filter((value) => value > 0)));
  if (uniqueIds.length === 0) {
    return new Map();
  }

  const inClause = buildInClause(uniqueIds);
  const rows = await query<GroupRow>(
    `
      SELECT groupId, groupName, numberOfMembers
      FROM user_groups
      WHERE groupId IN (${inClause.sql})
    `,
    inClause.params
  );

  const map = new Map<number, { label: string; memberCount: number }>();
  for (const row of rows) {
    const groupId = toPositiveInteger(row.groupId);
    if (!groupId) {
      continue;
    }

    map.set(groupId, {
      label: toStringValue(row.groupName) ?? `Group #${groupId}`,
      memberCount: toPositiveInteger(row.numberOfMembers) ?? 0
    });
  }

  return map;
}

async function loadGroupsForUser(userId: number): Promise<MailGroupSummary[]> {
  const rows = await query<GroupRow>(
    `
      SELECT DISTINCT g.groupId, g.groupName, g.numberOfMembers, g.groupOwnerUserId
      FROM user_groups g
      LEFT JOIN group_member gm
        ON gm.groupId = g.groupId
       AND gm.userId = ?
       AND gm.active = TRUE
      WHERE g.active = TRUE
        AND g.verified = TRUE
        AND (g.groupOwnerUserId = ? OR gm.userId IS NOT NULL)
      ORDER BY g.groupName ASC
    `,
    [userId, userId]
  );

  const groupIds = rows
    .map((row) => toPositiveInteger(row.groupId))
    .filter((value): value is number => value !== null);

  const memberMap = new Map<number, MailGroupMember[]>();
  if (groupIds.length > 0) {
    const inClause = buildInClause(groupIds);
    const memberRows = await query<GroupMemberRow>(
      `
        SELECT gm.groupId, gm.userId, gm.active, u.name, u.email, d.preferredName, d.firstname, d.lastname
        FROM group_member gm
        INNER JOIN user u ON u.userId = gm.userId
        LEFT JOIN user_details d ON d.userId = gm.userId
        WHERE gm.groupId IN (${inClause.sql})
        ORDER BY gm.groupId ASC, d.preferredName ASC, d.firstname ASC, d.lastname ASC, u.name ASC
      `,
      inClause.params
    );

    for (const row of memberRows) {
      const groupId = toPositiveInteger(row.groupId);
      const memberUserId = toPositiveInteger(row.userId);
      if (!groupId || !memberUserId) {
        continue;
      }

      const entry: MailGroupMember = {
        userId: memberUserId,
        label: getUserDisplayName(row),
        active: toBoolean(row.active)
      };

      const current = memberMap.get(groupId) ?? [];
      current.push(entry);
      memberMap.set(groupId, current);
    }
  }

  return rows
    .map((row) => {
      const groupId = toPositiveInteger(row.groupId);
      if (!groupId) {
        return null;
      }

      return {
        groupId,
        groupName: toStringValue(row.groupName) ?? `Group #${groupId}`,
        memberCount: toPositiveInteger(row.numberOfMembers) ?? 0,
        isOwner: toPositiveInteger(row.groupOwnerUserId) === userId,
        members: memberMap.get(groupId) ?? []
      } satisfies MailGroupSummary;
    })
    .filter((value): value is MailGroupSummary => value !== null);
}

async function markThreadAsRead(userId: number, threadId: number): Promise<void> {
  await query(
    `
      UPDATE message_status ms
      INNER JOIN messages m ON m.msgId = ms.msgId
      SET ms.msgRead = TRUE
      WHERE ms.userGrpId = ?
        AND ms.userAcc = TRUE
        AND ms.sentReceived = 'R'
        AND ms.msgRead = FALSE
        AND m.ultId = ?
    `,
    [userId, threadId]
  );

  await query(
    `
      UPDATE messages_unseen
      SET no_messages = (
        SELECT COUNT(*)
        FROM message_status
        WHERE userGrpId = ?
          AND userAcc = TRUE
          AND sentReceived = 'R'
          AND msgRead = FALSE
      )
      WHERE user_grp_id = ?
        AND user_acc = TRUE
    `,
    [userId, userId]
  );
}

async function loadThreadSummariesForUser(userId: number): Promise<MailThreadSummary[]> {
  const rows = await query<ThreadStatusRow>(
    `
      SELECT m.msgId, m.ultId, m.userId, m.message, m.createdAt, ms.msgRead, ms.sentReceived
      FROM message_status ms
      INNER JOIN messages m ON m.msgId = ms.msgId
      WHERE ms.userGrpId = ?
        AND ms.userAcc = TRUE
      ORDER BY m.ultId DESC, m.createdAt DESC, m.msgId DESC
    `,
    [userId]
  );

  const latestByThread = new Map<number, ThreadStatusRow>();
  const unreadByThread = new Map<number, number>();

  for (const row of rows) {
    const threadId = toPositiveInteger(row.ultId);
    if (!threadId) {
      continue;
    }

    if (!latestByThread.has(threadId)) {
      latestByThread.set(threadId, row);
    }

    const isUnread = row.sentReceived === "R" && !toBoolean(row.msgRead);
    unreadByThread.set(threadId, (unreadByThread.get(threadId) ?? 0) + (isUnread ? 1 : 0));
  }

  const threadIds = Array.from(latestByThread.keys());
  if (threadIds.length === 0) {
    return [];
  }

  const inClause = buildInClause(threadIds);
  const rootRecipients = await query<RootRecipientRow>(
    `
      SELECT m.ultId, m.userId AS rootSenderUserId, mr.userGrpId, mr.userAcc
      FROM messages m
      INNER JOIN message_recipients mr
        ON mr.msgId = m.msgId
       AND mr.mailType = 'T'
      WHERE m.msgId = m.ultId
        AND m.ultId IN (${inClause.sql})
    `,
    inClause.params
  );

  const rootRecipientMap = new Map<number, RootThreadParticipant>();
  const userIds: number[] = [];
  const groupIds: number[] = [];

  for (const row of rootRecipients) {
    const threadId = toPositiveInteger(row.ultId);
    const recipientId = toPositiveInteger(row.userGrpId);
    if (!threadId || !recipientId) {
      continue;
    }

    const kind: MailRecipientKind = toBoolean(row.userAcc) ? "user" : "group";
    const rootSenderUserId = toPositiveInteger(row.rootSenderUserId);
    rootRecipientMap.set(threadId, {
      recipientId,
      recipientKind: kind,
      senderUserId: rootSenderUserId
    });

    if (kind === "user") {
      userIds.push(recipientId);
      if (rootSenderUserId) {
        userIds.push(rootSenderUserId);
      }
    } else {
      groupIds.push(recipientId);
    }
  }

  const userMap = await loadUserMap(userIds);
  const groupMap = await loadGroupMap(groupIds);

  return threadIds
    .map((threadId) => {
      const latest = latestByThread.get(threadId);
      const rootThread = rootRecipientMap.get(threadId);
      if (!latest || !rootThread) {
        return null;
      }

      const counterpart = resolveThreadCounterpart(userId, rootThread);
      if (!counterpart) {
        return null;
      }

      const userMeta = counterpart.kind === "user" ? userMap.get(counterpart.id) : null;
      const groupMeta = counterpart.kind === "group" ? groupMap.get(counterpart.id) : null;

      return {
        threadId,
        recipientId: counterpart.id,
        recipientKind: counterpart.kind,
        title:
          counterpart.kind === "user"
            ? userMeta?.label ?? `User #${counterpart.id}`
            : groupMeta?.label ?? `Group #${counterpart.id}`,
        subtitle:
          counterpart.kind === "user"
            ? userMeta?.subtitle ?? null
            : `${groupMeta?.memberCount ?? 0} member${(groupMeta?.memberCount ?? 0) === 1 ? "" : "s"}`,
        latestMessage: toStringValue(latest.message) ?? "",
        latestAtLabel: formatMailDate(latest.createdAt),
        unreadCount: unreadByThread.get(threadId) ?? 0
      } satisfies MailThreadSummary;
    })
    .filter((value): value is MailThreadSummary => value !== null);
}

export async function getMailNotificationsData(userId: number): Promise<MailNotificationsData> {
  const threads = await loadThreadSummariesForUser(userId);
  const unreadThreads = threads.filter((thread) => thread.unreadCount > 0);

  const items = unreadThreads.slice(0, 5).map(
    (thread) =>
      ({
        threadId: thread.threadId,
        title: thread.title,
        preview: thread.latestMessage.trim().length > 0 ? thread.latestMessage : null,
        latestAtLabel: thread.latestAtLabel,
        unreadCount: thread.unreadCount
      }) satisfies MailNotificationItem
  );

  return {
    unreadCount: unreadThreads.reduce((total, thread) => total + thread.unreadCount, 0),
    items
  };
}

async function publishMessageReceivedNotification(params: {
  recipientUserId: number;
  senderUserId: number;
  messageId: number;
  threadId: number;
}): Promise<void> {
  try {
    const notifications = await getMailNotificationsData(params.recipientUserId);

    await publishUserNotification(
      params.recipientUserId,
      "notification.message.received",
      {
        type: "message",
        unreadMessageCount: notifications.unreadCount,
        messageId: String(params.messageId),
        conversationId: String(params.threadId),
        senderId: String(params.senderUserId)
      }
    );
  } catch (error) {
    console.error("[realtime] failed to publish message notification", error);
  }
}

async function loadThreadDetailForUser(userId: number, threadId: number): Promise<MailThreadDetail | null> {
  const rootRecipientRows = await query<RootRecipientRow>(
    `
      SELECT m.ultId, m.userId AS rootSenderUserId, mr.userGrpId, mr.userAcc
      FROM messages m
      INNER JOIN message_recipients mr
        ON mr.msgId = m.msgId
       AND mr.mailType = 'T'
      WHERE m.msgId = m.ultId
        AND m.ultId = ?
      LIMIT 1
    `,
    [threadId]
  );

  if (rootRecipientRows.length === 0) {
    return null;
  }

  const recipientId = toPositiveInteger(rootRecipientRows[0].userGrpId);
  if (!recipientId) {
    return null;
  }

  const counterpart = resolveThreadCounterpart(userId, {
    recipientId,
    recipientKind: toBoolean(rootRecipientRows[0].userAcc) ? "user" : "group",
    senderUserId: toPositiveInteger(rootRecipientRows[0].rootSenderUserId)
  });
  if (!counterpart) {
    return null;
  }

  const userMap =
    counterpart.kind === "user" ? await loadUserMap([counterpart.id]) : new Map<number, MailUserOption>();
  const groupMap =
    counterpart.kind === "group"
      ? await loadGroupMap([counterpart.id])
      : new Map<number, { label: string; memberCount: number }>();

  const rows = await query<ThreadMessageRow>(
    `
      SELECT
        m.msgId,
        m.ultId,
        m.userId,
        m.message,
        m.createdAt,
        sender.userGrpId AS senderGrpId,
        sender.userAcc AS senderUserAcc,
        COALESCE(recipient_status.recipientStatusCount, 0) AS recipientStatusCount,
        COALESCE(recipient_status.recipientReadCount, 0) AS recipientReadCount
      FROM messages m
      INNER JOIN message_status ms
        ON ms.msgId = m.msgId
      LEFT JOIN message_recipients sender
        ON sender.msgId = m.msgId
       AND sender.mailType = 'S'
      LEFT JOIN (
        SELECT
          msgId,
          COUNT(*) AS recipientStatusCount,
          SUM(CASE WHEN msgRead = TRUE THEN 1 ELSE 0 END) AS recipientReadCount
        FROM message_status
        WHERE sentReceived = 'R'
        GROUP BY msgId
      ) recipient_status
        ON recipient_status.msgId = m.msgId
      WHERE m.ultId = ?
        AND ms.userGrpId = ?
        AND ms.userAcc = TRUE
      ORDER BY m.createdAt ASC, m.msgId ASC
    `,
    [threadId, userId]
  );

  if (rows.length === 0) {
    return null;
  }

  const senderUserIds = rows
    .map((row) => toPositiveInteger(row.userId))
    .filter((value): value is number => value !== null);
  const senderGroupIds = rows
    .map((row) => (toBoolean(row.senderUserAcc) ? null : toPositiveInteger(row.senderGrpId)))
    .filter((value): value is number => value !== null);

  const senderUserMap = await loadUserMap(senderUserIds);
  const senderGroupMap = await loadGroupMap(senderGroupIds);

  const messages: MailMessageItem[] = rows
    .map((row) => {
      const msgId = toPositiveInteger(row.msgId);
      const authorUserId = toPositiveInteger(row.userId);
      if (!msgId) {
        return null;
      }

      const senderIsUser = toBoolean(row.senderUserAcc);
      const senderGroupId = toPositiveInteger(row.senderGrpId);
      const senderLabel = senderIsUser
        ? senderUserMap.get(authorUserId ?? 0)?.label ?? (authorUserId ? `User #${authorUserId}` : "User")
        : senderGroupId
          ? senderGroupMap.get(senderGroupId)?.label ?? `Group #${senderGroupId}`
          : "System";

      const senderSubtitle = senderIsUser ? senderUserMap.get(authorUserId ?? 0)?.subtitle ?? null : null;
      const recipientStatusCount = toPositiveInteger(row.recipientStatusCount) ?? 0;
      const recipientReadCount = toPositiveInteger(row.recipientReadCount) ?? 0;

      return {
        msgId,
        threadId,
        message: toStringValue(row.message) ?? "",
        createdAtLabel: formatMailDate(row.createdAt),
        senderLabel,
        senderSubtitle,
        sentByCurrentUser: authorUserId === userId,
        seenByRecipient: recipientStatusCount > 0 && recipientReadCount >= recipientStatusCount
      } satisfies MailMessageItem;
    })
    .filter((value): value is MailMessageItem => value !== null);

  const userMeta = counterpart.kind === "user" ? userMap.get(counterpart.id) : null;
  const groupMeta = counterpart.kind === "group" ? groupMap.get(counterpart.id) : null;

  return {
    threadId,
    recipientId: counterpart.id,
    recipientKind: counterpart.kind,
    title:
      counterpart.kind === "user"
        ? userMeta?.label ?? `User #${counterpart.id}`
        : groupMeta?.label ?? `Group #${counterpart.id}`,
    subtitle:
      counterpart.kind === "user"
        ? userMeta?.subtitle ?? null
        : `${groupMeta?.memberCount ?? 0} member${(groupMeta?.memberCount ?? 0) === 1 ? "" : "s"}`,
    lastMessageId: messages[messages.length - 1]?.msgId ?? 0,
    messages
  };
}

export async function getMailInboxPageData(userId: number, selectedThreadId: number | null): Promise<MailInboxPageData> {
  if (selectedThreadId) {
    await markThreadAsRead(userId, selectedThreadId);
  }

  const [threads, groups] = await Promise.all([loadThreadSummariesForUser(userId), loadGroupsForUser(userId)]);
  const selectedThread =
    selectedThreadId && threads.some((thread) => thread.threadId === selectedThreadId)
      ? await loadThreadDetailForUser(userId, selectedThreadId)
      : null;

  const recentUsers = Array.from(
    new Map(
      threads
        .filter((thread) => thread.recipientKind === "user")
        .map((thread) => [
          thread.recipientId,
          {
            userId: thread.recipientId,
            label: thread.title,
            subtitle: thread.subtitle
          } satisfies MailUserOption
        ])
    ).values()
  ).slice(0, 8);

  return {
    userId,
    threads,
    selectedThread,
    groups,
    recentUsers
  };
}

export async function searchMailUsersForUser(userId: number, rawSearch: string): Promise<MailUserOption[]> {
  const trimmed = rawSearch.trim();
  if (trimmed.length < 2) {
    return [];
  }

  const like = `%${trimmed}%`;
  const rows = await query<UserRow>(
    `
      SELECT u.userId, u.name, u.email, d.preferredName, d.firstname, d.lastname, d.town
      FROM user u
      LEFT JOIN user_details d ON d.userId = u.userId
      WHERE u.userId != ?
        AND (
          u.name LIKE ?
          OR u.email LIKE ?
          OR d.preferredName LIKE ?
          OR d.firstname LIKE ?
          OR d.lastname LIKE ?
        )
      ORDER BY d.preferredName ASC, d.firstname ASC, d.lastname ASC, u.name ASC
      LIMIT 12
    `,
    [userId, like, like, like, like, like]
  );

  return rows
    .map((row) => {
      const memberUserId = toPositiveInteger(row.userId);
      if (!memberUserId) {
        return null;
      }

      return {
        userId: memberUserId,
        label: getUserDisplayName(row),
        subtitle: buildUserSubtitle(row)
      } satisfies MailUserOption;
    })
    .filter((value): value is MailUserOption => value !== null);
}

async function resolveReplyTargetForUser(
  connection: PoolConnection,
  userId: number,
  threadId: number
): Promise<{ lastMessageId: number; recipientId: number; recipientKind: MailRecipientKind } | null> {
  const [rows] = await connection.query<RowDataPacket[]>(
    `
      SELECT MAX(m.msgId) AS lastMessageId
      FROM messages m
      INNER JOIN message_status ms
        ON ms.msgId = m.msgId
      WHERE m.ultId = ?
        AND ms.userGrpId = ?
        AND ms.userAcc = TRUE
    `,
    [threadId, userId]
  );

  const lastMessageId = toPositiveInteger(rows[0]?.lastMessageId);
  if (!lastMessageId) {
    return null;
  }

  const [recipientRows] = await connection.query<RowDataPacket[]>(
    `
      SELECT m.userId AS rootSenderUserId, mr.userGrpId, mr.userAcc
      FROM messages m
      INNER JOIN message_recipients mr
        ON mr.msgId = m.msgId
       AND mr.mailType = 'T'
      WHERE m.msgId = m.ultId
        AND m.ultId = ?
      LIMIT 1
    `,
    [threadId]
  );

  const recipientId = toPositiveInteger(recipientRows[0]?.userGrpId);
  if (!recipientId) {
    return null;
  }

  const counterpart = resolveThreadCounterpart(userId, {
    recipientId,
    recipientKind: toBoolean(recipientRows[0]?.userAcc) ? "user" : "group",
    senderUserId: toPositiveInteger(recipientRows[0]?.rootSenderUserId)
  });
  if (!counterpart) {
    return null;
  }

  return {
    lastMessageId,
    recipientId: counterpart.id,
    recipientKind: counterpart.kind
  };
}

function getProcedureStatus(result: unknown): ProcedureStatusRow | null {
  return flattenProcedureRows(result)[0] ?? null;
}

export async function createMailGroupForUser(params: {
  ownerUserId: number;
  groupName: string;
  memberUserIds: number[];
}): Promise<{ groupId: number; message: string }> {
  const connection = await getPool().getConnection();

  try {
    await connection.beginTransaction();

    const [procedureResult] = await connection.query(
      "CALL spGroupCreate(?, ?, false, false, @outGroupId)",
      [params.ownerUserId, params.groupName.trim()]
    );

    const status = getProcedureStatus(procedureResult);
    if (status && status.success === false) {
      throw new Error(toStringValue(status.msg) ?? "Unable to create group.");
    }

    const [outRows] = await connection.query<RowDataPacket[]>("SELECT @outGroupId AS groupId");
    const groupId = toPositiveInteger(outRows[0]?.groupId);
    if (!groupId) {
      throw new Error("Unable to create group.");
    }

    const uniqueMemberIds = Array.from(new Set([params.ownerUserId, ...params.memberUserIds])).filter(
      (value) => value > 0
    );

    for (const memberUserId of uniqueMemberIds) {
      const [memberResult] = await connection.query("CALL spGroupMemberCreate(?, ?, true)", [
        groupId,
        memberUserId
      ]);
      const memberStatus = getProcedureStatus(memberResult);
      if (memberStatus && memberStatus.success === false) {
        throw new Error(toStringValue(memberStatus.msg) ?? "Unable to add a group member.");
      }
    }

    await connection.commit();
    return { groupId, message: "Group created." };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function sendMailMessageForUser(params: {
  senderUserId: number;
  message: string;
  recipientId?: number | null;
  recipientKind?: MailRecipientKind | null;
  threadId?: number | null;
}): Promise<{
  threadId: number;
  messageId: number;
  recipientUserId: number | null;
  message: string;
}> {
  const connection = await getPool().getConnection();

  try {
    let prevMsgId: number | null = null;
    let recipientId = params.recipientId ?? null;
    let recipientKind = params.recipientKind ?? null;

    if (params.threadId) {
      const replyTarget = await resolveReplyTargetForUser(connection, params.senderUserId, params.threadId);
      if (!replyTarget) {
        throw new Error("Conversation not found.");
      }

      prevMsgId = replyTarget.lastMessageId;
      recipientId = replyTarget.recipientId;
      recipientKind = replyTarget.recipientKind;
    }

    if (!recipientId || !recipientKind) {
      throw new Error("Select who you want to message.");
    }

    const [procedureResult] = await connection.query(
      "CALL spMessageSend(?, ?, null, ?, ?, ?, 'T', @outMsgId, @outUltId, @outBccUserId)",
      [prevMsgId, params.senderUserId, params.message.trim(), recipientId, recipientKind === "user"]
    );

    const status = getProcedureStatus(procedureResult);
    if (status && status.success === false) {
      throw new Error(toStringValue(status.msg) ?? "Unable to send message.");
    }

    const [outRows] = await connection.query<RowDataPacket[]>(
      "SELECT @outMsgId AS msgId, @outUltId AS ultId, @outBccUserId AS bccUserId"
    );
    const threadId = toPositiveInteger(outRows[0]?.ultId);
    const messageId = toPositiveInteger(outRows[0]?.msgId);
    if (!threadId || !messageId) {
      throw new Error("Unable to send message.");
    }

    const recipientUserId =
      recipientKind === "user" && recipientId !== params.senderUserId
        ? recipientId
        : null;

    if (recipientUserId) {
      await publishMessageReceivedNotification({
        recipientUserId,
        senderUserId: params.senderUserId,
        messageId,
        threadId
      });
    }

    return {
      threadId,
      messageId,
      recipientUserId,
      message: "Message sent."
    };
  } finally {
    connection.release();
  }
}

export async function deleteMailMessageForUser(userId: number, msgId: number): Promise<void> {
  await query("CALL spMessageDelete(?, ?, true)", [msgId, userId]);
}

export async function deleteMailThreadForUser(userId: number, threadId: number): Promise<void> {
  await query("CALL spThreadDelete(?, ?, true)", [threadId, userId]);
}
