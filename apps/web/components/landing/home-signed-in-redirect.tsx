"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { memberActivityCenterRoute } from "@/lib/member/profile-routes";

export function HomeSignedInRedirect() {
  const router = useRouter();

  useEffect(() => {
    const controller = new AbortController();

    void (async () => {
      try {
        const response = await fetch("/api/member/header-session", {
          method: "GET",
          cache: "no-store",
          headers: {
            Accept: "application/json"
          },
          signal: controller.signal
        });

        if (!response.ok) {
          return;
        }

        const session = (await response.json()) as { isSignedIn?: boolean; userId?: number | null };
        if (session.isSignedIn && typeof session.userId === "number") {
          router.replace(memberActivityCenterRoute(session.userId));
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    })();

    return () => controller.abort();
  }, [router]);

  return null;
}
