"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FaArrowLeft, FaEnvelope, FaPlus, FaTrash, FaUsers } from "react-icons/fa";

import {
  createMailGroupForSession,
  deleteMailMessageForSession,
  deleteMailThreadForSession,
  searchMailUsersForSession,
  sendMailMessageForSession
} from "@/lib/mail/actions";
import type { MailInboxPageData, MailRecipientKind, MailUserOption } from "@/lib/mail/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

type MemberMessagesClientProps = {
  data: MailInboxPageData;
};

type StatusState = {
  ok: boolean;
  message: string;
} | null;

export function MemberMessagesClient({ data }: MemberMessagesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<StatusState>(null);
  const [recipientKind, setRecipientKind] = useState<MailRecipientKind>("user");
  const [selectedUser, setSelectedUser] = useState<MailUserOption | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<number>(data.groups[0]?.groupId ?? 0);
  const [composeMessage, setComposeMessage] = useState("");
  const [replyMessage, setReplyMessage] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [userResults, setUserResults] = useState<MailUserOption[]>([]);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [groupSearchResults, setGroupSearchResults] = useState<MailUserOption[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<MailUserOption[]>([]);

  function showStatus(ok: boolean, message: string) {
    setStatus({ ok, message });
  }

  function resetCompose() {
    setComposeMessage("");
    setSelectedUser(null);
    setUserResults([]);
    setUserSearch("");
  }

  function addGroupMember(option: MailUserOption) {
    setSelectedMembers((current) => {
      if (current.some((entry) => entry.userId === option.userId)) {
        return current;
      }

      return [...current, option];
    });
  }

  function removeGroupMember(userId: number) {
    setSelectedMembers((current) => current.filter((entry) => entry.userId !== userId));
  }

  function refreshWithThread(threadId: number | undefined) {
    if (threadId) {
      router.push(`/member/messages?thread=${threadId}`);
    }
    router.refresh();
  }

  function handleUserSearch() {
    startTransition(async () => {
      const results = await searchMailUsersForSession({ search: userSearch });
      setUserResults(results);
      if (results.length === 0) {
        showStatus(false, "No matching users were found.");
      } else {
        setStatus(null);
      }
    });
  }

  function handleGroupSearch() {
    startTransition(async () => {
      const results = await searchMailUsersForSession({ search: groupSearch });
      setGroupSearchResults(results);
    });
  }

  function handleSendNewMessage() {
    startTransition(async () => {
      const result = await sendMailMessageForSession({
        recipientId: recipientKind === "user" ? selectedUser?.userId ?? null : selectedGroupId || null,
        recipientKind,
        message: composeMessage
      });

      if (!result.ok) {
        showStatus(false, result.message);
        return;
      }

      showStatus(true, result.message);
      resetCompose();
      refreshWithThread(result.threadId);
    });
  }

  function handleReply() {
    if (!data.selectedThread) {
      return;
    }

    startTransition(async () => {
      const result = await sendMailMessageForSession({
        threadId: data.selectedThread?.threadId,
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

  function handleDeleteMessage(msgId: number) {
    if (!window.confirm("Delete this message from your inbox?")) {
      return;
    }

    startTransition(async () => {
      const result = await deleteMailMessageForSession({ msgId });
      showStatus(result.ok, result.message);
      router.refresh();
    });
  }

  function handleDeleteThread(threadId: number) {
    if (!window.confirm("Delete this conversation from your inbox?")) {
      return;
    }

    startTransition(async () => {
      const result = await deleteMailThreadForSession({ threadId });
      showStatus(result.ok, result.message);
      router.push("/member/messages");
      router.refresh();
    });
  }

  function handleCreateGroup() {
    startTransition(async () => {
      const result = await createMailGroupForSession({
        groupName,
        memberUserIds: selectedMembers.map((member) => member.userId)
      });

      if (!result.ok) {
        showStatus(false, result.message);
        return;
      }

      showStatus(true, result.message);
      setIsCreateGroupOpen(false);
      setGroupName("");
      setGroupSearch("");
      setGroupSearchResults([]);
      setSelectedMembers([]);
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
            Send direct messages, follow conversation threads, and create groups for shared discussions.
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
          <div className="space-y-5">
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

            <Card className="border-[#d4dce4] bg-card shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="flex items-center gap-2 text-xl text-[#1c4966]">
                    <FaUsers className="h-5 w-5" />
                    Groups
                  </CardTitle>
                  <Button size="sm" onClick={() => setIsCreateGroupOpen(true)}>
                    <FaPlus className="h-3.5 w-3.5" />
                    Create group
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.groups.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No groups yet. Create one to message multiple members together.
                  </p>
                ) : (
                  data.groups.map((group) => (
                    <div key={group.groupId} className="rounded-lg border border-[#d4dce4] bg-white p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium text-[#1c4966]">{group.groupName}</p>
                        <Badge variant="secondary">
                          {group.memberCount} member{group.memberCount === 1 ? "" : "s"}
                        </Badge>
                      </div>

                      {group.members.length > 0 ? (
                        <p className="mt-2 text-sm text-muted-foreground">
                          {group.members.map((member) => member.label).join(", ")}
                        </p>
                      ) : null}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-5">
            <Card className="border-[#d4dce4] bg-card shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl text-[#1c4966]">New message</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant={recipientKind === "user" ? "default" : "outline"}
                    onClick={() => setRecipientKind("user")}
                  >
                    Person
                  </Button>
                  <Button
                    type="button"
                    variant={recipientKind === "group" ? "default" : "outline"}
                    onClick={() => setRecipientKind("group")}
                  >
                    Group
                  </Button>
                </div>

                {recipientKind === "user" ? (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input
                        value={userSearch}
                        onChange={(event) => setUserSearch(event.target.value)}
                        placeholder="Search by name or email"
                      />
                      <Button type="button" variant="outline" onClick={handleUserSearch} disabled={isPending}>
                        Search
                      </Button>
                    </div>

                    {selectedUser ? (
                      <div className="rounded-lg border border-[#d4dce4] bg-white px-3 py-2 text-sm">
                        <p className="font-medium text-[#1c4966]">{selectedUser.label}</p>
                        {selectedUser.subtitle ? (
                          <p className="text-muted-foreground">{selectedUser.subtitle}</p>
                        ) : null}
                      </div>
                    ) : data.recentUsers.length > 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Recent contacts
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {data.recentUsers.map((user) => (
                            <Button
                              key={user.userId}
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedUser(user)}
                            >
                              {user.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {userResults.length > 0 ? (
                      <div className="space-y-2 rounded-lg border border-[#d4dce4] bg-white p-3">
                        {userResults.map((user) => (
                          <button
                            key={user.userId}
                            type="button"
                            className="flex w-full items-start justify-between gap-3 rounded-md px-2 py-2 text-left hover:bg-[#f8fafc]"
                            onClick={() => setSelectedUser(user)}
                          >
                            <span>
                              <span className="block font-medium text-[#1c4966]">{user.label}</span>
                              {user.subtitle ? (
                                <span className="block text-xs text-muted-foreground">{user.subtitle}</span>
                              ) : null}
                            </span>
                            <span className="text-xs text-[#e6b25c]">Select</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <label className="block text-sm font-medium text-[#1c4966]">Choose a group</label>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={selectedGroupId || ""}
                      onChange={(event) => setSelectedGroupId(Number.parseInt(event.target.value, 10))}
                    >
                      <option value="">Select a group</option>
                      {data.groups.map((group) => (
                        <option key={group.groupId} value={group.groupId}>
                          {group.groupName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <Textarea
                  value={composeMessage}
                  onChange={(event) => setComposeMessage(event.target.value)}
                  placeholder="Write your message"
                  rows={6}
                />

                <div className="flex justify-end">
                  <Button
                    onClick={handleSendNewMessage}
                    disabled={
                      isPending ||
                      composeMessage.trim().length === 0 ||
                      (recipientKind === "user" ? selectedUser === null : selectedGroupId === 0)
                    }
                  >
                    Send message
                  </Button>
                </div>
              </CardContent>
            </Card>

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
                      onClick={() => handleDeleteThread(data.selectedThread!.threadId)}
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
                                onClick={() => handleDeleteMessage(message.msgId)}
                              >
                                <FaTrash className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>

                          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-foreground">
                            {message.message}
                          </p>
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

        <Dialog open={isCreateGroupOpen} onOpenChange={setIsCreateGroupOpen}>
          <DialogContent className="sm:max-w-[720px]">
            <DialogHeader>
              <DialogTitle>Create group</DialogTitle>
              <DialogDescription>
                Create a reusable messaging group and add the members who should receive group conversations.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-[#1c4966]">Group name</label>
                <Input value={groupName} onChange={(event) => setGroupName(event.target.value)} />
              </div>

              <div className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    value={groupSearch}
                    onChange={(event) => setGroupSearch(event.target.value)}
                    placeholder="Search users to add"
                  />
                  <Button type="button" variant="outline" onClick={handleGroupSearch} disabled={isPending}>
                    Search
                  </Button>
                </div>

                {groupSearchResults.length > 0 ? (
                  <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-[#d4dce4] bg-white p-3">
                    {groupSearchResults.map((user) => (
                      <button
                        key={user.userId}
                        type="button"
                        className="flex w-full items-start justify-between gap-3 rounded-md px-2 py-2 text-left hover:bg-[#f8fafc]"
                        onClick={() => addGroupMember(user)}
                      >
                        <span>
                          <span className="block font-medium text-[#1c4966]">{user.label}</span>
                          {user.subtitle ? (
                            <span className="block text-xs text-muted-foreground">{user.subtitle}</span>
                          ) : null}
                        </span>
                        <span className="text-xs text-[#e6b25c]">Add</span>
                      </button>
                    ))}
                  </div>
                ) : null}

                <div className="space-y-2">
                  <p className="text-sm font-medium text-[#1c4966]">Selected members</p>
                  {selectedMembers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Add members to the group. You will be added automatically.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {selectedMembers.map((member) => (
                        <button
                          key={member.userId}
                          type="button"
                          className="rounded-full border border-[#d4dce4] bg-[#f8fafc] px-3 py-1 text-sm text-[#1c4966]"
                          onClick={() => removeGroupMember(member.userId)}
                        >
                          {member.label} ×
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateGroupOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={handleCreateGroup} disabled={isPending || groupName.trim().length < 2}>
                  Create group
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </section>
    </main>
  );
}
