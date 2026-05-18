"use client";

import { useState } from "react";

import { StarRating } from "@/components/member/profile/star-rating";
import { Button } from "@/components/ui/button";
import type { ProfileReview } from "@/lib/member/profile-ui";

type ProfileReviewsListProps = {
  userId: number;
  initialReviews: ProfileReview[];
  totalReviewCount: number;
  allReviews?: ProfileReview[];
};

type ReviewsResponse = {
  reviews?: ProfileReview[];
  error?: string;
};

export function ProfileReviewsList({
  userId,
  initialReviews,
  totalReviewCount,
  allReviews
}: ProfileReviewsListProps) {
  const [reviews, setReviews] = useState(initialReviews);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isShowingAllReviews = reviews.length >= totalReviewCount;
  const shouldShowToggleButton = totalReviewCount > initialReviews.length;

  async function toggleReviews() {
    setErrorMessage(null);

    if (isShowingAllReviews) {
      setReviews(initialReviews);
      return;
    }

    if (allReviews) {
      setReviews(allReviews);
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`/api/member/${userId}/reviews`, {
        headers: {
          Accept: "application/json"
        }
      });
      const payload = (await response.json()) as ReviewsResponse;

      if (!response.ok || !Array.isArray(payload.reviews)) {
        throw new Error(payload.error ?? "Unable to load reviews.");
      }

      setReviews(payload.reviews);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to load reviews.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {reviews.map((review, index) => (
        <div
          key={`${review.reviewer}-${review.date}-${index}`}
          className="rounded-lg border border-[#d4dce4] bg-[#f8fafc] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-[#1c4966]">{review.reviewer}</p>
            <p className="text-xs text-muted-foreground">{review.date}</p>
          </div>
          <div className="mt-2">
            <StarRating rating={review.rating} reviewCount={1} showCount={false} />
          </div>
          <p className="mt-3 text-sm text-[#1c4966]">{review.comment}</p>
        </div>
      ))}

      {shouldShowToggleButton ? (
        <div className="flex justify-center pt-1">
          <Button
            type="button"
            variant="outline"
            className="border-[#c8d6e2] bg-white text-[#0F766E]"
            disabled={isLoading}
            onClick={toggleReviews}
          >
            {isLoading ? "Loading reviews..." : isShowingAllReviews ? "Less reviews" : "More reviews"}
          </Button>
          {errorMessage ? (
            <p className="mt-2 text-sm text-destructive">{errorMessage}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
