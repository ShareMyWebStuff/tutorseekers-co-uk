"use client";

import { ArrowUp } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ScrollToTopButton() {
  return (
    <Button
      type="button"
      size="icon"
      variant="outline"
      className="h-10 w-10 border-[#1c4966] text-[#1c4966] hover:bg-[#1c4966] hover:text-[#e7e9ec]"
      onClick={() => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      aria-label="Scroll to top"
      title="Scroll to top"
    >
      <ArrowUp className="h-4 w-4" />
    </Button>
  );
}
