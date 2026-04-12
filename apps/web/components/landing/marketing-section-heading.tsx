import { cn } from "@/lib/utils";

type MarketingSectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
};

export function MarketingSectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  tone = "light",
  className
}: MarketingSectionHeadingProps) {
  const isDark = tone === "dark";

  return (
    <div
      className={cn(
        "mx-auto max-w-3xl",
        align === "center" ? "text-center" : "text-left",
        align === "left" ? "mx-0" : null,
        className
      )}
    >
      {eyebrow ? (
        <p
          className={cn(
            "text-sm font-semibold uppercase tracking-[0.2em]",
            isDark ? "text-primary-foreground/70" : "text-primary/70"
          )}
        >
          {eyebrow}
        </p>
      ) : null}

      <h2
        className={cn(
          "mt-3 text-balance text-3xl font-semibold sm:text-4xl",
          isDark ? "text-primary-foreground" : "text-foreground"
        )}
      >
        {title}
      </h2>

      {description ? (
        <p
          className={cn(
            "mt-4 text-base leading-7 sm:text-lg",
            isDark ? "text-primary-foreground/85" : "text-muted-foreground"
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
