import Link from "next/link";
import { FaCamera, FaUserCircle } from "react-icons/fa";

import { StarRating } from "@/components/member/profile/star-rating";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ProfileHeaderStat } from "@/lib/member/profile-ui";
import {
  membersProfileMediaProfileViewRoute,
  memberProfileSectionRoute
} from "@/lib/member/profile-routes";

type ProfileHeaderCardProps = {
  userId: number;
  name: string;
  statusText: string;
  rating: number;
  reviewCount: number;
  headerStats: ProfileHeaderStat[];
  profilePhotoUrl?: string | null;
};

function getInitials(name: string): string {
  const initials = name
    .split(" ")
    .map((value) => value.trim())
    .filter(Boolean)
    .slice(0, 2)
    .map((value) => value[0]?.toUpperCase() ?? "")
    .join("");

  return initials.length > 0 ? initials : "MP";
}

export function ProfileHeaderCard({
  userId,
  name,
  statusText,
  rating,
  reviewCount,
  headerStats,
  profilePhotoUrl
}: ProfileHeaderCardProps) {
  return (
    <Card className="border-[#d4dce4] bg-card shadow-sm">
      <CardContent className="p-5 md:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
          <div className="flex items-start gap-4">
            <div className="relative">
              {profilePhotoUrl ? (
                <img
                  src={profilePhotoUrl}
                  alt={`${name} profile photo`}
                  className="h-24 w-24 rounded-full border-2 border-[#d4dce4] object-cover md:h-28 md:w-28"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#d4dce4] bg-[#eef4fa] text-xl font-semibold text-[#1c4966] md:h-28 md:w-28">
                  <FaUserCircle className="absolute h-12 w-12 text-[#9eb4c9]" aria-hidden="true" />
                  <span className="relative z-10 mt-12 text-xs">{getInitials(name)}</span>
                </div>
              )}

              <Link
                href={membersProfileMediaProfileViewRoute(userId, "photo")}
                aria-label="Open profile media overview"
                className="absolute -right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c9d9e6] bg-white text-[#1c4966] shadow-sm transition-colors hover:bg-[#eef4fa]"
              >
                <FaCamera className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-semibold text-[#1c4966] md:text-3xl">{name}</h1>
              <p className="text-sm text-muted-foreground">{statusText}</p>
              <StarRating rating={rating} reviewCount={reviewCount} />
            </div>
          </div>

          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 xl:mt-1">
            {headerStats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-md border border-[#d4dce4] bg-[#f8fafc] px-3 py-2 text-sm"
              >
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-1 font-semibold text-[#1c4966]">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="xl:ml-auto xl:pt-1">
            <Button asChild>
              <Link href={memberProfileSectionRoute(userId, "overview")}>Edit</Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
