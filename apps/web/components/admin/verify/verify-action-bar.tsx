"use client";

import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";

import { Button } from "@/components/ui/button";

type VerifyActionBarProps = {
  canGoPrevious: boolean;
  canGoNext: boolean;
  rejectDisabled: boolean;
  acceptDisabled?: boolean;
  isPending: boolean;
  onGoPrevious: () => void;
  onGoNext: () => void;
  onReject: () => void;
  onAccept: () => void;
};

export function VerifyActionBar({
  canGoPrevious,
  canGoNext,
  rejectDisabled,
  acceptDisabled = false,
  isPending,
  onGoPrevious,
  onGoNext,
  onReject,
  onAccept
}: VerifyActionBarProps) {
  return (
    <div className="flex justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={onGoPrevious}
        disabled={!canGoPrevious || isPending}
        aria-label="Previous item"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={onGoNext}
        disabled={!canGoNext || isPending}
        aria-label="Next item"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>

      <Button
        type="button"
        variant="destructive"
        size="icon"
        onClick={onReject}
        disabled={rejectDisabled || isPending}
        aria-label="Reject item"
      >
        <X className="h-4 w-4" />
      </Button>

      <Button
        type="button"
        size="icon"
        onClick={onAccept}
        disabled={acceptDisabled || isPending}
        aria-label="Accept item"
      >
        <Check className="h-4 w-4" />
      </Button>
    </div>
  );
}

