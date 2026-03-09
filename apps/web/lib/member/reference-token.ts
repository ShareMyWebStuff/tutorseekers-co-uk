import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { getAuthEnv } from "@/lib/auth-env";

type ReferenceTokenPayload = {
  referenceId: number;
  userId: number;
  email: string;
  expiresAt: number;
};

const REFERENCE_TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30;

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function fromBase64Url(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signSegment(segment: string): string {
  return createHmac("sha256", getAuthEnv().secret).update(segment).digest("base64url");
}

export function createReferenceToken(input: {
  referenceId: number;
  userId: number;
  email: string;
  expiresAt?: number;
}): string {
  const payload: ReferenceTokenPayload = {
    referenceId: input.referenceId,
    userId: input.userId,
    email: input.email.trim().toLowerCase(),
    expiresAt: input.expiresAt ?? Date.now() + REFERENCE_TOKEN_TTL_MS
  };

  const payloadSegment = toBase64Url(JSON.stringify(payload));
  const signature = signSegment(payloadSegment);

  return `${payloadSegment}.${signature}`;
}

export function verifyReferenceToken(
  token: string,
  expected: { referenceId: number; userId: number; email: string }
): { ok: true; payload: ReferenceTokenPayload } | { ok: false; message: string } {
  const normalizedToken = token.trim();
  const [payloadSegment, signatureSegment] = normalizedToken.split(".");

  if (!payloadSegment || !signatureSegment) {
    return { ok: false, message: "This reference link is invalid." };
  }

  const expectedSignature = signSegment(payloadSegment);
  const provided = Buffer.from(signatureSegment, "utf8");
  const actual = Buffer.from(expectedSignature, "utf8");

  if (provided.length !== actual.length || !timingSafeEqual(provided, actual)) {
    return { ok: false, message: "This reference link could not be verified." };
  }

  try {
    const payload = JSON.parse(fromBase64Url(payloadSegment)) as Partial<ReferenceTokenPayload>;
    if (
      typeof payload.referenceId !== "number" ||
      typeof payload.userId !== "number" ||
      typeof payload.email !== "string" ||
      typeof payload.expiresAt !== "number"
    ) {
      return { ok: false, message: "This reference link is invalid." };
    }

    if (payload.expiresAt < Date.now()) {
      return { ok: false, message: "This reference link has expired." };
    }

    if (
      payload.referenceId !== expected.referenceId ||
      payload.userId !== expected.userId ||
      payload.email.trim().toLowerCase() !== expected.email.trim().toLowerCase()
    ) {
      return { ok: false, message: "This reference link does not match the request." };
    }

    return { ok: true, payload: payload as ReferenceTokenPayload };
  } catch {
    return { ok: false, message: "This reference link is invalid." };
  }
}
