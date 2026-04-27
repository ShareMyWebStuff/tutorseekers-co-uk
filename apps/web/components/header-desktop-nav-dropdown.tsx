"use client";

import type { FocusEvent } from "react";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";

type HeaderDesktopNavDropdownProps = {
  label: string;
  items: Array<{
    href: string;
    label: string;
  }>;
};

export function HeaderDesktopNavDropdown({
  label,
  items
}: HeaderDesktopNavDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget)) {
      return;
    }

    setIsOpen(false);
  }

  return (
    <div
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
      onFocusCapture={() => setIsOpen(true)}
      onBlurCapture={handleBlur}
    >
      <Button
        type="button"
        variant="ghost"
        className="px-3 text-primary-foreground hover:bg-primary-hover focus-visible:bg-primary-hover"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        {label}
        <ChevronDown
          className={`ml-1 h-4 w-4 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
        />
      </Button>

      <div
        role="menu"
        className={`absolute left-0 top-full z-50 min-w-52 rounded-xl border border-[#D9E2EC] bg-white p-1 shadow-lg transition-all duration-150 ${
          isOpen
            ? "pointer-events-auto visible opacity-100"
            : "pointer-events-none invisible opacity-0"
        }`}
      >
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            role="menuitem"
            className="block rounded-lg px-3 py-2 text-sm font-medium text-[#1F2933] transition-colors hover:bg-[#1FA7A0]/8 hover:text-[#1FA7A0] focus:bg-[#1FA7A0]/8 focus:outline-none"
            onClick={() => setIsOpen(false)}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
