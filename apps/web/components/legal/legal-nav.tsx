import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LegalDocType } from "@/lib/legal-docs";

const legalNavItems: Array<{ label: string; doc: LegalDocType }> = [
  { label: "Terms", doc: "terms" },
  { label: "Privacy", doc: "privacy" },
  { label: "Cookie", doc: "cookie" },
  { label: "Safeguarding", doc: "safeguarding" }
];

type LegalNavProps = {
  page: LegalDocType;
};

export function LegalNav({ page }: LegalNavProps) {
  return (
    <nav aria-label="Legal documents">
      <ul
        className="inline-flex flex-wrap overflow-hidden rounded-lg border border-[#1c4966] bg-white"
        role="tablist"
        aria-label="Legal document sections"
      >
        {legalNavItems.map((item) => {
          const isActive = item.doc === page;

          return (
            <li
              key={item.doc}
              className={cn(
                "border-r border-[#1c4966] last:border-r-0"
              )}
            >
              <Button
                asChild
                variant="ghost"
                className={cn(
                  "h-10 min-w-[110px] rounded-none border-0 px-5 text-base shadow-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-[#1c4966] focus-visible:ring-offset-0",
                  isActive
                    ? "bg-[#1c4966] text-[#e7e9ec] hover:bg-[#1c4966]/95 hover:text-[#e7e9ec]"
                    : "bg-white text-[#1c4966] hover:bg-[#f1f4f7] hover:text-[#1c4966]"
                )}
              >
                <Link
                  href={`/company/legal/${item.doc}`}
                  aria-current={isActive ? "page" : undefined}
                  role="tab"
                  aria-selected={isActive}
                >
                  {item.label}
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
