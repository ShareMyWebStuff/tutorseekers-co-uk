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
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-[28px] border border-primary/10 bg-white shadow-sm transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg",
        props.className
      )}
    >
      <div className="relative overflow-hidden">
        <Image
          src={props.img}
          alt={props.alt}
          width={400}
          height={265}
          quality={75}
          className="h-56 w-full object-cover transition duration-300 ease-in-out group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap gap-2">
          {props.keywords.map((keyword, idx) => (
            <Badge
              key={`${keyword}-${idx}`}
              className="border-primary/10 bg-primary/5 text-primary hover:bg-primary/10"
            >
              {keyword}
            </Badge>
          ))}
        </div>

        <h3 className="mt-4 text-2xl font-semibold leading-8 text-foreground">{props.title}</h3>
        <p className="mt-3 flex-1 text-sm leading-7 text-muted-foreground">{props.description}</p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {props.avatar ? (
              <Image
                src={props.avatar}
                alt={props.avatarName}
                width={40}
                height={40}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {getInitials(props.avatarName)}
              </div>
            )}

            <div className="text-sm">
              <p className="font-medium text-foreground">{props.author}</p>
              <p className="text-muted-foreground">{props.publishedDate}</p>
            </div>
          </div>

          <Button
            asChild
            variant="outline"
            className="border-primary/15 bg-white text-primary hover:bg-muted"
          >
            <Link href={props.href ?? blogsRoute}>Read article</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
