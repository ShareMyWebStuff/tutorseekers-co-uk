import { FaRegStar, FaStar } from "react-icons/fa";

type StarRatingProps = {
  rating: number;
  reviewCount: number;
};

export function StarRating({ rating, reviewCount }: StarRatingProps) {
  const filledStars = Math.max(0, Math.min(5, Math.round(rating)));

  return (
    <div className="flex items-center gap-2 text-sm text-[#1c4966]">
      <div className="flex items-center gap-1 text-[#e6b25c]" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, index) =>
          index < filledStars ? (
            <FaStar key={`star-${index}`} className="h-4 w-4" />
          ) : (
            <FaRegStar key={`star-${index}`} className="h-4 w-4" />
          )
        )}
      </div>

      <span className="font-medium">{`(${rating.toFixed(1)}) Reviews`}</span>
      {reviewCount > 0 ? <span className="text-muted-foreground">{`${reviewCount} total`}</span> : null}
    </div>
  );
}
