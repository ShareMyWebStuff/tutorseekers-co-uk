"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Mail, MailOpen, MessageSquareMore } from "lucide-react";

import type { HeaderNotificationsData } from "@/lib/header-notifications/types";
import { memberMessagesRoute, memberRequestsRoute } from "@/lib/member/profile-routes";
import { cn } from "@/lib/utils";

type HeaderNotificationsClientProps = {
  initialData: HeaderNotificationsData;
  className?: string;
};

function formatBadgeCount(count: number): string {
  return count > 9 ? "9+" : String(count);
}

async function loadHeaderNotifications(signal: AbortSignal): Promise<HeaderNotificationsData | null> {
  try {
    const response = await fetch("/api/member/header-notifications", {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json"
      },
      signal
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as HeaderNotificationsData;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return null;
    }

    return null;
  }
}

export function HeaderNotificationsClient({
  initialData,
  className
}: HeaderNotificationsClientProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const [data, setData] = useState(initialData);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    void (async () => {
      const nextData = await loadHeaderNotifications(controller.signal);
      if (nextData) {
        setData(nextData);
      }
    })();

    return () => controller.abort();
  }, [pathname, searchKey, refreshTick]);

  useEffect(() => {
    function handleFocus() {
      setRefreshTick((current) => current + 1);
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        setRefreshTick((current) => current + 1);
      }
    }

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const hasUnreadMail = data.mail.unreadCount > 0;
  const MailIcon = hasUnreadMail ? MailOpen : Mail;

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="group relative">
        <Link
          href={memberMessagesRoute()}
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e7e9ec] text-[#e7e9ec] transition-colors hover:bg-[#e7e9ec]/10"
          aria-label={hasUnreadMail ? `Open messages. ${data.mail.unreadCount} unread.` : "Open messages"}
        >
          <MailIcon className="h-4 w-4" />
          {hasUnreadMail ? (
            <span className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-[#e6b25c] px-1.5 py-0.5 text-[11px] font-semibold text-[#1c4966]">
              {formatBadgeCount(data.mail.unreadCount)}
            </span>
          ) : null}
        </Link>

        <div className="pointer-events-none absolute top-full right-0 z-50 mt-3 hidden w-[320px] rounded-2xl border border-[#d4dce4] bg-white p-3 text-left text-[#1c4966] shadow-xl group-hover:block group-focus-within:block">
          <p className="px-2 pb-2 text-sm font-semibold">New messages</p>

          {data.mail.items.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">No unread messages.</p>
          ) : (
            <div className="space-y-2">
              {data.mail.items.map((item) => (
                <Link
                  key={item.threadId}
                  href={memberMessagesRoute(item.threadId)}
                  className="pointer-events-auto block rounded-xl border border-[#d4dce4] bg-[#f8fafc] px-3 py-2 transition-colors hover:bg-[#f3f8fc]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-[#1c4966]">{item.title}</p>
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#e6b25c] px-1.5 py-0.5 text-[11px] font-semibold text-[#1c4966]">
                      {formatBadgeCount(item.unreadCount)}
                    </span>
                  </div>
                  {item.preview ? (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.preview}</p>
                  ) : null}
                  <p className="mt-2 text-[11px] text-muted-foreground">{item.latestAtLabel}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="group relative">
        <Link
          href={memberRequestsRoute()}
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e7e9ec] text-[#e7e9ec] transition-colors hover:bg-[#e7e9ec]/10"
          aria-label="Open booking request notifications"
        >
          <MessageSquareMore className="h-4 w-4" />
          {data.bookingRequests.unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-[#e6b25c] px-1.5 py-0.5 text-[11px] font-semibold text-[#1c4966]">
              {formatBadgeCount(data.bookingRequests.unreadCount)}
            </span>
          ) : null}
        </Link>

        <div className="pointer-events-none absolute top-full right-0 z-50 mt-3 hidden w-[320px] rounded-2xl border border-[#d4dce4] bg-white p-3 text-left text-[#1c4966] shadow-xl group-hover:block group-focus-within:block">
          <p className="px-2 pb-2 text-sm font-semibold">Booking request updates</p>

          {data.bookingRequests.items.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">No new booking request messages.</p>
          ) : (
            <div className="space-y-2">
              {data.bookingRequests.items.map((item) => (
                <Link
                  key={item.blockBookingRequestId}
                  href={item.href}
                  className="pointer-events-auto block rounded-xl border border-[#d4dce4] bg-[#f8fafc] px-3 py-2 transition-colors hover:bg-[#f3f8fc]"
                >
                  <p className="text-sm font-medium text-[#1c4966]">{item.label}</p>
                  {item.preview ? (
                    <p className="mt-1 text-xs text-muted-foreground">{item.preview}</p>
                  ) : null}
                  <p className="mt-2 text-[11px] text-muted-foreground">{item.createdAtLabel}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
