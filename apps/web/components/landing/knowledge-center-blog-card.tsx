import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { blogsRoute } from "@/lib/service-routes";
import { cn } from "@/lib/utils";

type KnowledgeCenterBlogCardProps = {
  className?: string;
  img: string;
  alt: string;
  avatar?: string;
  avatarName: string;
  author: string;
  publishedDate: string;
  keywords: string[];
  title: string;
  description: string;
  href?: string;
};

function getInitials(value: string) {
  const parts = value
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "TS";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function KnowledgeCenterBlogCard(props: KnowledgeCenterBlogCardProps) {
  return (
    <article className={cn("group block overflow-hidden rounded-xl shadow-md", props.className)}>
      <div className="relative overflow-hidden rounded-t-xl">
        <Image
          src={props.img}
          alt={props.alt}
          width={400}
          height={265}
          quality={75}
          className="h-56 w-full object-cover transition duration-300 ease-in-out group-hover:scale-110"
        />
      </div>

      <div className="rounded-b-xl bg-[#1c4966] p-6 pt-8 text-[#e7e9ec]">
        <div className="pb-1">
          {props.keywords.map((keyword, idx) => (
            <Badge
              key={`${keyword}-${idx}`}
              className="mr-1 border-[#e7e9ec] bg-transparent text-[#e7e9ec] hover:bg-[#e7e9ec]/10"
            >
              {keyword}
            </Badge>
          ))}
        </div>

        <h3 className="my-4 text-xl font-medium leading-tight">{props.title}</h3>
        <p className="mb-4 h-36 overflow-hidden text-base">{props.description}</p>

        <div className="mt-2 flex flex-row justify-between gap-3">
          <div className="flex flex-row items-center">
            {props.avatar ? (
              <Image
                src={props.avatar}
                alt={props.avatarName}
                width={36}
                height={36}
                className="h-9 w-9 rounded-full grayscale"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e7e9ec] text-xs font-semibold text-[#1c4966]">
                {getInitials(props.avatarName)}
              </div>
            )}

            <div className="ml-2 text-xs sm:text-sm">
              <p>{props.author}</p>
              <p>{props.publishedDate}</p>
            </div>
          </div>

          <Button
            asChild
            variant="outline"
            className="border-[#e7e9ec] bg-transparent text-[#e7e9ec] hover:bg-[#e7e9ec] hover:text-[#1c4966]"
          >
            <Link href={props.href ?? blogsRoute}>View Blog</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
