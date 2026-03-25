"use client";

import { useState, useTransition } from "react";
import { Heart } from "lucide-react";

import { toggleTutorFavouriteForSession } from "@/lib/member/favourites-actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PublicTutorFavouriteButtonProps = {
  tutorUserId: number;
  preferredName: string;
  initialIsFavourite: boolean;
  mode?: "full" | "icon";
  className?: string;
};

export function PublicTutorFavouriteButton({
  tutorUserId,
  preferredName,
  initialIsFavourite,
  mode = "full",
  className
}: PublicTutorFavouriteButtonProps) {
  const [isFavourite, setIsFavourite] = useState(initialIsFavourite);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onToggleFavourite() {
    setErrorMessage(null);

    startTransition(() => {
      void (async () => {
        const result = await toggleTutorFavouriteForSession(tutorUserId);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setIsFavourite(result.isFavourite);
      })();
    });
  }

  return (
    <div className={cn("space-y-2", className)}>
      <Button
        type="button"
        variant="outline"
        onClick={onToggleFavourite}
        disabled={isPending}
        aria-pressed={isFavourite}
        aria-label={
          isFavourite
            ? `Remove ${preferredName} from favourites`
            : `Add ${preferredName} to favourites`
        }
        title={
          isFavourite
            ? `Remove ${preferredName} from favourites`
            : `Add ${preferredName} to favourites`
        }
        className={cn(
          mode === "icon"
            ? "h-10 w-10 rounded-full border-[#c9d9e6] bg-white p-0 text-[#1c4966] shadow-md hover:bg-[#eef4fa]"
            : "w-full justify-center gap-2 border-[#d4dce4] bg-white text-[#1c4966] sm:w-auto",
          isFavourite
            ? mode === "icon"
              ? "border-[#1c4966] bg-[#eef4fa] text-[#1c4966] hover:bg-[#e4eff7]"
              : "border-[#c8d6e2] bg-[#eef4fa] text-[#1c4966] hover:bg-[#e4eff7]"
            : mode === "icon"
              ? "hover:bg-[#eef4fa]"
              : "hover:bg-[#f8fafc]"
        )}
      >
        <Heart
          className={cn(
            "h-4 w-4",
            isFavourite ? "fill-[#1c4966] text-[#1c4966]" : "text-[#1c4966]"
          )}
          aria-hidden="true"
        />

        {mode === "full"
          ? isPending
            ? "Saving..."
            : isFavourite
              ? `Remove ${preferredName} from favourites`
              : `Add ${preferredName} to favourites`
          : <span className="sr-only">{isPending ? "Saving favourite" : "Toggle favourite"}</span>}
      </Button>

      {errorMessage ? (
        <p className={cn(mode === "icon" ? "sr-only" : "text-sm text-destructive")}>{errorMessage}</p>
      ) : null}
    </div>
  );
}
