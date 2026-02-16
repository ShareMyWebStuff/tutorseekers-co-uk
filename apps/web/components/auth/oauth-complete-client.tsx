"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { SIGNUP_DRAFT_KEY } from "@/lib/constants/signup";

export function OAuthCompleteClient() {
  const router = useRouter();

  useEffect(() => {
    window.localStorage.removeItem(SIGNUP_DRAFT_KEY);
    router.replace("/");
  }, [router]);

  return <p className="text-sm text-muted-foreground">Finalising your account...</p>;
}