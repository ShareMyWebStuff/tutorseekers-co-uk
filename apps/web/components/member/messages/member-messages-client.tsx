"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";
import { FaArrowLeft, FaEnvelope, FaTrash } from "react-icons/fa";

import {
  deleteMailMessageForSession,
  deleteMailThreadForSession,
  sendMailMessageForSession
} from "@/lib/mail/actions";
import type { MailInboxPageData } from "@/lib/mail/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

export function MemberMessagesClient({ data }: MemberMessagesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<StatusState>(null);
  const [replyMessage, setReplyMessage] = useState("");
  const [deleteMessageTarget, setDeleteMessageTarget] = useState<number | null>(null);
  const [deleteThreadTarget, setDeleteThreadTarget] = useState<number | null>(null);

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
    if (!data.selectedThread) {
      return;
    }

    const threadId = data.selectedThread.threadId;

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

  function handleDeleteMessage() {
    if (!deleteMessageTarget) {
      return;
    }

    startTransition(async () => {
      const result = await deleteMailMessageForSession({ msgId: deleteMessageTarget });
      showStatus(result.ok, result.message);
      if (result.ok) {
        setDeleteMessageTarget(null);
      }
      router.refresh();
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
    <main className="flex-1 py-8 md:py-10">
      <section className="mx-auto w-full max-w-[1280px] space-y-5 px-4 md:px-6">
        <Button asChild variant="outline" className="border-[#c8d6e2] bg-white text-[#1c4966]">
          <Link href={`/member/${data.userId}/activity-center`}>
            <FaArrowLeft className="h-4 w-4" />
            Back to Activity Center
          </Link>
        </Button>

        <header className="space-y-2">
          <h1 className="text-3xl font-semibold text-[#1c4966] md:text-4xl">Messages</h1>
          <p className="text-sm text-muted-foreground">
            Follow your conversation threads and reply to messages here.
          </p>
        </header>

        {status ? (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              status.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {status.message}
          </div>
        ) : null}

        <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
          <div>
            <Card className="border-[#d4dce4] bg-card shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-xl text-[#1c4966]">
                  <FaEnvelope className="h-5 w-5" />
                  Inbox
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.threads.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No conversations yet.</p>
                ) : (
                  data.threads.map((thread) => {
                    const isSelected = data.selectedThread?.threadId === thread.threadId;

                    return (
                      <Link
                        key={thread.threadId}
                        href={`/member/messages?thread=${thread.threadId}`}
                        className={`block rounded-lg border p-3 transition-colors ${
                          isSelected
                            ? "border-[#e6b25c] bg-[#fffaf1]"
                            : "border-[#d4dce4] bg-white hover:border-[#e6b25c]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#1c4966]">{thread.title}</p>
                            {thread.subtitle ? (
                              <p className="truncate text-xs text-muted-foreground">{thread.subtitle}</p>
                            ) : null}
                          </div>
                          {thread.unreadCount > 0 ? <Badge>{thread.unreadCount}</Badge> : null}
                        </div>

                        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{thread.latestMessage}</p>
                        <p className="mt-2 text-xs text-muted-foreground">{thread.latestAtLabel}</p>
                      </Link>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="border-[#d4dce4] bg-card shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl text-[#1c4966]">
                      {data.selectedThread ? data.selectedThread.title : "Conversation"}
                    </CardTitle>
                    {data.selectedThread?.subtitle ? (
                      <p className="mt-1 text-sm text-muted-foreground">{data.selectedThread.subtitle}</p>
                    ) : null}
                  </div>

                  {data.selectedThread ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteThreadTarget(data.selectedThread!.threadId)}
                    >
                      <FaTrash className="h-3.5 w-3.5" />
                      Delete thread
                    </Button>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {!data.selectedThread ? (
                  <p className="text-sm text-muted-foreground">
                    Select a conversation from the inbox to read messages and reply.
                  </p>
                ) : (
                  <>
                    <div className="space-y-3">
                      {data.selectedThread.messages.map((message) => (
                        <div
                          key={message.msgId}
                          className={`rounded-lg border p-3 ${
                            message.sentByCurrentUser
                              ? "border-[#d6e4ef] bg-[#f7fbff]"
                              : "border-[#ead8b6] bg-[#fffaf1]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-medium text-[#1c4966]">{message.senderLabel}</p>
                              {message.senderSubtitle ? (
                                <p className="text-xs text-muted-foreground">{message.senderSubtitle}</p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">{message.createdAtLabel}</span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => setDeleteMessageTarget(message.msgId)}
                              >
                                <FaTrash className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>

                          <div className="mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground">
                            {renderMessageWithLinks(message.message)}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-3 rounded-lg border border-[#d4dce4] bg-white p-4">
                      <h3 className="text-sm font-medium text-[#1c4966]">Reply</h3>
                      <Textarea
                        value={replyMessage}
                        onChange={(event) => setReplyMessage(event.target.value)}
                        placeholder="Write your reply"
                        rows={5}
                      />
                      <div className="flex justify-end">
                        <Button onClick={handleReply} disabled={isPending || replyMessage.trim().length === 0}>
                          Send reply
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <Dialog
          open={deleteMessageTarget !== null}
          onOpenChange={(open) => (!open ? setDeleteMessageTarget(null) : null)}
        >
          <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
            <DialogHeader>
              <DialogTitle className="text-[#1c4966]">Delete message</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this message from your inbox?
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="border-[#c8d6e2] bg-white text-[#1c4966]"
                onClick={() => setDeleteMessageTarget(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="button" variant="destructive" onClick={handleDeleteMessage} disabled={isPending}>
                {isPending ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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
