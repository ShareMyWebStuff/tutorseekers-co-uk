import Link from "next/link";
import { MessageSquareMore } from "lucide-react";

import { getBookingRequestNotificationsData } from "@/lib/member/booking-request-service";
import { memberRequestsRoute } from "@/lib/member/profile-routes";

type HeaderBookingRequestNotificationsProps = {
  userId: number;
  className?: string;
};

export async function HeaderBookingRequestNotifications({
  userId,
  className
}: HeaderBookingRequestNotificationsProps) {
  const notifications = await getBookingRequestNotificationsData(userId);

  return (
    <div className={`group relative ${className ?? ""}`}>
      <Link
        href={memberRequestsRoute()}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e7e9ec] text-[#e7e9ec] transition-colors hover:bg-[#e7e9ec]/10"
        aria-label="Open booking request notifications"
      >
        <MessageSquareMore className="h-4 w-4" />
        {notifications.unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-[#e6b25c] px-1.5 py-0.5 text-[11px] font-semibold text-[#1c4966]">
            {notifications.unreadCount > 9 ? "9+" : notifications.unreadCount}
          </span>
        ) : null}
      </Link>

      <div className="absolute top-full right-0 z-50 hidden w-[320px] pt-3 text-left group-hover:block group-focus-within:block">
        <div className="rounded-2xl border border-[#d4dce4] bg-white p-3 text-[#1c4966] shadow-xl">
          <p className="px-2 pb-2 text-sm font-semibold">Booking request updates</p>

          {notifications.items.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">No new booking request messages.</p>
          ) : (
            <div className="space-y-2">
              {notifications.items.map((item) => (
                <Link
                  key={item.blockBookingRequestId}
                  href={item.href}
                  className="block rounded-xl border border-[#d4dce4] bg-[#f8fafc] px-3 py-2 transition-colors hover:bg-[#f3f8fc]"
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
