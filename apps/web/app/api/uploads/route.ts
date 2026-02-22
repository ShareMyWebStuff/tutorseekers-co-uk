import { randomUUID } from "node:crypto";

import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { env } from "@/src/config/env";
import { getPresignedPutUrl } from "@/src/lib/uploads/presign";

export const runtime = "nodejs";

const uploadRequestSchema = z.object({
  uploadType: z.enum([
    "profilePhoto",
    "profileVideo",
    "blogImage",
    "blogVideo",
    "passport",
    "receipt",
    "csvImport"
  ]),
  contentType: z.string().min(1),
  fileName: z.string().optional(),
  dataset: z.string().optional()
});

type SessionUser = {
  id?: string;
  userId?: number | string | null;
  accountType?: string | null;
  role?: string | null;
};

function normalizeSessionUserId(raw: unknown): string | null {
  if (typeof raw === "number" && Number.isInteger(raw) && raw > 0) {
    return String(raw);
  }

  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed.length > 0) {
      return trimmed;
    }
  }

  return null;
}

function sanitizeSegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildObjectKey(prefix: string, fileName?: string): string {
  const safeName = sanitizeSegment(fileName || "upload");
  const finalName = safeName.length > 0 ? safeName : "upload";
  return `${prefix}${Date.now()}-${randomUUID()}-${finalName}`;
}

type UploadPolicy = {
  bucket: string;
  keyPrefix: string;
  requiresTutor: boolean;
  requiresAdmin?: boolean;
};

function resolveUploadPolicy(
  uploadType: z.infer<typeof uploadRequestSchema>["uploadType"],
  dataset?: string,
  tutorId?: string
): UploadPolicy {
  if (uploadType === "profilePhoto") {
    return {
      bucket: env.buckets.public,
      keyPrefix: "images/originals/profile/",
      requiresTutor: true
    };
  }

  if (uploadType === "profileVideo") {
    return {
      bucket: env.buckets.public,
      keyPrefix: "videos/raw/profile/",
      requiresTutor: true
    };
  }

  if (uploadType === "blogImage") {
    return {
      bucket: env.buckets.public,
      keyPrefix: "images/originals/blog/",
      requiresTutor: true
    };
  }

  if (uploadType === "blogVideo") {
    return {
      bucket: env.buckets.public,
      keyPrefix: "videos/raw/blog/",
      requiresTutor: true
    };
  }

  if (uploadType === "passport") {
    return {
      bucket: env.buckets.sensitive,
      keyPrefix: "passports/",
      requiresTutor: true
    };
  }

  if (uploadType === "receipt") {
    if (!tutorId) {
      throw new Error("Unable to determine tutorId for receipt upload.");
    }
    return {
      bucket: env.buckets.privateDocs,
      keyPrefix: `receipts/${sanitizeSegment(tutorId)}/`,
      requiresTutor: true
    };
  }

  return {
    bucket: env.buckets.dataImports,
    keyPrefix: `raw/${sanitizeSegment(dataset || "default")}/`,
    requiresTutor: false,
    requiresAdmin: true
  };
}

async function getCurrentUser(): Promise<SessionUser | null> {
  if (env.isLocal && env.uploads.allowDevMockAuth) {
    const mockRole = env.uploads.mockRole;
    return {
      id: "dev-mock-user",
      userId: 1,
      accountType: mockRole === "admin" ? "A" : "T",
      role: mockRole === "admin" ? "admin" : "tutor"
    };
  }

  const session = await auth.api.getSession({ headers: await headers() });
  return (session?.user as SessionUser | undefined) || null;
}

function isTutorUser(user: SessionUser | null): boolean {
  if (!user) {
    return false;
  }
  return user.accountType === "T" || user.role === "tutor";
}

function isAdminUser(user: SessionUser | null): boolean {
  if (!user) {
    return false;
  }
  return user.role === "admin" || user.accountType === "A";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = uploadRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid upload request payload." },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const tutorId = normalizeSessionUserId(user?.userId ?? user?.id);
    const policy = resolveUploadPolicy(parsed.data.uploadType, parsed.data.dataset, tutorId || undefined);

    if (policy.requiresTutor && !isTutorUser(user)) {
      return NextResponse.json({ error: "Tutor authentication is required." }, { status: 403 });
    }

    if (policy.requiresAdmin && !isAdminUser(user)) {
      return NextResponse.json({ error: "Admin access is required." }, { status: 403 });
    }

    const objectKey = buildObjectKey(policy.keyPrefix, parsed.data.fileName);
    const putUrl = await getPresignedPutUrl(
      policy.bucket,
      objectKey,
      parsed.data.contentType,
      900
    );

    return NextResponse.json({
      ok: true,
      bucket: policy.bucket,
      key: objectKey,
      putUrl,
      expiresIn: 900
    });
  } catch (error) {
    console.error("[api/uploads] failed to issue presigned upload URL", error);
    return NextResponse.json(
      { error: "Unable to create an upload URL at this time." },
      { status: 500 }
    );
  }
}
