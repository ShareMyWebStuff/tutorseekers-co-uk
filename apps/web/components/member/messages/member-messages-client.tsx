"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition
} from "react";
import {
  ArrowLeft,
  ChevronDown,
  Lock,
  Mail,
  MessageCircle,
  Send,
  SlidersHorizontal,
  Trash2
} from "lucide-react";

import {
  deleteMailThreadForSession,
  sendMailMessageForSession
} from "@/lib/mail/actions";
import { useUserNotificationsRealtime } from "@/hooks/useUserNotificationsRealtime";
import {
  USER_NOTIFICATION_MESSAGE_RECEIVED_BROWSER_EVENT
} from "@/lib/realtime/types";
import type {
  MailInboxPageData,
  MailMessageItem,
  MailThreadSummary
} from "@/lib/mail/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

type MemberMessagesClientProps = {
  data: MailInboxPageData;
};

type StatusState = {
  ok: boolean;
  message: string;
} | null;

const MESSAGE_LINK_PATTERN = /(https?:\/\/[^\s]+|\/(?:knowledge-centre|member)\/[^\s]+)/g;

async function loadMessagesInboxData(threadId: number | null): Promise<MailInboxPageData | null> {
  const searchParams = new URLSearchParams();
  if (threadId) {
    searchParams.set("thread", String(threadId));
  }

  const response = await fetch(`/api/member/messages?${searchParams.toString()}`, {
    method: "GET",
    cache: "no-store",
    headers: {
      Accept: "application/json"
    }
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as MailInboxPageData;
}

function renderMessageWithLinks(message: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let lastIndex = 0;

  for (const match of message.matchAll(MESSAGE_LINK_PATTERN)) {
    const href = match[0];
    const index = match.index ?? 0;

    if (index > lastIndex) {
      parts.push(message.slice(lastIndex, index));
    }

    parts.push(
      href.startsWith("/") ? (
        <Link key={`${href}-${index}`} href={href} className="font-medium text-[#1c4966] underline">
          {href}
        </Link>
      ) : (
        <a
          key={`${href}-${index}`}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-[#1c4966] underline"
        >
          {href}
        </a>
      )
    );

    lastIndex = index + href.length;
  }

  if (lastIndex < message.length) {
    parts.push(message.slice(lastIndex));
  }

  return parts;
}

function normalizeSubtitle(value: string | null): string | null {
  return value?.replace("Â·", "-").replace("·", "-") ?? null;
}

function getInitial(label: string): string {
  return label.trim().charAt(0).toUpperCase() || "?";
}

function getTimeLabel(label: string): string {
  const parts = label.split(",");
  return parts.length > 1 ? parts[parts.length - 1].trim() : label;
}

function ThreadListItem({
  thread,
  isSelected
}: {
  thread: MailThreadSummary;
  isSelected: boolean;
}) {
  return (
    <Link
      href={`/member/messages?thread=${thread.threadId}`}
      className={`block rounded-xl border p-4 transition-colors ${
        isSelected
          ? "border-[#0F9F8F] bg-[#E6F4F1] shadow-[0_10px_24px_rgba(15,159,143,0.12)]"
          : "border-transparent bg-white hover:border-[#B7E3DC] hover:bg-[#F7FAFC]"
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF3F8] text-sm font-semibold text-[#1c4966]">
          {getInitial(thread.title)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-sm font-semibold text-[#102F45]">{thread.title}</p>
            <span className="shrink-0 text-xs text-[#52677A]">{getTimeLabel(thread.latestAtLabel)}</span>
          </div>
          <p className="mt-1 line-clamp-2 text-sm leading-5 text-[#31536A]">{thread.latestMessage}</p>
        </div>
        {thread.unreadCount > 0 ? (
          <span className="mt-8 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#0F9F8F] px-2 text-xs font-semibold text-white">
            {thread.unreadCount}
          </span>
        ) : null}
      </div>
    </Link>
  );
}

function MessageBubble({ message }: { message: MailMessageItem }) {
  const sentByCurrentUser = message.sentByCurrentUser;
  const deliveryLabel = message.seenByRecipient ? "Seen" : "Sent";

  return (
    <div className={`flex gap-3 ${sentByCurrentUser ? "justify-end" : "justify-start"}`}>
      {!sentByCurrentUser ? (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF3F8] text-sm font-semibold text-[#1c4966]">
          {getInitial(message.senderLabel)}
        </span>
      ) : null}

      <div
        className={`max-w-[78%] rounded-xl border px-4 py-3 text-sm shadow-sm ${
          sentByCurrentUser
            ? "border-[#B7E3DC] bg-[#E6F4F1] text-[#102F45]"
            : "border-[#D9E2EC] bg-white text-[#102F45]"
        }`}
      >
        {!sentByCurrentUser ? (
          <p className="mb-1 text-xs font-semibold text-[#52677A]">{message.senderLabel}</p>
        ) : null}
        <div className="whitespace-pre-wrap leading-6">{renderMessageWithLinks(message.message)}</div>
        <p className={`mt-2 text-right text-xs ${sentByCurrentUser ? "text-[#52677A]" : "text-[#71869A]"}`}>
          {message.createdAtLabel}
          {sentByCurrentUser ? (
            <span
              className="ml-2 text-[#0F9F8F]"
              aria-label={deliveryLabel}
              title={deliveryLabel}
            >
              {message.seenByRecipient ? "✓✓" : "✓"}
            </span>
          ) : null}
        </p>
      </div>

      {sentByCurrentUser ? (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F9F8F] text-sm font-semibold text-white">
          {getInitial(message.senderLabel)}
        </span>
      ) : null}
    </div>
  );
}

function EmptyConversationState() {
  return (
    <Card className="flex min-h-[270px] items-center justify-center border-[#D9E2EC] bg-white shadow-sm">
      <CardContent className="flex flex-col items-center px-6 py-12 text-center">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-[#DFF7EF] text-[#0F9F8F]">
          <Mail className="h-11 w-11" aria-hidden="true" />
          <span className="absolute -bottom-1 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#E6F4F1] text-[#0F9F8F] shadow-sm">
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <h2 className="mt-6 text-lg font-semibold text-[#1c4966]">
          Select a message to view the conversation
        </h2>
        <p className="mt-2 max-w-xs text-sm leading-6 text-[#52677A]">
          Reply to students, parents or tutors from one organised inbox.
        </p>
      </CardContent>
    </Card>
  );
}

export function MemberMessagesClient({ data }: MemberMessagesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [inboxData, setInboxData] = useState(data);
  const [status, setStatus] = useState<StatusState>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [deleteThreadTarget, setDeleteThreadTarget] = useState<number | null>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedThreadId = inboxData.selectedThread?.threadId ?? null;

  const requestMessagesRefresh = useCallback(() => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }

    refreshTimerRef.current = setTimeout(async () => {
      const nextData = await loadMessagesInboxData(selectedThreadId);
      if (nextData) {
        setInboxData(nextData);
      }
      router.refresh();
      refreshTimerRef.current = null;
    }, 50);
  }, [router, selectedThreadId]);

  useEffect(() => {
    setInboxData(data);
  }, [data]);

  const handleRealtimeMessageReceived = useCallback(
    () => {
      requestMessagesRefresh();
    },
    [requestMessagesRefresh]
  );

  useEffect(() => {
    function handleBrowserMessageReceived() {
      requestMessagesRefresh();
    }

    window.addEventListener(
      USER_NOTIFICATION_MESSAGE_RECEIVED_BROWSER_EVENT,
      handleBrowserMessageReceived
    );

    return () => {
      window.removeEventListener(
        USER_NOTIFICATION_MESSAGE_RECEIVED_BROWSER_EVENT,
        handleBrowserMessageReceived
      );

      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, [requestMessagesRefresh]);

  useEffect(() => {
    function handleFocus() {
      requestMessagesRefresh();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        requestMessagesRefresh();
      }
    }

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [requestMessagesRefresh]);

  const realtimeHandlers = useMemo(
    () => ({
      "notification.message.received": handleRealtimeMessageReceived
    }),
    [handleRealtimeMessageReceived]
  );

  useUserNotificationsRealtime(inboxData.userId, realtimeHandlers);

  function showStatus(ok: boolean, message: string) {
    setStatus({ ok, message });
  }

  function refreshWithThread(threadId: number | undefined) {
    if (threadId) {
      router.push(`/member/messages?thread=${threadId}`);
    }
    router.refresh();
  }

  function handleReply() {
    if (!inboxData.selectedThread) {
      return;
    }

    const threadId = inboxData.selectedThread.threadId;

    startTransition(async () => {
      const result = await sendMailMessageForSession({
        threadId,
        message: replyMessage
      });

      if (!result.ok) {
        showStatus(false, result.message);
        return;
      }

      setReplyMessage("");
      showStatus(true, result.message);
      refreshWithThread(result.threadId);
    });
  }

  function handleDeleteThread() {
    if (!deleteThreadTarget) {
      return;
    }

    startTransition(async () => {
      const result = await deleteMailThreadForSession({ threadId: deleteThreadTarget });
      showStatus(result.ok, result.message);
      if (result.ok) {
        setDeleteThreadTarget(null);
      }
      router.push("/member/messages");
      router.refresh();
    });
  }

  return (
    <main className="flex-1 bg-[#F7FAFC] py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={`/member/${inboxData.userId}/activity-center`}>
            <ArrowLeft className="h-4 w-4" />
            Back to Activity Center
          </Link>
        </Button>

        <header className="space-y-2">
          <h1 className="text-3xl font-semibold text-[#102F45] md:text-4xl">Messages</h1>
          <p className="text-sm text-[#52677A]">
            Follow your conversation threads and reply to messages here.
          </p>
        </header>

        {status ? (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              status.ok
                ? "border-[#B7E3DC] bg-[#E6F4F1] text-[#0F766E]"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {status.message}
          </div>
        ) : null}

        <div className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
          <Card className="border-[#D9E2EC] bg-white shadow-sm">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b border-[#EEF3F8] px-5 py-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-[#1c4966]" aria-hidden="true" />
                  <h2 className="text-lg font-semibold text-[#102F45]">Inbox</h2>
                </div>
                <div className="flex items-center gap-4 text-sm text-[#31536A]">
                  <button type="button" className="inline-flex items-center gap-1 font-medium">
                    All
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" aria-label="Filter messages">
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-2 p-4">
                {inboxData.threads.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#D9E2EC] p-4 text-sm text-[#52677A]">
                    No conversations yet.
                  </p>
                ) : (
                  inboxData.threads.map((thread) => (
                    <ThreadListItem
                      key={thread.threadId}
                      thread={thread}
                      isSelected={inboxData.selectedThread?.threadId === thread.threadId}
                    />
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {!inboxData.selectedThread ? (
            <EmptyConversationState />
          ) : (
            <Card className="border-[#D9E2EC] bg-white shadow-sm">
              <CardContent className="space-y-5 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-semibold text-[#102F45]">{inboxData.selectedThread.title}</h2>
                    {inboxData.selectedThread.subtitle ? (
                      <p className="mt-1 text-sm text-[#52677A]">
                        {normalizeSubtitle(inboxData.selectedThread.subtitle)}
                      </p>
                    ) : null}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleteThreadTarget(inboxData.selectedThread!.threadId)}
                    className="border-[#B7E3DC] bg-white text-[#0F766E] hover:bg-[#E6F4F1]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete thread
                  </Button>
                </div>

                <div className="min-h-[170px] space-y-4">
                  {inboxData.selectedThread.messages.map((message) => (
                    <MessageBubble key={message.msgId} message={message} />
                  ))}
                </div>

                <div className="rounded-xl border border-[#D9E2EC] bg-white">
                  <Textarea
                    value={replyMessage}
                    onChange={(event) => setReplyMessage(event.target.value)}
                    placeholder="Write your message..."
                    rows={3}
                    className="min-h-[90px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
                  />
                  <div className="flex items-center justify-end gap-3 border-t border-[#EEF3F8] px-4 py-3">
                    <Button
                      type="button"
                      onClick={handleReply}
                      disabled={isPending || replyMessage.trim().length === 0}
                    >
                      Send message
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <p className="flex items-center gap-2 text-xs text-[#71869A]">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  Replies are sent securely through TutorSeekers.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <Dialog
          open={deleteThreadTarget !== null}
          onOpenChange={(open) => (!open ? setDeleteThreadTarget(null) : null)}
        >
          <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
            <DialogHeader>
              <DialogTitle className="text-[#1c4966]">Delete thread</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this conversation from your inbox?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                onClick={() => setDeleteThreadTarget(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="button" variant="destructive" onClick={handleDeleteThread} disabled={isPending}>
                {isPending ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    </main>
  );
}
