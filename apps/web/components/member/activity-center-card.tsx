import Link from "next/link";
import { FaHandPointRight } from "react-icons/fa";
import type { IconType } from "react-icons";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export type ActivityCenterLink = {
  label: string;
  href: string;
};

type ActivityCenterCardProps = {
  title: string;
  icon: IconType;
  links: ActivityCenterLink[];
};

export function ActivityCenterCard({ title, icon: Icon, links }: ActivityCenterCardProps) {
  return (
    <Card className="h-full border-[#d4dce4] bg-[#f8fafc] text-[#1c4966] shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-3 text-xl text-primary">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          {title}
        </CardTitle>
      </CardHeader>

      <Separator className="bg-[#d4dce4]" />

      <CardContent className="pt-5">
        <ul className="space-y-3">
          {links.map((link) => (
            <li key={`${title}-${link.href}`}>
              <Link
                href={link.href}
                className="group flex items-start gap-2 text-[15px] text-[#1c4966] transition-colors hover:text-[#e6b25c]"
              >
                <FaHandPointRight className="mt-0.5 h-4 w-4 shrink-0 text-[#1c4966] transition-colors group-hover:text-[#e6b25c]" />
                <span>{link.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
