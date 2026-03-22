"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { StarRating } from "@/components/member/profile/star-rating";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  saveKnowledgeCentreBlogReviewForSession,
  saveKnowledgeCentreBlogReviewReplyForSession,
  saveKnowledgeCentreCourseReviewForSession,
  saveKnowledgeCentreCourseReviewReplyForSession
} from "@/lib/knowledge-centre/actions";
import type {
  KnowledgeCentreBlogReview,
  KnowledgeCentreCourseReview
} from "@/lib/knowledge-centre/types";

type ReviewSectionProps = {
  kind: "blog" | "course";
  contentId: number;
  averageRating: number;
  numberOfRatings: number;
  reviews: KnowledgeCentreBlogReview[] | KnowledgeCentreCourseReview[];
  canReview: boolean;
  canReplyToReviews: boolean;
  signInHref: string | null;
};

export function KnowledgeCentreReviewSection({
  kind,
  contentId,
  averageRating,
  numberOfRatings,
  reviews,
  canReview,
  canReplyToReviews,
  signInHref
}: ReviewSectionProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const reviewItems = useMemo(() => reviews, [reviews]);

  function saveReview() {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result =
          kind === "blog"
            ? await saveKnowledgeCentreBlogReviewForSession(contentId, { rating, comment })
            : await saveKnowledgeCentreCourseReviewForSession(contentId, { rating, comment });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setComment("");
        setSuccessMessage(result.message ?? "Review saved.");
        router.refresh();
      })();
    });
  }

  function saveReply(reviewId: number) {
    const replyComment = replyDrafts[reviewId] ?? "";
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        const result =
          kind === "blog"
            ? await saveKnowledgeCentreBlogReviewReplyForSession(reviewId, { comment: replyComment })
            : await saveKnowledgeCentreCourseReviewReplyForSession(reviewId, { comment: replyComment });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setSuccessMessage(result.message ?? "Reply saved.");
        router.refresh();
      })();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-[#1c4966]">Ratings and Reviews</h2>
          <p className="text-sm text-muted-foreground">
            {numberOfRatings > 0
              ? `${numberOfRatings} rating${numberOfRatings === 1 ? "" : "s"} from students and tutors.`
              : "No reviews have been published yet."}
          </p>
        </div>

        <StarRating rating={averageRating} reviewCount={numberOfRatings} />
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      {successMessage ? (
        <Alert variant="success">
          <AlertDescription>{successMessage}</AlertDescription>
        </Alert>
      ) : null}

      {canReview ? (
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Your rating</Label>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <Button
                    key={`${kind}-${contentId}-rating-${value}`}
                    type="button"
                    variant={rating === value ? "default" : "outline"}
                    size="sm"
                    onClick={() => setRating(value)}
                    disabled={isPending}
                  >
                    {value} star{value === 1 ? "" : "s"}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${kind}-review-comment`}>Comment</Label>
              <Textarea
                id={`${kind}-review-comment`}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={5}
                placeholder="Share what was helpful about this blog or course."
                disabled={isPending}
              />
            </div>

            <Button type="button" disabled={isPending} onClick={saveReview}>
              Save review
            </Button>
          </div>
        </div>
      ) : signInHref ? (
        <div className="rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4 text-sm text-muted-foreground">
          <p>You need to sign in with a student or tutor account to leave a review.</p>
          <Button asChild type="button" variant="link" className="mt-2 h-auto p-0">
            <Link href={signInHref}>Sign in to review</Link>
          </Button>
        </div>
      ) : null}

      {reviewItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d4dce4] p-5 text-sm text-muted-foreground">
          No reviews yet.
        </div>
      ) : (
        <div className="space-y-4">
          {reviewItems.map((review) => {
            const currentReplyDraft = replyDrafts[review.reviewId] ?? review.reply?.comment ?? "";

            return (
              <article
                key={`${kind}-review-${review.reviewId}`}
                className="rounded-2xl border border-[#d4dce4] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#1c4966]">{review.reviewerLabel}</p>
                    <p className="text-xs text-muted-foreground">{review.createdAt}</p>
                  </div>

                  <Badge variant="secondary">{review.rating} / 5</Badge>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
                  {review.comment}
                </p>

                {review.reply ? (
                  <div className="mt-4 rounded-2xl border border-[#e6b25c]/40 bg-[#fff6e2] p-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#ad6704]">
                      Creator reply
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#1c4966]">
                      {review.reply.comment}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">{review.reply.createdAt}</p>
                  </div>
                ) : null}

                {canReplyToReviews ? (
                  <div className="mt-4 space-y-2">
                    <Label htmlFor={`${kind}-reply-${review.reviewId}`}>
                      {review.reply ? "Update reply" : "Reply to review"}
                    </Label>
                    <Textarea
                      id={`${kind}-reply-${review.reviewId}`}
                      value={currentReplyDraft}
                      onChange={(event) =>
                        setReplyDrafts((current) => ({
                          ...current,
                          [review.reviewId]: event.target.value
                        }))
                      }
                      rows={4}
                      placeholder="Add a helpful reply for this review."
                      disabled={isPending}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => saveReply(review.reviewId)}
                    >
                      Save reply
                    </Button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
