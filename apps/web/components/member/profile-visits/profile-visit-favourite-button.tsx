"use client";

import { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toggleTutorFavouriteForSession } from "@/lib/member/favourites-actions";
import { cn } from "@/lib/utils";

type ProfileVisitFavouriteButtonProps = {
  tutorUserId: number;
  preferredName: string;
  initialIsFavourite: boolean;
};

export function ProfileVisitFavouriteButton({
  tutorUserId,
  preferredName,
  initialIsFavourite
}: ProfileVisitFavouriteButtonProps) {
  const [isFavourite, setIsFavourite] = useState(initialIsFavourite);
  const [isPending, startTransition] = useTransition();

  function onToggleFavourite() {
    startTransition(() => {
      void (async () => {
        const result = await toggleTutorFavouriteForSession(tutorUserId);
        if (result.ok) {
          setIsFavourite(result.isFavourite);
        }
      })();
    });
  }

  return (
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
      className={cn(
        "h-11 w-11 rounded-lg border-[#B7E3DC] bg-white p-0 text-[#0F9F8F] hover:bg-[#E6F4F1]",
        isFavourite ? "bg-[#E6F4F1]" : ""
      )}
    >
      <Bookmark
        className={cn("h-5 w-5", isFavourite ? "fill-[#0F9F8F]" : "")}
        aria-hidden="true"
      />
    </Button>
  );
}
