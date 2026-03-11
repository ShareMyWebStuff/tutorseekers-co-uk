import "server-only";

import { query, type DbRow } from "@acme/db";

export type UserReview = {
  reviewerId: number;
  reviewer: string;
  rating: number;
  review: string;
  reviewDate: string;
};

type UserReviewRow = DbRow & {
  reviewerId?: unknown;
  reviewer?: unknown;
  rating?: unknown;
  review?: unknown;
  reviewDate?: unknown;
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toPositiveInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) {
    return value;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }

    const parsed = Number.parseInt(trimmed, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  }

  return null;
}

function toText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function toRating(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(5, value));
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }

    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(5, parsed)) : null;
  }

  return null;
}

function toIsoDate(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }

  return null;
}

function normalizeUserReviewRow(row: UserReviewRow): UserReview | null {
  const reviewerId = toPositiveInteger(row.reviewerId);
  const reviewer = toText(row.reviewer);
  const rating = toRating(row.rating);
  const review = toText(row.review);
  const reviewDate = toIsoDate(row.reviewDate);

  if (!reviewerId || reviewer.length === 0 || rating === null || review.length === 0 || !reviewDate) {
    return null;
  }

  return {
    reviewerId,
    reviewer,
    rating,
    review,
    reviewDate
  };
}

function isProcedureReviewRow(value: unknown): value is UserReviewRow {
  if (!isObjectRecord(value)) {
    return false;
  }

  return (
    toPositiveInteger(value.reviewerId) !== null &&
    toText(value.reviewer).length > 0 &&
    toRating(value.rating) !== null &&
    toText(value.review).length > 0
  );
}

function collectProcedureReviewRows(rawProcedureResult: unknown): UserReviewRow[] {
  const rows: UserReviewRow[] = [];

  const visit = (node: unknown): void => {
    if (!Array.isArray(node)) {
      return;
    }

    for (const item of node) {
      if (isProcedureReviewRow(item)) {
        rows.push(item);
        continue;
      }

      if (Array.isArray(item)) {
        visit(item);
      }
    }
  };

  visit(rawProcedureResult);
  return rows;
}

export function getReviewsFromProcedureResult(rawProcedureResult: unknown): UserReview[] {
  return collectProcedureReviewRows(rawProcedureResult)
    .map(normalizeUserReviewRow)
    .filter((row): row is UserReview => row !== null);
}

export async function getUserReviewsForMember(userId: number): Promise<UserReview[]> {
  const rows = await query<UserReviewRow>(
    `
      SELECT reviewerId, reviewer, rating, review, reviewDate
      FROM user_review
      WHERE userId = ?
      ORDER BY reviewDate DESC, reviewerId DESC
    `,
    [userId]
  );

  return rows
    .map(normalizeUserReviewRow)
    .filter((row): row is UserReview => row !== null);
}
