type StarRatingProps = {
  rating: number;
  reviewCount: number;
  showCount?: boolean;
};

export function StarRating({ rating, reviewCount, showCount = true }: StarRatingProps) {
  const filledStars = Math.max(0, Math.min(5, Math.round(rating)));
  const reviewLabel = reviewCount === 1 ? "review" : "reviews";

  return (
    <div
      className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[#1c4966]"
      aria-label={`${rating.toFixed(1)} out of 5 from ${reviewCount} ${reviewLabel}`}
    >
      <span className="text-base leading-none text-[#e6b25c]" aria-hidden="true">
        {Array.from({ length: 5 })
          .map((_, index) => (index < filledStars ? "★" : "☆"))
          .join("")}
      </span>

      <span>{rating.toFixed(1)}</span>
      {showCount ? (
        <>
          <span className="text-muted-foreground">·</span>
          <span>{`${reviewCount} ${reviewLabel}`}</span>
        </>
      ) : null}
    </div>
  );
}
